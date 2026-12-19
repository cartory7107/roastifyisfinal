import { load } from "cheerio";
import tls from "node:tls";
import pLimit from "p-limit";

import type {
  CrawledHeading,
  CrawledImageEvidence,
  CrawledLinkEvidence,
} from "@rostify/shared";

/**
 * Deterministic, zero-AI crawl evidence collector used by the report proofs
 * (Crawl Proof, Heading & Link X-Ray, Asset Bloat Detector).
 *
 * Everything here is best-effort: a failed probe yields `null` instead of
 * failing the crawl, so existing audit behaviour is never broken.
 */

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36";

const PROBE_TIMEOUT_MS = 7_000;
const PROBE_CONCURRENCY = 6;
const MAX_IMAGES = 16;
const MAX_SCRIPTS = 6;
const MAX_STYLES = 4;
const MAX_HEADINGS = 80;
const MAX_LINKS = 40;
const MAX_PROBED_LINKS = 12;

export type SslInfo = {
  expiresAt: string | null;
  issuer: string | null;
  daysRemaining: number | null;
};

function compact(value: string | null | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

function resolveUrl(href: string | undefined, base: string): string | null {
  if (href === undefined) return null;
  const trimmed = href.trim();
  if (trimmed === "" || trimmed.startsWith("data:")) return null;
  try {
    const resolved = new URL(trimmed, base);
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") {
      return null;
    }
    resolved.hash = "";
    return resolved.toString();
  } catch {
    return null;
  }
}

/** Read the HTTPS certificate expiry for a URL (null for HTTP or failure). */
export function getSslInfo(url: string): Promise<SslInfo> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return Promise.resolve({ expiresAt: null, issuer: null, daysRemaining: null });
  }

  if (parsed.protocol !== "https:") {
    return Promise.resolve({ expiresAt: null, issuer: null, daysRemaining: null });
  }

  const host = parsed.hostname;
  const port = parsed.port === "" ? 443 : Number(parsed.port);

  return new Promise((resolve) => {
    let settled = false;
    const finish = (info: SslInfo): void => {
      if (settled) return;
      settled = true;
      resolve(info);
    };

    const socket = tls.connect(
      {
        host,
        port,
        servername: host,
        timeout: PROBE_TIMEOUT_MS,
        rejectUnauthorized: false,
      },
      () => {
        try {
          const cert = socket.getPeerCertificate();
          const rawValidTo = cert.valid_to;
          const expires = rawValidTo ? new Date(rawValidTo) : null;
          const issuerRecord = cert.issuer as Record<string, string> | undefined;
          const issuer =
            issuerRecord?.O?.trim() ||
            issuerRecord?.CN?.trim() ||
            null;
          if (expires === null || Number.isNaN(expires.getTime())) {
            finish({ expiresAt: null, issuer, daysRemaining: null });
          } else {
            finish({
              expiresAt: expires.toISOString(),
              issuer,
              daysRemaining: Math.floor(
                (expires.getTime() - Date.now()) / 86_400_000,
              ),
            });
          }
        } catch {
          finish({ expiresAt: null, issuer: null, daysRemaining: null });
        }
        socket.destroy();
      },
    );

    socket.on("error", () =>
      finish({ expiresAt: null, issuer: null, daysRemaining: null }),
    );
    socket.on("timeout", () => {
      finish({ expiresAt: null, issuer: null, daysRemaining: null });
      socket.destroy();
    });
  });
}

/**
 * Byte size of a resource without downloading it: HEAD `content-length`, then
 * a ranged GET (some CDNs reject HEAD) or a regular GET header fallback.
 */
