import type { FastifyPluginAsync } from "fastify";
import type { ServerResponse } from "node:http";
import { chromium, type Browser, type Page } from "playwright";

import { allowedOrigins } from "../lib/env.js";
import { assertPublicUrl, BlockedUrlError, fetchPublic } from "../lib/url-guard.js";

/**
 * Live Browser Inspector (SSE).
 *
 * Browsers cannot script or scroll a third-party tab opened with `window.open`
 * because of the Same-Origin Policy, and most sites also forbid being framed
 * (X-Frame-Options / CSP frame-ancestors). So the server opens the audited URL
 * in its own headless Chromium, scrolls the real page over ~12 seconds and
 * streams JPEG keyframes plus live scan checks back to a window inside the
 * report page. No popups, no cross-origin DOM access, works on mobile & desktop.
 *
 * The route only reads what any visitor would see. It reuses the same public
 * URL guard as `POST /audit` so it can never be used to probe internal hosts.
 */

type InspectorQuery = {
  url?: string;
  duration?: string;
  device?: string;
};

type InspectorCheck = {
  label: string;
  status: "pass" | "warn" | "fail" | "info";
  detail: string;
};

const MAX_CONCURRENT = 3;
let activeSessions = 0;

const DESKTOP_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36";
const MOBILE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";

function sseChunk(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

function send(
  res: ServerResponse,
  event: string,
  data: unknown,
): boolean {
  if (res.destroyed || res.writableEnded) return false;
  try {
    res.write(sseChunk(event, data));
    return true;
  } catch {
    return false;
  }
}

/** `reply.hijack()` bypasses Fastify's header pipeline, so echo the CORS allowlist manually. */
function resolveCorsOrigin(origin: string | undefined): string | null {
  if (!origin) return null;
  for (const allowed of allowedOrigins()) {
    if (typeof allowed === "string") {
      if (allowed === origin) return origin;
    } else {
      allowed.lastIndex = 0;
      if (allowed.test(origin)) return origin;
    }
  }
  return null;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, Math.max(0, ms));
  });
}

async function probeText(
  url: string,
): Promise<{ ok: boolean; status: number | null; body: string }> {
  try {
    const response = await fetchPublic(url, {
      headers: { "user-agent": DESKTOP_UA, accept: "text/plain,*/*" },
      signal: AbortSignal.timeout(5_000),
    });
    const body =
      response.ok && (response.headers.get("content-type") ?? "").length > 0
        ? (await response.text()).slice(0, 32_768)
        : "";
    return { ok: response.ok, status: response.status, body };
  } catch {
    return { ok: false, status: null, body: "" };
  }
}

function countRobotsBlocksAll(
  robotsTxt: string,
  bot: string,
): boolean {
  const lines = robotsTxt.split(/\r?\n/).map((line) => line.trim());
  let activeAgent = "";
  let blocked = false;
  for (const raw of lines) {
    const line = (raw.split("#")[0] ?? "").trim();
    if (line === "") continue;
    const ua = /^user-agent:\s*(.+)$/i.exec(line);
    if (ua) {
      activeAgent = (ua[1] ?? "").trim().toLowerCase();
      continue;
    }
    const disallow = /^disallow:\s*(.*)$/i.exec(line);
    if (
      disallow &&
      (activeAgent === bot.toLowerCase() || activeAgent === "*") &&
      (disallow[1] ?? "").trim() === "/"
    ) {
      blocked = true;
    }
    const allow = /^allow:\s*(.*)$/i.exec(line);
    if (
      allow &&
      activeAgent === bot.toLowerCase() &&
      (allow[1] ?? "").trim() === "/"
    ) {
      blocked = false;
    }
  }
  return blocked;
}

type PageFacts = {
  title: string;
  metaDescription: string;
  h1: string[];
  canonical: string | null;
  metaRobots: string | null;
  viewportMeta: string | null;
  jsonLdCount: number;
  ogImage: string | null;
  ogTitle: string | null;
  images: number;
  missingAlt: number;
  missingDimensions: number;
  internalLinks: number;
  externalLinks: number;
  headings: { level: number; text: string }[];
  skippedHeadingLevels: boolean;
  ttfbMs: number | null;
  scrollHeight: number;
  viewportHeight: number;
};

