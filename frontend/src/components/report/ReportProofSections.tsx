/* eslint-disable @next/next/no-img-element */
"use client";

import type {
  CrawledHeading,
  FinalReport,
  PageSnapshot,
} from "@rostify/shared";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Download,
  ExternalLink,
  Eye,
  FileJson,
  FileText,
  Gauge,
  Globe,
  Image as ImageIcon,
  ImageOff,
  Info,
  Layers,
  Link2,
  Lock,
  Monitor,
  Search,
  Server,
  Share2,
  ShieldCheck,
  Smartphone,
  Timer,
  XCircle,
} from "lucide-react";
import * as React from "react";

import {
  fileNameFromUrl,
  formatBytes,
  formatDate,
  formatMs,
  isExpiredOrSoon,
  resolvedOgImage,
  safeHostName,
  safeOrigin,
} from "@/lib/evidence";
import {
  asBoolean,
  asNumber,
  asString,
  asStringArray,
  hostOf,
  scoreBand,
} from "@/lib/report";
import {
  analyzeAiBots,
  estimateVisibilityLeak,
} from "@/lib/seo-solutions";
import { cn } from "@/lib/utils";

import { CopyButton } from "../ui/copy-button";
import { SectionCard } from "./SectionCard";

/* ====================================================================== */
/* 1. AI Bot Visibility Check                                             */
/* ====================================================================== */