export async function probeSize(url: string): Promise<number | null> {
  try {
    const head = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      headers: { "user-agent": USER_AGENT, accept: "*/*" },
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    });
    const len = head.headers.get("content-length");
    await head.body?.cancel().catch(() => undefined);
    if (head.ok && len !== null) {
      const n = Number(len);
      if (Number.isFinite(n) && n > 0) return n;
    }
  } catch {
    // Fall through to GET.
  }

  try {
    const get = await fetch(url, {
      method: "GET",
      redirect: "follow",
      headers: {
        "user-agent": USER_AGENT,
        accept: "*/*",
        range: "bytes=0-0",
      },
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    });
    const range = get.headers.get("content-range");
    const len = get.headers.get("content-length");
    await get.body?.cancel().catch(() => undefined);

    if (range !== null) {
      const match = /\/(\d+)\s*$/.exec(range);
      if (match?.[1] !== undefined) {
        const n = Number(match[1]);
        if (Number.isFinite(n) && n > 0) return n;
      }
    }
    if ((get.ok || get.status === 206) && len !== null) {
      const n = Number(len);
      if (Number.isFinite(n) && n > 0) return n;
    }
  } catch {
    // Unknown size — caller handles null.
  }

  return null;
}

/** HTTP status of a link via HEAD with a GET retry for the usual false negatives. */
export async function probeLinkStatus(url: string): Promise<number | null> {
  const attempt = async (method: "HEAD" | "GET"): Promise<number | null> => {
    try {
      const response = await fetch(url, {
        method,
        redirect: "follow",
        headers: { "user-agent": USER_AGENT, accept: "text/html,*/*" },
        signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
      });
      await response.body?.cancel().catch(() => undefined);
      return response.status;
    } catch {
      return null;
    }
  };

  const head = await attempt("HEAD");
  if (head !== null && head < 400) return head;
  if (head !== null && ![400, 403, 405, 501].includes(head)) return head;

  const get = await attempt("GET");
  return get ?? head;
}

export type FetchPageEvidence = {
  headings: CrawledHeading[];
  faviconUrl: string | null;
  heavyImages: CrawledImageEvidence[];
  links: CrawledLinkEvidence[];
  jsBytes: number | null;
  cssBytes: number | null;
  imageBytes: number | null;
  resourceCount: number;
  probedLinkCount: number;
};