async function readFacts(page: Page): Promise<PageFacts> {
  return page.evaluate(() => {
    const compact = (value: string | null | undefined): string =>
      (value ?? "").replace(/\s+/g, " ").trim();
    const meta = (selector: string): string | null =>
      document.querySelector<HTMLMetaElement>(selector)?.content?.trim() || null;

    const headings = Array.from(
      document.querySelectorAll("h1, h2, h3, h4, h5, h6"),
    )
      .map((el) => ({
        level: Number(el.tagName.replace(/^H/i, "")) || 1,
        text: compact(el.textContent).slice(0, 180),
      }))
      .filter((heading) => heading.text !== "")
      .slice(0, 80);

    let skippedHeadingLevels = false;
    let previousLevel = 0;
    for (const heading of headings) {
      if (previousLevel > 0 && heading.level > previousLevel + 1) {
        skippedHeadingLevels = true;
      }
      previousLevel = heading.level;
    }

    const images = Array.from(document.images);
    const origin = location.origin;
    let internalLinks = 0;
    let externalLinks = 0;
    document.querySelectorAll<HTMLAnchorElement>("a[href]").forEach((a) => {
      try {
        const resolved = new URL(a.href, location.href);
        if (resolved.protocol !== "http:" && resolved.protocol !== "https:") return;
        if (resolved.origin === origin) internalLinks += 1;
        else externalLinks += 1;
      } catch {
        // Ignore malformed hrefs.
      }
    });

    let ttfbMs: number | null = null;
    try {
      const nav = performance.getEntriesByType(
        "navigation",
      )[0] as PerformanceNavigationTiming | undefined;
      if (nav && nav.responseStart > 0) ttfbMs = Math.round(nav.responseStart);
    } catch {
      // Navigation timing unavailable.
    }

    const canonicalEl = document.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );

    return {
      title: compact(document.title),
      metaDescription: compact(
        document.querySelector<HTMLMetaElement>('meta[name="description"]')
          ?.content,
      ),
      h1: Array.from(document.querySelectorAll("h1"))
        .map((el) => compact(el.textContent))
        .filter((text) => text !== ""),
      canonical: canonicalEl?.href || canonicalEl?.getAttribute("href") || null,
      metaRobots: meta('meta[name="robots"]'),
      viewportMeta: meta('meta[name="viewport"]'),
      jsonLdCount: document.querySelectorAll('script[type="application/ld+json"]')
        .length,
      ogImage: meta('meta[property="og:image"]') ?? meta('meta[name="og:image"]'),
      ogTitle: meta('meta[property="og:title"]') ?? meta('meta[name="og:title"]'),
      images: images.length,
      missingAlt: images.filter((img) => img.alt.trim() === "").length,
      missingDimensions: images.filter((img) => {
        const w = img.getAttribute("width");
        const h = img.getAttribute("height");
        return w === null || w.trim() === "" || h === null || h.trim() === "";
      }).length,
      internalLinks,
      externalLinks,
      headings,
      skippedHeadingLevels,
      ttfbMs,
      scrollHeight: Math.max(
        document.documentElement.scrollHeight,
        document.body?.scrollHeight ?? 0,
      ),
      viewportHeight: window.innerHeight,
    };
  });
}