export function AiBotVisibilitySection({
  report,
  page,
}: {
  report: FinalReport;
  page: PageSnapshot | null;
}) {
  const metrics = report.category_scores.ai_readiness.metrics;
  const bots = React.useMemo(
    () => analyzeAiBots(page?.robotsTxt),
    [page?.robotsTxt],
  );
  const hasLlmsTxt = asBoolean(metrics.hasLlmsTxt);
  const llmsTxtUrl =
    asString(metrics.llmsTxtUrl) ??
    `${safeOrigin(page?.url ?? report.meta.url)}/llms.txt`;
  const schemaTypes = asStringArray(metrics.schemaTypes);
  const blocked = bots.filter((bot) => !bot.allowed);

  return (
    <SectionCard
      id="ai-bots"
      eyebrow="AI search visibility"
      title="AI Bot Visibility Check"
      description="Which AI answer engines are allowed to crawl and cite this page — parsed from the live robots.txt plus the llms.txt and structured-data checks from the crawl."
      actions={
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold",
            blocked.length === 0
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-red-200 bg-red-50 text-red-700",
          )}
        >
          {blocked.length === 0 ? (
            <CheckCircle2 aria-hidden className="h-3.5 w-3.5" />
          ) : (
            <XCircle aria-hidden className="h-3.5 w-3.5" />
          )}
          {blocked.length === 0
            ? "No AI bot blocked"
            : `${blocked.length} AI bot${blocked.length === 1 ? "" : "s"} blocked`}
        </span>
      }
    >
      <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
        {bots.map((bot) => (
          <div
            key={bot.bot}
            className={cn(
              "rounded-xl border bg-card p-3.5",
              bot.allowed
                ? "border-emerald-200/70"
                : "border-red-200/80 bg-red-50/30",
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className={cn(
                    "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                    bot.allowed
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-red-50 text-red-700",
                  )}
                >
                  <Bot aria-hidden className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-mono text-xs font-semibold">
                    {bot.bot}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {bot.company}
                  </p>
                </div>
              </div>
              <span
                className={cn(
                  "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                  bot.allowed
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-red-200 bg-red-50 text-red-700",
                )}
              >
                {bot.allowed ? "Allowed" : "Blocked"}
              </span>
            </div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-muted-foreground">
              {bot.reason}
            </p>
          </div>
        ))}

        {/* llms.txt */}
        <div
          className={cn(
            "rounded-xl border bg-card p-3.5",
            hasLlmsTxt === true
              ? "border-emerald-200/70"
              : "border-amber-200/80 bg-amber-50/30",
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={cn(
                  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                  hasLlmsTxt === true
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700",
                )}
              >
                <FileText aria-hidden className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-mono text-xs font-semibold">
                  /llms.txt
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  AI answer-engine summary
                </p>
              </div>
            </div>
            <span
              className={cn(
                "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                hasLlmsTxt === true
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-amber-200 bg-amber-50 text-amber-700",
              )}
            >
              {hasLlmsTxt === true
                ? "Published"
                : hasLlmsTxt === false
                  ? "Missing"
                  : "Not measured"}
            </span>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <p className="min-w-0 flex-1 break-all text-[11px] leading-relaxed text-muted-foreground">
              {llmsTxtUrl}
            </p>
            <a
              href={llmsTxtUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-[10px] font-medium transition-colors hover:bg-accent"
            >
              Open
              <ExternalLink aria-hidden className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-secondary/30 px-3.5 py-3">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          <Layers aria-hidden className="h-3.5 w-3.5" />
          Schema types detected
        </span>
        {schemaTypes.length === 0 ? (
          <span className="text-xs text-muted-foreground">
            None parsed from JSON-LD on this page.
          </span>
        ) : (
          schemaTypes.map((type) => (
            <span
              key={type}
              className="rounded-full border border-primary/20 bg-primary/5 px-2 py-0.5 font-mono text-[11px] text-primary"
            >
              {type}
            </span>
          ))
        )}
      </div>

      {page?.robotsTxt ? (
        <details className="group mt-3 rounded-xl border border-border bg-card">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5">
              <Code2 aria-hidden className="h-3.5 w-3.5 text-muted-foreground" />
              View captured robots.txt
            </span>
            <ChevronDown
              aria-hidden
              className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180"
            />
          </summary>
          <pre className="max-h-56 overflow-auto whitespace-pre-wrap break-words border-t border-border bg-secondary/30 p-3.5 font-mono text-[11px] leading-relaxed">
            {page.robotsTxt}
          </pre>
        </details>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">
          No robots.txt was captured for this page. Without one, crawlers are
          allowed by default — but explicit AI-crawler directives and a sitemap
          reference are recommended.
        </p>
      )}
    </SectionCard>
  );
}

/* ====================================================================== */
/* 2. Live Google SERP + Social Share Preview                             */
/* ====================================================================== */

type SocialPlatform = "facebook" | "x" | "linkedin";

const SOCIAL_TABS: { key: SocialPlatform; label: string }[] = [
  { key: "facebook", label: "Facebook" },
  { key: "x", label: "X / Twitter" },
  { key: "linkedin", label: "LinkedIn" },
];

export function SerpSocialPreviewSection({
  page,
}: {
  page: PageSnapshot | null;
}) {
  const [device, setDevice] = React.useState<"desktop" | "mobile">("desktop");
  const [platform, setPlatform] = React.useState<SocialPlatform>("facebook");
  const [faviconFailed, setFaviconFailed] = React.useState(false);
  const [ogImageFailed, setOgImageFailed] = React.useState(false);

  const url = page?.url ?? "";
  const origin = safeOrigin(url);
  const host = safeHostName(url);
  const favicon = page?.faviconUrl || (origin !== "" ? `${origin}/favicon.ico` : "");
  const pathText = React.useMemo(() => {
    if (url === "") return "";
    try {
      const parsed = new URL(url);
      const segments = parsed.pathname.split("/").filter(Boolean);
      return segments.length === 0 ? "" : ` › ${segments.slice(0, 3).join(" › ")}`;
    } catch {
      return "";
    }
  }, [url]);

  const title = (page?.title ?? "").trim();
  const description = (page?.metaDescription ?? "").trim();
  const ogTitle = (page?.ogTags?.["og:title"] ?? "").trim() || title;
  const ogDescription =
    (page?.ogTags?.["og:description"] ?? "").trim() || description;
  const ogImage = resolvedOgImage(page);
  const ogImageIsMissing = ogImage === null || ogImageFailed;

  React.useEffect(() => {
    setFaviconFailed(false);
  }, [favicon]);
  React.useEffect(() => {
    setOgImageFailed(false);
  }, [ogImage]);

  if (page === null) {
    return (
      <SectionCard
        id="serp-social"
        eyebrow="Search & social appearance"
        title="Live Google SERP + Social Share Preview"
        description="Preview the result searchers see and the card shown when your link is shared."
      >
        <p className="rounded-lg border border-dashed border-border bg-secondary/30 px-4 py-6 text-sm leading-relaxed text-muted-foreground">
          The page snapshot is not available for this audit, so the SERP and
          social previews cannot be rendered.
        </p>
      </SectionCard>
    );
  }

  const titleStatus =
    title.length === 0
      ? { tone: "text-red-600", label: "Missing title" }
      : title.length > 60
        ? { tone: "text-amber-600", label: `${title.length} chars — may truncate` }
        : { tone: "text-emerald-700", label: `${title.length} chars — good length` };
  const descStatus =
    description.length === 0
      ? { tone: "text-red-600", label: "Missing meta description" }
      : description.length > 160
        ? { tone: "text-amber-600", label: `${description.length} chars — may truncate` }
        : { tone: "text-emerald-700", label: `${description.length} chars` };

  return (
    <SectionCard
      id="serp-social"
      eyebrow="Search & social appearance"
      title="Live Google SERP + Social Share Preview"
      description="Built from the real title, meta description, favicon and Open Graph tags captured on this page. Switch the device or social platform to see exactly what people get."
      actions={
        <div className="inline-flex rounded-lg border border-border bg-background p-0.5 shadow-sm">
          {(["desktop", "mobile"] as const).map((option) => {
            const Icon = option === "desktop" ? Monitor : Smartphone;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setDevice(option)}
                aria-pressed={device === option}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium capitalize transition-colors",
                  device === option
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon aria-hidden className="h-3.5 w-3.5" />
                {option}
              </button>
            );
          })}
        </div>
      }
    >
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Google SERP */}
        <div>
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              <Search aria-hidden className="h-3.5 w-3.5" />
              Google {device} result
            </p>
            <span className="text-[10px] text-muted-foreground">
              {device === "desktop" ? "600px preview" : "390px preview"}
            </span>
          </div>

          <div
            className={cn(
              "mx-auto w-full rounded-xl border border-border bg-white p-4 shadow-inner",
              device === "desktop" ? "max-w-[600px]" : "max-w-[390px]",
            )}
          >
            <div className="flex items-center gap-2.5">
              {favicon !== "" && !faviconFailed ? (
                <img
                  src={favicon}
                  alt=""
                  width={26}
                  height={26}
                  onError={() => setFaviconFailed(true)}
                  className="h-6 w-6 shrink-0 rounded-full border border-border bg-white object-contain p-0.5"
                />
              ) : (
                <span
                  aria-hidden
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-[11px] font-bold uppercase text-muted-foreground"
                >
                  {host.charAt(0) || "?"}
                </span>
              )}
              <div className="min-w-0 leading-tight">
                <p className="truncate text-[13px] font-medium text-[#202124]">
                  {host}
                </p>
                <p className="truncate text-[11px] text-[#4d5156]">
                  {origin.replace(/^https?:\/\//, "")}
                  <span className="text-[#70757a]">{pathText}</span>
                </p>
              </div>
            </div>

            <p
              className={cn(
                "mt-2 line-clamp-2 break-words text-[#1a0dab] hover:underline",
                device === "desktop" ? "text-[20px] leading-[1.3]" : "text-[18px] leading-[1.3]",
              )}
            >
              {title === ""
                ? "(no title tag — Google will invent a headline)"
                : device === "desktop"
                  ? title.slice(0, 70)
                  : title.slice(0, 58)}
            </p>
            <p className="mt-1 line-clamp-3 break-words text-[13px] leading-[1.5] text-[#4d5156] sm:text-sm">
              {description === ""
                ? "No meta description — Google will pull its own snippet from the page copy."
                : device === "desktop"
                  ? description.slice(0, 170)
                  : description.slice(0, 140)}
            </p>
          </div>

          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
            <span className={titleStatus.tone}>{titleStatus.label}</span>
            <span className={descStatus.tone}>{descStatus.label}</span>
          </div>
        </div>

        {/* Social share */}
        <div>
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              <Share2 aria-hidden className="h-3.5 w-3.5" />
              Social share card
            </p>
            <div className="inline-flex rounded-lg border border-border bg-background p-0.5">
              {SOCIAL_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setPlatform(tab.key)}
                  aria-pressed={platform === tab.key}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                    platform === tab.key
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-center rounded-xl border border-border bg-secondary/40 p-4">
            {platform === "facebook" ? (
              <div className="w-full max-w-[480px] overflow-hidden rounded-md border border-[#dadde1] bg-white shadow-sm">
                {ogImageIsMissing || !ogImage ? (
                  <div className="flex aspect-[1.91/1] flex-col items-center justify-center gap-1.5 bg-secondary text-muted-foreground">
                    <ImageOff aria-hidden className="h-6 w-6" />
                    <span className="text-xs font-medium">og:image missing</span>
                  </div>
                ) : (
                  <img
                    src={ogImage}
                    alt=""
                    onError={() => setOgImageFailed(true)}
                    className="aspect-[1.91/1] w-full object-cover"
                  />
                )}
                <div className="bg-[#f2f3f5] px-3 py-2.5">
                  <p className="text-[11px] uppercase tracking-wide text-[#606770]">
                    {host.toUpperCase()}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[15px] font-semibold leading-snug text-[#1d2129]">
                    {ogTitle || "(no title)"}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-[#606770]">
                    {ogDescription || "No description available."}
                  </p>
                </div>
              </div>
            ) : null}

            {platform === "x" ? (
              <div className="w-full max-w-[440px] overflow-hidden rounded-2xl border border-[#cfd9de] bg-white shadow-sm">
                {ogImageIsMissing || !ogImage ? (
                  <div className="flex aspect-[1.91/1] flex-col items-center justify-center gap-1.5 bg-secondary text-muted-foreground">
                    <ImageOff aria-hidden className="h-6 w-6" />
                    <span className="text-xs font-medium">og:image missing</span>
                  </div>
                ) : (
                  <img
                    src={ogImage}
                    alt=""
                    onError={() => setOgImageFailed(true)}
                    className="aspect-[1.91/1] w-full object-cover"
                  />
                )}
                <div className="px-3 py-2.5">
                  <p className="text-[13px] font-semibold leading-snug text-[#0f1419]">
                    {ogTitle || "(no title)"}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-[#536471]">
                    {ogDescription || "No description available."}
                  </p>
                  <p className="mt-1 text-[12px] text-[#536471]">{host}</p>
                </div>
              </div>
            ) : null}

            {platform === "linkedin" ? (
              <div className="w-full max-w-[480px] overflow-hidden rounded-lg border border-[#e0e0e0] bg-white shadow-sm">
                {ogImageIsMissing || !ogImage ? (
                  <div className="flex aspect-[1.91/1] flex-col items-center justify-center gap-1.5 bg-secondary text-muted-foreground">
                    <ImageOff aria-hidden className="h-6 w-6" />
                    <span className="text-xs font-medium">og:image missing</span>
                  </div>
                ) : (
                  <img
                    src={ogImage}
                    alt=""
                    onError={() => setOgImageFailed(true)}
                    className="aspect-[1.91/1] w-full object-cover"
                  />
                )}
                <div className="px-3.5 py-3">
                  <p className="line-clamp-2 text-[15px] font-semibold leading-snug text-[#000000e6]">
                    {ogTitle || "(no title)"}
                  </p>
                  <p className="mt-1 text-[12px] text-[#00000099]">{host}</p>
                  <p className="mt-1 line-clamp-2 text-[12px] leading-snug text-[#00000099]">
                    {ogDescription || "No description available."}
                  </p>
                </div>
              </div>
            ) : null}
          </div>

          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
            <span
              className={
                ogTitle
                  ? "text-emerald-700"
                  : "text-amber-600"
              }
            >
              og:title {ogTitle ? "set" : "missing"}
            </span>
            <span
              className={
                ogImage && !ogImageFailed
                  ? "text-emerald-700"
                  : "text-amber-600"
              }
            >
              og:image {ogImage && !ogImageFailed ? "set" : "missing or broken"}
            </span>
            {ogImage && !ogImageFailed ? (
              <a
                href={ogImage}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-primary hover:underline"
              >
                Open og:image
                <ExternalLink aria-hidden className="h-3 w-3" />
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </SectionCard>
  );
}

/* ====================================================================== */
/* 3. Visibility Leak % Estimator                                         */
/* ====================================================================== */

export function VisibilityLeakSection({
  report,
  page,
}: {
  report: FinalReport;
  page: PageSnapshot | null;
}) {
  const leak = estimateVisibilityLeak(report, page);
  const [display, setDisplay] = React.useState(0);

  React.useEffect(() => {
    let frame = 0;
    const duration = 900;
    const startedAt = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(leak * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [leak]);

  const scoreGap = Math.max(0, 100 - report.overall_score);
  const factors = [
    {
      label: "Score gap across the six categories",
      points: Math.round(scoreGap * 0.72),
      detail: `Overall score ${Math.round(report.overall_score)}/100 leaves room to improve`,
      active: scoreGap > 0,
    },
    {
      label: "No JSON-LD structured data",
      points: (page?.jsonLdCount ?? 0) === 0 ? 6 : 0,
      detail:
        (page?.jsonLdCount ?? 0) === 0
          ? "AI answer engines cannot verify your entity facts"
          : `${page?.jsonLdCount} JSON-LD block(s) detected`,
      active: (page?.jsonLdCount ?? 0) === 0,
    },
    {
      label: "Missing or unrecognised XML sitemap",
      points: page?.hasSitemap === false ? 4 : 0,
      detail: page?.hasSitemap
        ? "Sitemap found"
        : "No sitemap was found during the crawl",
      active: page?.hasSitemap === false,
    },
    {
      label: "Missing canonical URL",
      points: !page?.canonical ? 4 : 0,
      detail: page?.canonical
        ? `Canonical: ${page.canonical}`
        : "No self-referencing canonical tag was found",
      active: !page?.canonical,
    },
  ].filter((factor) => factor.active);

  const tone =
    leak >= 50
      ? {
          text: "text-red-600",
          bar: "from-red-500 via-orange-500 to-amber-400",
          label: "Severe leak",
        }
      : leak >= 25
        ? {
            text: "text-amber-600",
            bar: "from-amber-500 via-amber-400 to-yellow-300",
            label: "Noticeable leak",
          }
        : {
            text: "text-emerald-700",
            bar: "from-emerald-500 via-teal-400 to-sky-400",
            label: "Small leak",
          };

  return (
    <SectionCard
      id="visibility-leak"
      eyebrow="Traffic at risk"
      title="Visibility Leak Estimator"
      description="An explainable estimate of how much potential organic and AI-assistant visibility this page is leaving on the table, derived only from the real crawl and score gaps — not a Google metric."
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-center">
        <div className="rounded-2xl border border-border bg-gradient-to-br from-background to-secondary/40 p-5 shadow-sm">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Estimated visibility leak
              </p>
              <p className={cn("mt-1 text-5xl font-semibold leading-none tabular-nums", tone.text)}>
                {display}
                <span className="text-2xl">%</span>
              </p>
            </div>
            <span
              className={cn(
                "rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-semibold",
                tone.text,
              )}
            >
              {tone.label}
            </span>
          </div>

          <div
            className="mt-4 h-3 w-full overflow-hidden rounded-full bg-secondary"
            role="img"
            aria-label={`Estimated visibility leak ${leak} percent`}
          >
            <div
              className={cn("h-full rounded-full bg-gradient-to-r transition-[width] duration-100", tone.bar)}
              style={{ width: `${display}%` }}
            />
          </div>
          <div className="mt-1.5 flex justify-between text-[10px] text-muted-foreground">
            <span>0% · fully captured</span>
            <span>100% · maximum leak</span>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            Current score{" "}
            <strong className="font-semibold text-foreground">
              {Math.round(report.overall_score)}/100
            </strong>{" "}
            leaves a{" "}
            <strong className="font-semibold text-foreground">
              {Math.round(scoreGap)}-point gap
            </strong>
            . {factors.length > 0
              ? `${factors.length} measurable signal${factors.length === 1 ? "" : "s"} below are contributing to the leak.`
              : "No additional structural leak signals were detected."}
          </p>
        </div>

        <div className="space-y-2">
          {factors.length === 0 ? (
            <p className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm leading-relaxed text-emerald-800">
              <CheckCircle2 aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
              No structural leak signals were detected — the remaining gap comes
              from the category scores themselves.
            </p>
          ) : (
            factors.map((factor) => (
              <div
                key={factor.label}
                className="flex items-start justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-3"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                    <AlertTriangle aria-hidden className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium leading-snug">{factor.label}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                      {factor.detail}
                    </p>
                  </div>
                </div>
                {factor.points > 0 ? (
                  <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-amber-700">
                    +{factor.points}%
                  </span>
                ) : null}
              </div>
            ))
          )}
        </div>
      </div>
    </SectionCard>
  );
}

/* ====================================================================== */
/* 4. Heading & Link X-Ray                                                */
/* ====================================================================== */

export function XRaySection({ page }: { page: PageSnapshot | null }) {
  const hasStoredHeadings = (page?.headings?.length ?? 0) > 0;

  const headings = React.useMemo<CrawledHeading[]>(() => {
    if (hasStoredHeadings && page?.headings) return page.headings;
    const fallback: CrawledHeading[] = [];
    for (const text of page?.h1 ?? []) fallback.push({ level: 1, text });
    for (const text of page?.h2 ?? []) fallback.push({ level: 2, text });
    for (const text of page?.h3 ?? []) fallback.push({ level: 3, text });
    return fallback;
  }, [hasStoredHeadings, page]);

  const headingRows = React.useMemo(() => {
    let previous = 0;
    return headings.map((heading, index) => {
      const skippedBefore =
        previous > 0 && heading.level > previous + 1
          ? { from: previous, to: heading.level }
          : null;
      previous = heading.level;
      return { ...heading, key: `${index}-${heading.level}`, skippedBefore };
    });
  }, [headings]);

  const skippedCount = headingRows.filter((row) => row.skippedBefore !== null).length;

  const links = page?.links ?? [];
  const internalCount = links.filter((link) => link.kind === "internal").length;
  const externalCount = links.filter((link) => link.kind === "external").length;
  const brokenCount = links.filter((link) => link.broken).length;
  const probedCount = links.filter((link) => link.status !== null).length;
  const totalLinks =
    links.length > 0
      ? links.length
      : (page?.internalLinkCount ?? 0) + (page?.externalLinkCount ?? 0);

  const headingCounts = React.useMemo(() => {
    const counts = new Map<number, number>();
    for (const heading of headings) {
      counts.set(heading.level, (counts.get(heading.level) ?? 0) + 1);
    }
    return counts;
  }, [headings]);

  return (
    <SectionCard
      id="xray"
      eyebrow="Structure X-Ray"
      title="Heading & Link X-Ray"
      description="See the real heading outline in DOM order (including skipped levels) and every probed link grouped by internal, external and broken status."
    >
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Heading tree */}
        <div className="min-w-0 rounded-xl border border-border bg-card p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              <Layers aria-hidden className="h-3.5 w-3.5" />
              Heading tree
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {[1, 2, 3, 4, 5, 6].map((level) =>
                (headingCounts.get(level) ?? 0) > 0 ? (
                  <span
                    key={level}
                    className="rounded-full border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                  >
                    H{level}×{headingCounts.get(level)}
                  </span>
                ) : null,
              )}
              {skippedCount > 0 ? (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                  {skippedCount} skip{skippedCount === 1 ? "" : "s"}
                </span>
              ) : headings.length > 0 ? (
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                  In order
                </span>
              ) : null}
            </div>
          </div>

          {headingRows.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border bg-secondary/30 px-3.5 py-5 text-xs leading-relaxed text-muted-foreground">
              No H1–H6 headings were found on this page. Add a single descriptive
              H1 and structure supporting sections with H2/H3.
            </p>
          ) : (
            <div className="max-h-80 space-y-1 overflow-auto pr-1">
              {headingRows.map((row) => (
                <React.Fragment key={row.key}>
                  {row.skippedBefore ? (
                    <p className="my-1 flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] font-medium text-amber-800">
                      <AlertTriangle aria-hidden className="h-3 w-3 shrink-0" />
                      Skipped H{row.skippedBefore.from + 1}–H{row.skippedBefore.to - 1} before this heading
                    </p>
                  ) : null}
                  <div
                    className="flex items-start gap-2 rounded-lg border border-transparent px-2 py-1.5 hover:border-border hover:bg-secondary/30"
                    style={{ marginLeft: `${Math.min(row.level - 1, 5) * 14}px` }}
                  >
                    <span
                      className={cn(
                        "mt-0.5 inline-flex shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold",
                        row.level === 1
                          ? "bg-primary/10 text-primary"
                          : "bg-secondary text-muted-foreground",
                      )}
                    >
                      H{row.level}
                    </span>
                    <span className="min-w-0 break-words text-xs leading-relaxed">
                      {row.text}
                    </span>
                  </div>
                </React.Fragment>
              ))}
            </div>
          )}
          {!hasStoredHeadings && headingRows.length > 0 ? (
            <p className="mt-2 text-[10px] text-muted-foreground">
              Reconstructed from H1/H2/H3 tags — re-run the audit for exact DOM order.
            </p>
          ) : null}
        </div>

        {/* Link tree */}
        <div className="min-w-0 rounded-xl border border-border bg-card p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              <Link2 aria-hidden className="h-3.5 w-3.5" />
              Link tree
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-full border border-border bg-background px-2 py-0.5 text-[10px] text-muted-foreground">
                {internalCount || page?.internalLinkCount || 0} internal
              </span>
              <span className="rounded-full border border-border bg-background px-2 py-0.5 text-[10px] text-muted-foreground">
                {externalCount || page?.externalLinkCount || 0} external
              </span>
              <span
                className={cn(
                  "rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                  brokenCount > 0
                    ? "border-red-200 bg-red-50 text-red-700"
                    : "border-emerald-200 bg-emerald-50 text-emerald-700",
                )}
              >
                {brokenCount} broken
              </span>
            </div>
          </div>

          {totalLinks > 0 && links.length > 0 ? (
            <div className="mb-3 flex h-2 overflow-hidden rounded-full bg-secondary">
              <div
                className="bg-primary"
                style={{
                  width: `${(internalCount / Math.max(1, links.length)) * 100}%`,
                }}
              />
              <div
                className="bg-sky-400"
                style={{
                  width: `${(externalCount / Math.max(1, links.length)) * 100}%`,
                }}
              />
              <div
                className="bg-red-500"
                style={{
                  width: `${(brokenCount / Math.max(1, links.length)) * 100}%`,
                }}
              />
            </div>
          ) : null}

          {links.length === 0 ? (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-border bg-background px-3 py-2">
                  <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                    Internal links
                  </p>
                  <p className="text-lg font-semibold tabular-nums">
                    {page?.internalLinkCount ?? 0}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-background px-3 py-2">
                  <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                    External links
                  </p>
                  <p className="text-lg font-semibold tabular-nums">
                    {page?.externalLinkCount ?? 0}
                  </p>
                </div>
              </div>
              <p className="rounded-lg border border-dashed border-border bg-secondary/30 px-3.5 py-4 text-xs leading-relaxed text-muted-foreground">
                Link-level probe data was not stored for this audit. Re-run the
                audit to populate every internal/external/broken link here.
              </p>
            </div>
          ) : (
            <>
              <div className="max-h-80 space-y-1 overflow-auto pr-1">
                {links.map((link, index) => {
                  const isBroken = link.broken || (link.status !== null && link.status >= 400);
                  const isInternal = link.kind === "internal";
                  return (
                    <a
                      key={`${link.href}-${index}`}
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                      className={cn(
                        "flex items-start gap-2 rounded-lg border px-2 py-1.5 transition-colors",
                        isBroken
                          ? "border-red-200 bg-red-50/50 hover:bg-red-50"
                          : "border-transparent hover:border-border hover:bg-secondary/30",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded",
                          isBroken
                            ? "bg-red-100 text-red-700"
                            : isInternal
                              ? "bg-primary/10 text-primary"
                              : "bg-sky-100 text-sky-700",
                        )}
                      >
                        {isBroken ? (
                          <AlertTriangle aria-hidden className="h-3 w-3" />
                        ) : isInternal ? (
                          <Link2 aria-hidden className="h-3 w-3" />
                        ) : (
                          <ExternalLink aria-hidden className="h-3 w-3" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-medium">
                          {link.text.trim() === "" ? "(no anchor text)" : link.text}
                        </span>
                        <span className="block truncate text-[10px] text-muted-foreground">
                          {link.href}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "mt-0.5 shrink-0 rounded-full border px-1.5 py-0.5 font-mono text-[10px] font-semibold",
                          isBroken
                            ? "border-red-200 bg-white text-red-700"
                            : link.status !== null
                              ? "border-emerald-200 bg-white text-emerald-700"
                              : "border-border bg-white text-muted-foreground",
                        )}
                      >
                        {link.status !== null ? link.status : "unprobed"}
                      </span>
                    </a>
                  );
                })}
              </div>
              <p className="mt-2.5 text-[10px] text-muted-foreground">
                {links.length} unique link{links.length === 1 ? "" : "s"} captured ·{" "}
                {probedCount} probed live for HTTP status · {brokenCount} broken.
                {brokenCount === 0 && probedCount > 0
                  ? " No broken links detected."
                  : ""}
              </p>
            </>
          )}
        </div>
      </div>
    </SectionCard>
  );
}

/* ====================================================================== */
/* 5. Crawl Proof + Raw Evidence Drawer                                   */
/* ====================================================================== */

function ProofTile({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "good" | "warn" | "bad";
}) {
  return (
    <div className="rounded-xl border border-border bg-card px-3.5 py-3">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
        {label}
      </p>
      <p
        className={cn(
          "mt-0.5 text-base font-semibold tabular-nums",
          tone === "good" && "text-emerald-700",
          tone === "warn" && "text-amber-600",
          tone === "bad" && "text-red-600",
        )}
      >
        {value}
      </p>
      {hint ? (
        <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export function CrawlProofSection({
  page,
  report,
}: {
  page: PageSnapshot | null;
  report: FinalReport;
}) {
  const [open, setOpen] = React.useState(false);

  if (page === null) {
    return (
      <SectionCard
        id="crawl-proof"
        eyebrow="Raw evidence"
        title="Crawl Proof & Live Network Evidence"
        description="The measured response, timing, redirect, SSL and asset-size facts behind the scan."
      >
        <p className="rounded-lg border border-dashed border-border bg-secondary/30 px-4 py-6 text-sm leading-relaxed text-muted-foreground">
          The crawl snapshot was not stored for this audit, so the network proof
          drawer has no evidence to show. Re-run the audit to capture it.
        </p>
      </SectionCard>
    );
  }

  const status = page.statusCode;
  const statusTone: "good" | "warn" | "bad" =
    status >= 200 && status < 300 ? "good" : status >= 300 && status < 400 ? "warn" : "bad";

  const ttfb = page.ttfbMs ?? null;
  const ttfbTone: "good" | "warn" | "bad" | undefined =
    ttfb === null ? undefined : ttfb <= 600 ? "good" : ttfb <= 1200 ? "warn" : "bad";

  const sslExpiresAt = page.sslExpiresAt ?? null;
  const sslSoon =
    sslExpiresAt !== null && isExpiredOrSoon(sslExpiresAt, report.meta.audited_at, 21);
  const sslExpired =
    sslExpiresAt !== null &&
    !Number.isNaN(Date.parse(sslExpiresAt)) &&
    !Number.isNaN(Date.parse(report.meta.audited_at)) &&
    Date.parse(sslExpiresAt) < Date.parse(report.meta.audited_at);
  const daysLeft =
    sslExpiresAt !== null &&
    !Number.isNaN(Date.parse(sslExpiresAt)) &&
    !Number.isNaN(Date.parse(report.meta.audited_at))
      ? Math.floor(
          (Date.parse(sslExpiresAt) - Date.parse(report.meta.audited_at)) / 86_400_000,
        )
      : null;

  const redirectChain =
    page.redirectChain && page.redirectChain.length > 0
      ? page.redirectChain
      : [page.url];

  const sizeRows = [
    { label: "HTML document", value: page.htmlBytes ?? null, bar: "bg-primary" },
    { label: "JavaScript", value: page.jsBytes ?? null, bar: "bg-amber-400" },
    { label: "CSS", value: page.cssBytes ?? null, bar: "bg-sky-400" },
    { label: "Images", value: page.imageBytes ?? null, bar: "bg-emerald-500" },
  ];
  const maxSize = Math.max(1, ...sizeRows.map((row) => row.value ?? 0));
  const noEvidence =
    page.ttfbMs == null &&
    page.htmlBytes == null &&
    page.jsBytes == null &&
    page.cssBytes == null &&
    page.imageBytes == null &&
    page.requestCount == null &&
    page.sslExpiresAt == null;

  const evidence = {
    url: page.url,
    statusCode: page.statusCode,
    isHttps: page.isHttps ?? null,
    crawledAt: report.meta.audited_at,
    crawlDurationMs: page.crawlDurationMs ?? null,
    ttfbMs: page.ttfbMs ?? null,
    requestCount: page.requestCount ?? null,
    totalTransferBytes: page.totalTransferBytes ?? null,
    transferBreakdown: {
      htmlBytes: page.htmlBytes ?? null,
      jsBytes: page.jsBytes ?? null,
      cssBytes: page.cssBytes ?? null,
      imageBytes: page.imageBytes ?? null,
    },
    ssl: {
      expiresAt: page.sslExpiresAt ?? null,
      issuer: page.sslIssuer ?? null,
    },
    redirectChain: page.redirectChain ?? null,
    headings: page.headings ?? null,
    faviconUrl: page.faviconUrl ?? null,
    robotsTxtCaptured: typeof page.robotsTxt === "string",
    hasSitemap: page.hasSitemap ?? null,
    heavyImages: page.heavyImages ?? null,
    links: page.links ?? null,
  };
  const evidenceJson = JSON.stringify(evidence, null, 2);

  function handleDownload() {
    try {
      const blob = new Blob([evidenceJson], { type: "application/json" });
      const href = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = href;
      anchor.download = `rostify-crawl-evidence-${hostOf(report.meta.url).replace(/[^a-z0-9.-]/gi, "_")}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(href);
    } catch {
      // Download can fail in restricted browsers; copy is still available.
    }
  }

  return (
    <SectionCard
      id="crawl-proof"
      eyebrow="Raw evidence"
      title="Crawl Proof & Live Network Evidence"
      description="The measured response, timing, redirect, SSL and asset-size facts behind this scan — straight from the crawler, not estimated."
      actions={
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-2 text-xs font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          <FileJson aria-hidden className="h-3.5 w-3.5" />
          {open ? "Hide raw evidence" : "Open raw evidence"}
          {open ? (
            <ChevronUp aria-hidden className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown aria-hidden className="h-3.5 w-3.5" />
          )}
        </button>
      }
    >
      {noEvidence ? (
        <p className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-900">
          <Info aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          Some fields below were not captured for this audit (it may pre-date
          network evidence capture). Re-run the audit to populate TTFB, transfer
          sizes, redirect hops and SSL expiry.
        </p>
      ) : null}

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <ProofTile
          label="HTTP status"
          value={status > 0 ? String(status) : "—"}
          hint={status > 0 ? (status < 300 ? "Successful response" : "Non-2xx response") : "No response recorded"}
          tone={statusTone}
        />
        <ProofTile
          label="TTFB"
          value={formatMs(ttfb)}
          hint={ttfb === null ? "Not captured" : ttfb <= 600 ? "Good server response" : "Slow first byte"}
          tone={ttfbTone}
        />
        <ProofTile
          label="Total transferred"
          value={formatBytes(page.totalTransferBytes ?? null)}
          hint={`${page.requestCount ?? "—"} request${page.requestCount === 1 ? "" : "s"} observed`}
        />
        <ProofTile
          label="Crawl duration"
          value={page.crawlDurationMs != null ? formatMs(page.crawlDurationMs) : "—"}
          hint="Full page crawl including assets"
        />
        <ProofTile
          label="SSL certificate"
          value={sslExpiresAt ? formatDate(sslExpiresAt) : page.isHttps === false ? "No HTTPS" : "—"}
          hint={
            sslExpiresAt
              ? sslExpired
                ? `Expired${daysLeft !== null ? ` ${Math.abs(daysLeft)} days before audit` : ""}`
                : `${page.sslIssuer ? `${page.sslIssuer} · ` : ""}${daysLeft !== null ? `${daysLeft} days remaining at audit` : "Expiry recorded"}`
              : "Certificate expiry not captured"
          }
          tone={
            sslExpiresAt
              ? sslExpired
                ? "bad"
                : sslSoon
                  ? "warn"
                  : "good"
              : page.isHttps === false
                ? "bad"
                : undefined
          }
        />
        <ProofTile
          label="Redirect hops"
          value={String(Math.max(0, redirectChain.length - 1))}
          hint={
            redirectChain.length <= 1
              ? "Resolved directly — no redirects"
              : `${redirectChain.length} URLs in the chain`
          }
          tone={redirectChain.length <= 2 ? "good" : "warn"}
        />
        <ProofTile
          label="HTML document"
          value={formatBytes(page.htmlBytes ?? null)}
          hint="Final response body size"
        />
        <ProofTile
          label="Assets"
          value={`${formatBytes((page.jsBytes ?? 0) + (page.cssBytes ?? 0) + (page.imageBytes ?? 0))}`}
          hint={`JS ${formatBytes(page.jsBytes ?? null)} · CSS ${formatBytes(page.cssBytes ?? null)} · Images ${formatBytes(page.imageBytes ?? null)}`}
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="mb-3 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            <Activity aria-hidden className="h-3.5 w-3.5" />
            Transfer size breakdown
          </p>
          <div className="space-y-2.5">
            {sizeRows.map((row) => (
              <div key={row.label} className="flex items-center gap-3">
                <span className="w-28 shrink-0 text-xs text-muted-foreground">
                  {row.label}
                </span>
                <span className="relative h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                  <span
                    className={cn("absolute inset-y-0 left-0 rounded-full", row.bar)}
                    style={{
                      width: `${row.value === null ? 0 : Math.max(2, (row.value / maxSize) * 100)}%`,
                    }}
                  />
                </span>
                <span className="w-20 shrink-0 text-right text-[11px] font-medium tabular-nums">
                  {formatBytes(row.value)}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">
            Sizes come from response headers / content-length observed by the
            crawler. Compressed transfer sizes, not decoded payloads.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <p className="mb-3 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            <Server aria-hidden className="h-3.5 w-3.5" />
            Redirect chain
          </p>
          <div className="space-y-1.5">
            {redirectChain.map((hop, index) => (
              <div key={`${hop}-${index}`} className="flex items-start gap-2">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-secondary text-[10px] font-semibold text-muted-foreground">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <p className="break-all font-mono text-[11px] leading-relaxed">
                    {hop}
                  </p>
                  {index < redirectChain.length - 1 ? (
                    <p className="flex items-center gap-1 text-[10px] text-muted-foreground">
                      <ArrowRight aria-hidden className="h-3 w-3" />
                      redirects to
                    </p>
                  ) : (
                    <p className="flex items-center gap-1 text-[10px] text-emerald-700">
                      {status > 0 ? `Final response · HTTP ${status}` : "Final URL"}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
          {page.isHttps === false ? (
            <p className="mt-3 flex items-start gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-2 text-[11px] leading-relaxed text-red-800">
              <Lock aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              This page resolves over plain HTTP. Redirect it to HTTPS with a single
              301 hop.
            </p>
          ) : null}
        </div>
      </div>

      {open ? (
        <div className="mt-5 overflow-hidden rounded-xl border border-border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/30 px-3.5 py-2.5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Raw evidence drawer
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Machine-readable crawl proof for this audit.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <CopyButton text={evidenceJson} label="Copy JSON" />
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                <Download aria-hidden className="h-3.5 w-3.5" />
                Download
              </button>
            </div>
          </div>
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words bg-background p-4 font-mono text-[11px] leading-relaxed">
            {evidenceJson}
          </pre>
        </div>
      ) : null}
    </SectionCard>
  );
}

/* ====================================================================== */
/* 6. First-5-Seconds Fold Test                                           */
/* ====================================================================== */

export function FoldTestSection({
  page,
  report,
}: {
  page: PageSnapshot | null;
  report: FinalReport;
}) {
  const [device, setDevice] = React.useState<"desktop" | "mobile">("desktop");
  const [imageFailed, setImageFailed] = React.useState(false);

  const desktopSrc =
    page?.screenshotDesktopUrl || report.screenshots.target.desktop || "";
  const mobileSrc =
    page?.screenshotMobileUrl || report.screenshots.target.mobile || "";
  const src = device === "desktop" ? desktopSrc : mobileSrc;
  const otherSrc = device === "desktop" ? mobileSrc : desktopSrc;

  React.useEffect(() => {
    setImageFailed(false);
  }, [src]);

  const perf = report.category_scores.performance.metrics;
  const lcp = asNumber(perf.lcp_seconds);
  const cls = asNumber(perf.cls);
  const h1 = page?.h1?.[0] ?? "";
  const title = (page?.title ?? "").trim();
  const description = (page?.metaDescription ?? "").trim();

  const observations: {
    label: string;
    detail: string;
    state: "pass" | "warn" | "fail" | "info";
  }[] = [
    {
      label: "Headline visible above the fold",
      detail: h1 !== "" ? `“${h1}”` : "No H1 headline was found in the hero area.",
      state: h1 !== "" ? "pass" : "fail",
    },
    {
      label: "Search snippet ready",
      detail:
        title !== ""
          ? description !== ""
            ? `Title ${title.length} chars · description ${description.length} chars`
            : "Title present but meta description is missing."
          : "No title tag — Google will write its own.",
      state:
        title !== "" && description !== ""
          ? "pass"
          : title !== "" || description !== ""
            ? "warn"
            : "fail",
    },
    {
      label: "Largest Contentful Paint",
      detail:
        lcp === null
          ? "Lighthouse LCP was not measured for this run."
          : `${lcp.toFixed(2)}s — hero content loads ${lcp <= 2.5 ? "within the good threshold" : "slower than the 2.5s good threshold"}.`,
      state: lcp === null ? "info" : lcp <= 2.5 ? "pass" : lcp <= 4 ? "warn" : "fail",
    },
    {
      label: "Layout stability (CLS)",
      detail:
        cls === null
          ? "Lighthouse CLS was not measured for this run."
          : `${cls.toFixed(3)} — ${cls <= 0.1 ? "stable first screen" : "elements shift during the first view"}.`,
      state: cls === null ? "info" : cls <= 0.1 ? "pass" : cls <= 0.25 ? "warn" : "fail",
    },
  ];

  const stateIcon = {
    pass: <CheckCircle2 aria-hidden className="h-4 w-4 text-emerald-600" />,
    warn: <AlertTriangle aria-hidden className="h-4 w-4 text-amber-600" />,
    fail: <XCircle aria-hidden className="h-4 w-4 text-red-600" />,
    info: <Info aria-hidden className="h-4 w-4 text-muted-foreground" />,
  } as const;

  return (
    <SectionCard
      id="fold-test"
      eyebrow="First 5 seconds"
      title="Above-the-Fold Test"
      description="A real viewport screenshot of your page with a typical fold line overlay — plus the signals a visitor and crawler meet before they scroll."
      actions={
        <div className="inline-flex rounded-lg border border-border bg-background p-0.5 shadow-sm">
          {(["desktop", "mobile"] as const).map((option) => {
            const Icon = option === "desktop" ? Monitor : Smartphone;
            const targetSrc = option === "desktop" ? desktopSrc : mobileSrc;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setDevice(option)}
                aria-pressed={device === option}
                disabled={targetSrc === ""}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium capitalize transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                  device === option
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon aria-hidden className="h-3.5 w-3.5" />
                {option}
              </button>
            );
          })}
        </div>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div>
          {src === "" || imageFailed ? (
            <div className="flex min-h-[240px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-secondary/30 p-6 text-center">
              <ImageOff aria-hidden className="h-6 w-6 text-muted-foreground" />
              <p className="text-sm font-medium">No {device} screenshot stored</p>
              <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
                {otherSrc !== ""
                  ? `Switch to ${device === "desktop" ? "mobile" : "desktop"} to see the stored capture, or run the audit again.`
                  : "Screenshots could not be captured for this audit. Run the audit again to retry."}
              </p>
            </div>
          ) : (
            <figure className="rounded-xl border border-border bg-card p-2 shadow-sm">
              <div
                className={cn(
                  "relative mx-auto overflow-hidden rounded-lg border border-border bg-secondary/30",
                  device === "mobile" ? "max-w-[300px]" : "w-full",
                )}
              >
                <img
                  src={src}
                  alt={`${device} viewport screenshot of ${safeHostName(page?.url ?? report.meta.url)} with fold line overlay`}
                  onError={() => setImageFailed(true)}
                  className="block w-full"
                />
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-orange-500"
                  style={{ top: device === "desktop" ? "80%" : "85%" }}
                >
                  <span className="absolute right-2 -top-3 rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-semibold text-white shadow">
                    Fold line
                  </span>
                </div>
              </div>
              <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] text-muted-foreground">
                <span>
                  {device === "desktop" ? "Desktop capture · 1440 × 900" : "Mobile capture · 390 × 844"} ·
                  Fold overlay approximates browser chrome.
                </span>
                <a
                  href={src}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  Open full image
                  <ExternalLink aria-hidden className="h-3 w-3" />
                </a>
              </figcaption>
            </figure>
          )}
        </div>

        <div className="space-y-2">
          <p className="mb-1 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            <Eye aria-hidden className="h-3.5 w-3.5" />
            What a visitor gets in the first 5 seconds
          </p>
          {observations.map((observation) => (
            <div
              key={observation.label}
              className="flex items-start gap-2.5 rounded-xl border border-border bg-card px-3.5 py-3"
            >
              <span className="mt-0.5 shrink-0">{stateIcon[observation.state]}</span>
              <div className="min-w-0">
                <p className="text-xs font-semibold leading-snug">{observation.label}</p>
                <p className="mt-0.5 break-words text-[11px] leading-relaxed text-muted-foreground">
                  {observation.detail}
                </p>
              </div>
            </div>
          ))}
          {page?.viewportMeta ? (
            <p className="rounded-lg border border-border bg-secondary/30 px-3 py-2 text-[10px] leading-relaxed text-muted-foreground">
              Viewport meta: <span className="font-mono">{page.viewportMeta}</span>
            </p>
          ) : null}
        </div>
      </div>
    </SectionCard>
  );
}

/* ====================================================================== */
/* 7. Image & Asset Bloat Detector                                        */
/* ====================================================================== */

type BloatRow = {
  src: string;
  alt: string | null;
  bytes: number | null;
  width: number | null;
  height: number | null;
  hasDimensions: boolean | null;
};

const HEAVY_IMAGE_BYTES = 200 * 1024;

export function AssetBloatSection({ page }: { page: PageSnapshot | null }) {
  const [showAll, setShowAll] = React.useState(false);

  const rows = React.useMemo<BloatRow[]>(() => {
    if (page === null) return [];
    const evidence = page.heavyImages ?? [];
    const list: BloatRow[] =
      evidence.length > 0
        ? evidence.map((image) => ({
            src: image.src,
            alt: image.alt,
            bytes: image.bytes ?? null,
            width: image.width ?? null,
            height: image.height ?? null,
            hasDimensions: image.hasDimensions ?? null,
          }))
        : (page.images ?? []).map((image) => ({
            src: image.src,
            alt: image.alt,
            bytes: null,
            width: null,
            height: null,
            hasDimensions: null,
          }));
    return [...list].sort((a, b) => (b.bytes ?? -1) - (a.bytes ?? -1));
  }, [page]);

  const maxBytes = Math.max(1, ...rows.map((row) => row.bytes ?? 0));
  const measured = rows.filter((row) => row.bytes !== null);
  const totalBytes = measured.reduce((sum, row) => sum + (row.bytes ?? 0), 0);
  const heavyCount = rows.filter((row) => (row.bytes ?? 0) >= HEAVY_IMAGE_BYTES).length;
  const missingAlt = rows.filter((row) => row.alt === null || row.alt.trim() === "").length;
  const missingDimensions = rows.filter((row) => row.hasDimensions === false).length;
  const hasDimensionsData = rows.some((row) => row.hasDimensions !== null);
  const heaviest = rows.find((row) => row.bytes !== null) ?? null;
  const visibleRows = showAll ? rows : rows.slice(0, 12);

  return (
    <SectionCard
      id="asset-bloat"
      eyebrow="Page weight"
      title="Image & Asset Bloat Detector"
      description="Real image files found on the page, sorted heaviest first, with missing alt text and missing width/height attributes that cause layout shift."
      actions={
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold",
            heavyCount > 0 || missingAlt > 0
              ? "border-amber-200 bg-amber-50 text-amber-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700",
          )}
        >
          {heavyCount > 0 || missingAlt > 0 ? (
            <AlertTriangle aria-hidden className="h-3.5 w-3.5" />
          ) : (
            <CheckCircle2 aria-hidden className="h-3.5 w-3.5" />
          )}
          {rows.length} image{rows.length === 1 ? "" : "s"} scanned
        </span>
      }
    >
      <div className="mb-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        <ProofTile label="Images found" value={String(rows.length)} hint="Sampled up to 60 from the DOM" />
        <ProofTile
          label="Measured image weight"
          value={measured.length > 0 ? formatBytes(totalBytes) : "—"}
          hint={
            heaviest
              ? `Heaviest: ${fileNameFromUrl(heaviest.src)} (${formatBytes(heaviest.bytes)})`
              : "Re-run audit to measure byte sizes"
          }
        />
        <ProofTile
          label="Heavy images"
          value={String(heavyCount)}
          hint="Individual files ≥ 200 KB"
          tone={heavyCount > 0 ? "warn" : "good"}
        />
        <ProofTile
          label="Missing alt text"
          value={String(missingAlt)}
          hint="Fails accessibility & Image Search"
          tone={missingAlt > 0 ? "warn" : "good"}
        />
        <ProofTile
          label="No width/height"
          value={hasDimensionsData ? String(missingDimensions) : "—"}
          hint={hasDimensionsData ? "Risk of CLS layout shift" : "Not captured for this audit"}
          tone={hasDimensionsData ? (missingDimensions > 0 ? "warn" : "good") : undefined}
        />
      </div>

      {rows.length === 0 ? (
        <p className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm leading-relaxed text-emerald-800">
          <CheckCircle2 aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          No <span className="font-mono">&lt;img&gt;</span> elements were found on
          this page. Either it is genuinely image-light, or images are rendered
          with CSS backgrounds / canvas — which search engines and screen readers
          cannot index as images.
        </p>
      ) : (
        <>
          {measured.length === 0 ? (
            <p className="mb-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-900">
              <Info aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Byte sizes and width/height checks were not captured for this audit.
              Re-run the audit to measure each image file.
            </p>
          ) : null}

          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/40 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                  <th className="px-3.5 py-2.5 font-semibold">Image file</th>
                  <th className="px-3.5 py-2.5 font-semibold">Transfer size</th>
                  <th className="px-3.5 py-2.5 font-semibold">Alt text</th>
                  <th className="px-3.5 py-2.5 font-semibold">Dimensions</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row, index) => {
                  const fileName = fileNameFromUrl(row.src);
                  const isHeavy = (row.bytes ?? 0) >= HEAVY_IMAGE_BYTES;
                  const sizePct =
                    row.bytes === null
                      ? 0
                      : Math.max(2, (row.bytes / maxBytes) * 100);
                  const hasAlt = row.alt !== null && row.alt.trim() !== "";
                  const dimsKnown =
                    row.width !== null && row.height !== null && row.width > 0 && row.height > 0;
                  return (
                    <tr
                      key={`${row.src}-${index}`}
                      className="border-b border-border/70 align-top last:border-0 hover:bg-secondary/25"
                    >
                      <td className="max-w-[260px] px-3.5 py-3">
                        <div className="flex items-start gap-2">
                          <ImageIcon
                            aria-hidden
                            className={cn(
                              "mt-0.5 h-4 w-4 shrink-0",
                              isHeavy ? "text-amber-600" : "text-muted-foreground",
                            )}
                          />
                          <div className="min-w-0">
                            <a
                              href={row.src}
                              target="_blank"
                              rel="noreferrer"
                              className="block truncate text-xs font-semibold hover:text-primary hover:underline"
                              title={fileName}
                            >
                              {fileName}
                            </a>
                            <p className="mt-0.5 truncate text-[10px] text-muted-foreground" title={row.src}>
                              {row.src}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3.5 py-3">
                        <div className="flex items-center gap-2">
                          <span className="relative h-1.5 w-20 overflow-hidden rounded-full bg-secondary">
                            <span
                              className={cn(
                                "absolute inset-y-0 left-0 rounded-full",
                                isHeavy ? "bg-amber-500" : "bg-primary",
                              )}
                              style={{ width: `${sizePct}%` }}
                            />
                          </span>
                          <span
                            className={cn(
                              "w-20 text-right text-xs tabular-nums",
                              isHeavy ? "font-semibold text-amber-700" : "text-muted-foreground",
                            )}
                          >
                            {formatBytes(row.bytes)}
                          </span>
                        </div>
                        {isHeavy ? (
                          <p className="mt-1 text-[10px] font-medium text-amber-700">
                            Heavy — convert to WebP/AVIF
                          </p>
                        ) : null}
                      </td>
                      <td className="max-w-[190px] px-3.5 py-3">
                        {hasAlt ? (
                          <span
                            className="block truncate text-xs text-muted-foreground"
                            title={row.alt ?? ""}
                          >
                            {row.alt}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                            <AlertTriangle aria-hidden className="h-3 w-3" />
                            Missing alt
                          </span>
                        )}
                      </td>
                      <td className="px-3.5 py-3">
                        {dimsKnown ? (
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {row.width} × {row.height}
                          </span>
                        ) : null}
                        {row.hasDimensions === true ? (
                          <span className="block text-[10px] text-emerald-700">
                            width/height set
                          </span>
                        ) : row.hasDimensions === false ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                            <AlertTriangle aria-hidden className="h-3 w-3" />
                            No width/height
                          </span>
                        ) : (
                          <span className="text-[10px] text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {rows.length > 12 ? (
            <div className="mt-3 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll((value) => !value)}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                {showAll ? "Show top 12" : `Show all ${rows.length} images`}
                {showAll ? (
                  <ChevronUp aria-hidden className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown aria-hidden className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          ) : null}
        </>
      )}
    </SectionCard>
  );
}

/* ====================================================================== */
/* 8. Shareable Rostify Verified Score Badge                              */
/* ====================================================================== */

export function ShareBadgeSection({
  report,
  auditId,
  page,
}: {
  report: FinalReport;
  auditId: string;
  page: PageSnapshot | null;
}) {
  const [origin, setOrigin] = React.useState("");

  React.useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const base = origin || (process.env.NEXT_PUBLIC_WEB_BASE_URL ?? "").replace(/\/$/, "");
  const score = Math.round(report.overall_score);
  const grade = report.grade;
  const host = safeHostName(page?.url ?? report.meta.url);
  const reportUrl = `${base}/audit/${encodeURIComponent(auditId)}`;
  const badgeImageUrl = `${base}/badge?score=${score}&grade=${encodeURIComponent(grade)}&host=${encodeURIComponent(host)}`;

  const htmlEmbed = `<a href="${reportUrl}" target="_blank" rel="noopener">
  <img src="${badgeImageUrl}" alt="Rostify Verified Score ${score}/100 — Grade ${grade}" width="440" height="104" />
</a>`;

  const markdownEmbed = `[![Rostify Verified Score ${score}/100 — Grade ${grade}](${badgeImageUrl})](${reportUrl})`;

  const plainLink = `${reportUrl}`;

  return (
    <SectionCard
      id="share-badge"
      eyebrow="Share the result"
      title="Rostify Verified Score Badge"
      description="Embed a live badge that links back to this report. The score and grade are frozen into the badge URL so it stays truthful to this snapshot."
      actions={
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
          <ShieldCheck aria-hidden className="h-3.5 w-3.5 text-primary" />
          Verified snapshot
        </span>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-gradient-to-br from-secondary/50 to-background p-5">
          <img
            src={badgeImageUrl}
            alt={`Rostify Verified Score ${score} out of 100, grade ${grade}`}
            width={440}
            height={104}
            className="h-auto w-full max-w-[440px]"
          />
          <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
            {host} · {score}/100 · Grade {grade}
            <br />
            Verified {formatDate(report.meta.audited_at)}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <a
              href={reportUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              Open shareable report
              <ExternalLink aria-hidden className="h-3.5 w-3.5" />
            </a>
            <CopyButton text={plainLink} label="Copy report link" />
          </div>
        </div>

        <div className="space-y-3">
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="flex items-center justify-between gap-2 border-b border-border bg-secondary/30 px-3.5 py-2.5">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                <Code2 aria-hidden className="h-3.5 w-3.5" />
                HTML embed
              </p>
              <CopyButton text={htmlEmbed} label="Copy HTML" />
            </div>
            <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-all p-3.5 font-mono text-[11px] leading-relaxed">
              {htmlEmbed}
            </pre>
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="flex items-center justify-between gap-2 border-b border-border bg-secondary/30 px-3.5 py-2.5">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                <FileText aria-hidden className="h-3.5 w-3.5" />
                Markdown embed
              </p>
              <CopyButton text={markdownEmbed} label="Copy Markdown" />
            </div>
            <pre className="max-h-32 overflow-auto whitespace-pre-wrap break-all p-3.5 font-mono text-[11px] leading-relaxed">
              {markdownEmbed}
            </pre>
          </div>
        </div>
      </div>
    </SectionCard>
  );
}