/** Parse the HTML and probe asset/link sizes for the report evidence drawers. */
export async function collectFetchEvidence(
  html: string,
  baseUrl: string,
): Promise<FetchPageEvidence> {
  const $ = load(html);
  let origin = "";
  try {
    origin = new URL(baseUrl).origin;
  } catch {
    origin = "";
  }

  /* Headings in DOM order (for skipped-level detection). */
  const headings: CrawledHeading[] = [];
  $("h1, h2, h3, h4, h5, h6").each((_index, element) => {
    if (headings.length >= MAX_HEADINGS) return false;
    const tag = (element as { tagName?: string }).tagName?.toLowerCase() ?? "";
    const level = Number(tag.replace("h", "")) || 1;
    const text = compact($(element).text());
    if (text !== "") headings.push({ level, text: text.slice(0, 180) });
    return undefined;
  });

  /* Favicon: declared <link rel="icon"> else /favicon.ico. */
  const iconHref =
    $('link[rel~="icon"]').first().attr("href") ??
    $('link[rel="apple-touch-icon"]').first().attr("href");
  const faviconUrl =
    resolveUrl(iconHref, baseUrl) ?? (origin === "" ? null : `${origin}/favicon.ico`);

  /* Scripts and stylesheets. */
  const scriptUrls = Array.from(
    new Set(
      $("script[src]")
        .map((_index, element) => resolveUrl($(element).attr("src"), baseUrl))
        .get()
        .filter((value): value is string => value !== null),
    ),
  ).slice(0, MAX_SCRIPTS);

  const styleUrls = Array.from(
    new Set(
      $('link[rel~="stylesheet"][href]')
        .map((_index, element) => resolveUrl($(element).attr("href"), baseUrl))
        .get()
        .filter((value): value is string => value !== null),
    ),
  ).slice(0, MAX_STYLES);

  /* Images: src attribute + alt + declared dimensions. */
  const imageRows: {
    src: string;
    alt: string | null;
    hasDimensions: boolean;
  }[] = [];
  const seenImageSrc = new Set<string>();
  $("img").each((_index, element) => {
    if (imageRows.length >= MAX_IMAGES) return false;
    const tag = $(element);
    const raw =
      tag.attr("src") ??
      tag.attr("data-src") ??
      tag.attr("data-lazy-src") ??
      (tag.attr("srcset") ?? "").split(",")[0]?.trim().split(/\s+/)[0];
    const src = resolveUrl(raw, baseUrl);
    if (src === null || seenImageSrc.has(src)) return undefined;
    seenImageSrc.add(src);
    const alt = tag.attr("alt")?.trim();
    const widthAttr = tag.attr("width");
    const heightAttr = tag.attr("height");
    const hasDimensions =
      (widthAttr !== undefined && widthAttr.trim() !== "") &&
      (heightAttr !== undefined && heightAttr.trim() !== "");
    imageRows.push({
      src,
      alt: alt !== undefined && alt !== "" ? alt : null,
      hasDimensions,
    });
    return undefined;
  });

  /* Links: collect internal/external with short anchor text. */
  const linkRows: CrawledLinkEvidence[] = [];
  const seenHref = new Set<string>();
  $("a[href]").each((_index, element) => {
    if (linkRows.length >= MAX_LINKS) return false;
    const tag = $(element);
    const raw = tag.attr("href")?.trim() ?? "";
    if (
      raw === "" ||
      raw.startsWith("#") ||
      /^(mailto|tel|javascript|sms):/i.test(raw)
    ) {
      return undefined;
    }
    const href = resolveUrl(raw, baseUrl);
    if (href === null || seenHref.has(href)) return undefined;
    seenHref.add(href);
    const isInternal = origin !== "" && href.startsWith(`${origin}/`);
    linkRows.push({
      href,
      kind: isInternal ? "internal" : "external",
      status: null,
      broken: false,
      text: compact(tag.text()).slice(0, 90),
    });
    return undefined;
  });

  /* Probe sizes and link statuses with bounded concurrency. */
  const limit = pLimit(PROBE_CONCURRENCY);

  const [scriptSizes, styleSizes, imageSizes, linkStatuses] = await Promise.all([
    Promise.all(scriptUrls.map((url) => limit(() => probeSize(url)))),
    Promise.all(styleUrls.map((url) => limit(() => probeSize(url)))),
    Promise.all(imageRows.map((row) => limit(() => probeSize(row.src)))),
    Promise.all(
      linkRows
        .slice(0, MAX_PROBED_LINKS)
        .map((row) => limit(() => probeLinkStatus(row.href))),
    ),
  ]);

  const sumKnown = (values: (number | null)[]): number | null => {
    const known = values.filter((value): value is number => value !== null);
    return known.length === 0 ? null : known.reduce((sum, value) => sum + value, 0);
  };

  const heavyImages: CrawledImageEvidence[] = imageRows
    .map((row, index) => ({
      src: row.src,
      alt: row.alt,
      bytes: imageSizes[index] ?? null,
      width: null,
      height: null,
      hasDimensions: row.hasDimensions,
    }))
    .sort((a, b) => (b.bytes ?? -1) - (a.bytes ?? -1));

  linkStatuses.forEach((status, index) => {
    const row = linkRows[index];
    if (row === undefined) return;
    row.status = status;
    row.broken = status !== null && status >= 400;
  });

  const probed = imageSizes.filter((value) => value !== null).length;
  return {
    headings,
    faviconUrl,
    heavyImages,
    links: linkRows,
    jsBytes: sumKnown(scriptSizes),
    cssBytes: sumKnown(styleSizes),
    imageBytes: sumKnown(imageSizes),
    resourceCount: scriptUrls.length + styleUrls.length + probed,
    probedLinkCount: Math.min(linkRows.length, MAX_PROBED_LINKS),
  };
}