export const inspectorRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    "/inspector/stream",
    {
      config: {
        rateLimit: { max: 10, timeWindow: "1 minute" },
      },
    },
    async (request, reply) => {
    const query = (request.query ?? {}) as InspectorQuery;
    const rawUrl = typeof query.url === "string" ? query.url.trim() : "";

    if (rawUrl === "") {
      return reply.code(400).send({ error: "Missing url parameter." });
    }

    let target: URL;
    try {
      target = await assertPublicUrl(rawUrl);
    } catch (err) {
      const message =
        err instanceof BlockedUrlError ? err.message : "URL is not allowed.";
      return reply.code(400).send({ error: message });
    }

    if (activeSessions >= MAX_CONCURRENT) {
      return reply
        .code(429)
        .send({ error: "Live inspector is busy — try again in a few seconds." });
    }

    const durationMs = clamp(
      Number.isFinite(Number(query.duration)) ? Number(query.duration) : 12_000,
      6_000,
      15_000,
    );
    const mobile = query.device === "mobile";

    activeSessions += 1;
    reply.hijack();

    const raw = reply.raw;
    const eventStreamHeaders: Record<string, string> = {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
      Vary: "Origin",
    };
    const corsOrigin = resolveCorsOrigin(request.headers.origin);
    if (corsOrigin !== null) {
      eventStreamHeaders["Access-Control-Allow-Origin"] = corsOrigin;
    }
    raw.writeHead(200, eventStreamHeaders);
    raw.flushHeaders?.();

    let aborted = false;
    raw.on("close", () => {
      aborted = true;
    });

    const startedAt = Date.now();
    let browser: Browser | null = null;

    try {
      browser = await chromium.launch({
        headless: true,
        args: ["--disable-dev-shm-usage"],
      });

      const context = await browser.newContext(
        mobile
          ? {
              viewport: { width: 390, height: 844 },
              isMobile: true,
              hasTouch: true,
              deviceScaleFactor: 2,
              userAgent: MOBILE_UA,
              ignoreHTTPSErrors: true,
            }
          : {
              viewport: { width: 1280, height: 800 },
              deviceScaleFactor: 1,
              userAgent: DESKTOP_UA,
              ignoreHTTPSErrors: true,
            },
      );
      const page = await context.newPage();
      // Block redirects or subresource requests targeting private/internal hosts.
      await page.route("**/*", async (route) => {
        const reqUrl = route.request().url();
        if (reqUrl.startsWith("http://") || reqUrl.startsWith("https://")) {
          try {
            await assertPublicUrl(reqUrl);
          } catch {
            await route.abort("blockedbyclient");
            return;
          }
        }
        await route.continue();
      });
      // tsx/esbuild injects `__name(...)` into serialized callbacks; without this
      // shim `page.evaluate` throws "__name is not defined" inside the browser.
      await page.addInitScript({
        content: "globalThis.__name = globalThis.__name || ((fn) => fn);",
      });

      let responseStatus = 0;
      try {
        const response = await page.goto(target.href, {
          waitUntil: "domcontentloaded",
          timeout: 30_000,
        });
        responseStatus = response?.status() ?? 0;
      } catch (err) {
        send(raw, "error", {
          message: `Could not load ${target.hostname} in the live browser (${
            err instanceof Error ? err.message.split("\n")[0] : "navigation failed"
          }).`,
        });
        return;
      }

      await page
        .waitForLoadState("networkidle", { timeout: 4_000 })
        .catch(() => undefined);

      const finalUrl = page.url();
      let origin = target.origin;
      try {
        origin = new URL(finalUrl).origin;
      } catch {
        // Keep submitted origin.
      }

      send(raw, "meta", {
        url: finalUrl,
        statusCode: responseStatus,
        device: mobile ? "mobile" : "desktop",
        durationMs,
      });

      let facts: PageFacts;
      try {
        facts = await readFacts(page);
      } catch {
        facts = {
          title: "",
          metaDescription: "",
          h1: [],
          canonical: null,
          metaRobots: null,
          viewportMeta: null,
          jsonLdCount: 0,
          ogImage: null,
          ogTitle: null,
          images: 0,
          missingAlt: 0,
          missingDimensions: 0,
          internalLinks: 0,
          externalLinks: 0,
          headings: [],
          skippedHeadingLevels: false,
          ttfbMs: null,
          scrollHeight: 0,
          viewportHeight: 800,
        };
      }

      const [robots, sitemap] = await Promise.all([
        probeText(`${origin}/robots.txt`),
        probeText(`${origin}/sitemap.xml`),
      ]);

      const robotsBody = robots.ok ? robots.body : "";
      const blockedBots = ["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended"].filter(
        (bot) => robotsBody !== "" && countRobotsBlocksAll(robotsBody, bot),
      );

      const titleLen = facts.title.length;
      const descLen = facts.metaDescription.length;
      const noindex = /noindex/i.test(facts.metaRobots ?? "");

      const checks: InspectorCheck[] = [
        {
          label: "HTTPS",
          status: finalUrl.startsWith("https://") ? "pass" : "fail",
          detail: finalUrl.startsWith("https://") ? "Secure connection" : "Served over plain HTTP",
        },
        {
          label: "HTTP status",
          status: responseStatus >= 200 && responseStatus < 300 ? "pass" : "fail",
          detail: responseStatus === 0 ? "No response status" : `HTTP ${responseStatus}`,
        },
        {
          label: "<title>",
          status: titleLen >= 30 && titleLen <= 60 ? "pass" : titleLen > 0 && titleLen <= 70 ? "warn" : "fail",
          detail: titleLen === 0 ? "Missing title" : `${titleLen} chars — ${facts.title.slice(0, 80)}`,
        },
        {
          label: "Meta description",
          status: descLen >= 70 && descLen <= 160 ? "pass" : descLen > 0 ? "warn" : "fail",
          detail: descLen === 0 ? "Missing meta description" : `${descLen} chars`,
        },
        {
          label: "H1 headline",
          status: facts.h1.length === 1 ? "pass" : "fail",
          detail:
            facts.h1.length === 0
              ? "No <h1> found"
              : `${facts.h1.length} <h1> tag${facts.h1.length === 1 ? "" : "s"} — "${facts.h1[0]?.slice(0, 60) ?? ""}"`,
        },
        {
          label: "Heading hierarchy",
          status: facts.headings.length === 0 ? "warn" : facts.skippedHeadingLevels ? "warn" : "pass",
          detail:
            facts.headings.length === 0
              ? "No headings detected"
              : facts.skippedHeadingLevels
                ? "Skipped heading level detected"
                : `${facts.headings.length} headings in order`,
        },
        {
          label: "Structured data",
          status: facts.jsonLdCount > 0 ? "pass" : "warn",
          detail: facts.jsonLdCount > 0 ? `${facts.jsonLdCount} JSON-LD block${facts.jsonLdCount === 1 ? "" : "s"}` : "No JSON-LD found",
        },
        {
          label: "Canonical tag",
          status: facts.canonical ? "pass" : "warn",
          detail: facts.canonical ? facts.canonical : "No canonical link",
        },
        {
          label: "Indexability",
          status: noindex ? "fail" : "pass",
          detail: noindex ? `meta robots: ${facts.metaRobots ?? "noindex"}` : "No noindex directive",
        },
        {
          label: "Social card",
          status: facts.ogImage ? "pass" : "warn",
          detail: facts.ogImage ? "og:image present" : "og:image missing",
        },
        {
          label: "Image alt text",
          status: facts.images === 0 ? "info" : facts.missingAlt === 0 ? "pass" : "warn",
          detail:
            facts.images === 0
              ? "No <img> elements"
              : `${facts.missingAlt} of ${facts.images} image${facts.images === 1 ? "" : "s"} missing alt text`,
        },
        {
          label: "robots.txt",
          status: robots.ok ? "pass" : "warn",
          detail: robots.ok ? "Reachable" : robots.status === null ? "Not reachable" : `HTTP ${robots.status}`,
        },
        {
          label: "AI crawler access",
          status: blockedBots.length === 0 ? "pass" : "fail",
          detail: blockedBots.length === 0 ? "No top AI bot blocked at root" : `Blocked: ${blockedBots.join(", ")}`,
        },
        {
          label: "Sitemap",
          status: sitemap.ok ? "pass" : "warn",
          detail: sitemap.ok ? "Reachable" : sitemap.status === null ? "Not found / unreachable" : `HTTP ${sitemap.status}`,
        },
        {
          label: "Server response",
          status: facts.ttfbMs === null ? "info" : facts.ttfbMs <= 600 ? "pass" : "warn",
          detail: facts.ttfbMs === null ? "TTFB unavailable" : `TTFB ${facts.ttfbMs}ms`,
        },
      ];

      send(raw, "checks", { checks });

      const maxScroll = Math.max(0, facts.scrollHeight - facts.viewportHeight);
      const steps = clamp(Math.round(durationMs / 800), 8, 18);
      const interval = durationMs / (steps + 1);
      const nextFrameAt = Date.now() + interval * 0.4;

      // Preview frame before scrolling starts.
      const firstShot = await page
        .screenshot({ type: "jpeg", quality: 58, animations: "disabled" })
        .catch(() => null);
      if (firstShot && !aborted) {
        send(raw, "frame", {
          image: `data:image/jpeg;base64,${firstShot.toString("base64")}`,
          progress: 0,
          scrollY: 0,
          maxScroll: Math.round(maxScroll),
          step: 0,
          totalSteps: steps + 1,
          elapsedMs: Date.now() - startedAt,
        });
      }

      for (let step = 1; step <= steps; step += 1) {
        if (aborted) break;
        const now = Date.now();
        if (nextFrameAt + step * interval > now) {
          await sleep(nextFrameAt + step * interval - now);
        }
        if (aborted) break;

        const progress = step / steps;
        const ease = easeInOut(Math.min(1, progress * 1.04));
        const scrollY = Math.round(maxScroll * ease);

        await page
          .evaluate((y) => {
            window.scrollTo(0, y);
          }, scrollY)
          .catch(() => undefined);
        await sleep(80);

        const shot = await page
          .screenshot({ type: "jpeg", quality: 58, animations: "disabled" })
          .catch(() => null);
        if (!shot) continue;

        send(raw, "frame", {
          image: `data:image/jpeg;base64,${shot.toString("base64")}`,
          progress: Math.round(progress * 100),
          scrollY,
          maxScroll: Math.round(maxScroll),
          step,
          totalSteps: steps + 1,
          elapsedMs: Date.now() - startedAt,
        });
      }

      if (!aborted) {
        send(raw, "done", {
          url: finalUrl,
          title: facts.title,
          statusCode: responseStatus,
          ttfbMs: facts.ttfbMs,
          durationMs: Date.now() - startedAt,
          frames: steps + 1,
          scrollHeight: Math.round(facts.scrollHeight),
          headings: facts.headings.length,
          links: facts.internalLinks + facts.externalLinks,
          images: facts.images,
        });
      }
    } catch (err) {
      request.log.warn({ err }, "live inspector failed");
      send(raw, "error", {
        message:
          err instanceof Error && /Executable doesn't exist|browserType\.launch/i.test(err.message)
            ? "Live Chromium is not available on this server, so the inspector cannot stream frames here."
            : "The live inspector stopped unexpectedly. The stored crawl evidence below is unaffected.",
      });
    } finally {
      activeSessions = Math.max(0, activeSessions - 1);
      if (browser !== null) {
        await browser.close().catch(() => undefined);
      }
      if (!raw.writableEnded && !raw.destroyed) {
        try {
          raw.end();
        } catch {
          // Already closed.
        }
      }
    }
  });
};
