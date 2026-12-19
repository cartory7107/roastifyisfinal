import type {
  CategoryKey,
  FinalReport,
  Grade,
  PageSnapshot,
} from "@rostify/shared";

import { CATEGORY_ORDER, CATEGORY_WEIGHT } from "./report";
import type { MatchedSolution } from "./seo-solutions";

/* ---------- Human-readable formatting ---------- */

export function formatBytes(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value) || value < 0) {
    return "—";
  }
  if (value < 1024) return `${Math.round(value)} B`;
  if (value < 1024 * 1024) {
    const kb = value / 1024;
    return `${kb >= 100 ? Math.round(kb) : kb.toFixed(1)} KB`;
  }
  return `${(value / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatMs(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  if (value < 1000) return `${Math.round(value)} ms`;
  return `${(value / 1000).toFixed(2)} s`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function safeOrigin(url: string | null | undefined): string {
  if (!url) return "";
  try {
    return new URL(url).origin;
  } catch {
    return "";
  }
}

export function safeHostName(url: string | null | undefined): string {
  if (!url) return "—";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function fileNameFromUrl(src: string): string {
  try {
    const parsed = new URL(src);
    const last = parsed.pathname.split("/").filter(Boolean).pop();
    return last ? decodeURIComponent(last) : parsed.hostname;
  } catch {
    const last = src.split("/").filter(Boolean).pop();
    return last ?? src;
  }
}

/* ---------- Score simulation ---------- */

/** Mirrors the backend's grade thresholds (spec §9.8). */
export function gradeFromScore(score: number): Grade {
  if (score >= 90) return "A+";
  if (score >= 80) return "A";
  if (score >= 70) return "B";
  if (score >= 60) return "C";
  if (score >= 40) return "D";
  return "F";
}

function measuredWeight(report: FinalReport, key: CategoryKey): number {
  const analysis = report.category_scores[key];
  return analysis.measurement === "unavailable" ? 0 : CATEGORY_WEIGHT[key];
}

function totalMeasuredWeight(report: FinalReport): number {
  return CATEGORY_ORDER.reduce(
    (sum, key) => sum + measuredWeight(report, key),
    0,
  );
}

/**
 * How much one solution moves the weighted overall score, using the same
 * renormalisation as the backend: unmeasured categories are excluded from the
 * overall mean, so a fix in one of them does not change the projected score.
 */
export function solutionOverallGain(
  report: FinalReport,
  solution: MatchedSolution,
): number {
  if (solution.category === "uiux") return 0;
  const total = totalMeasuredWeight(report);
  if (total <= 0) return 0;
  return (
    (solution.impactPoints * measuredWeight(report, solution.category as CategoryKey)) /
    total
  );
}

export function formatGain(gain: number): string {
  if (gain <= 0) return "Not weighted";
  if (Math.abs(gain - Math.round(gain)) < 0.05) {
    return `+${Math.round(gain)} pts`;
  }
  return `+${gain.toFixed(1)} pts`;
}

export type ProjectedScore = {
  score: number;
  grade: Grade;
  delta: number;
  gained: number;
};

/**
 * Weighted projection: each selected fix adds its category points (capped at
 * 100 per category), and the overall score is recomputed with the same weights
 * the audit uses. UI/UX fixes stay advisory and do not change the score.
 */
export function projectScore(
  report: FinalReport,
  solutions: MatchedSolution[],
  selectedIds: ReadonlySet<string>,
): ProjectedScore {
  const categoryScores = new Map<CategoryKey, number>();
  const measured = new Set<CategoryKey>();
  for (const key of CATEGORY_ORDER) {
    const analysis = report.category_scores[key];
    categoryScores.set(key, analysis.score);
    // Mirror the backend: an "unavailable" category is a placeholder and its
    // weight is redistributed across the categories that really measured.
    if (analysis.measurement !== "unavailable") measured.add(key);
  }

  for (const solution of solutions) {
    if (!selectedIds.has(solution.id)) continue;
    if (solution.category === "uiux") continue;
    const key = solution.category as CategoryKey;
    const current = categoryScores.get(key) ?? 0;
    categoryScores.set(key, Math.min(100, current + solution.impactPoints));
  }

  let weighted = 0;
  let totalWeight = 0;
  for (const key of CATEGORY_ORDER) {
    if (!measured.has(key)) continue;
    const weight = CATEGORY_WEIGHT[key];
    weighted += (categoryScores.get(key) ?? 0) * weight;
    totalWeight += weight;
  }
  const score = Math.min(
    100,
    Math.max(0, Math.round(totalWeight > 0 ? weighted / totalWeight : 0)),
  );

  let gained = 0;
  for (const solution of solutions) {
    if (selectedIds.has(solution.id)) {
      gained += solutionOverallGain(report, solution);
    }
  }

  return {
    score,
    grade: gradeFromScore(score),
    delta: score - Math.round(report.overall_score),
    gained,
  };
}

/* ---------- Verification deep links ---------- */

export function verificationLinks(url: string, existing: { label: string; href: string }[]) {
  const encoded = encodeURIComponent(url);
  const canonical = [
    {
      label: "Rich Results Test",
      href: `https://search.google.com/test/rich-results?url=${encoded}`,
    },
    {
      label: "PageSpeed Insights",
      href: `https://pagespeed.web.dev/analysis?url=${encoded}`,
    },
    {
      label: "Schema Validator",
      href: `https://validator.schema.org/#url=${encoded}`,
    },
  ];
  const seen = new Set<string>();
  const merged: { label: string; href: string }[] = [];
  for (const link of [...existing, ...canonical]) {
    if (seen.has(link.href)) continue;
    seen.add(link.href);
    merged.push(link);
  }
  return merged;
}

/* ---------- Shared page readers ---------- */

export function resolvedOgImage(page: PageSnapshot | null): string | null {
  const raw =
    page?.ogTags?.["og:image"] ??
    page?.ogTags?.["og:image:url"] ??
    page?.ogTags?.["twitter:image"] ??
    "";
  if (raw.trim() === "") return null;
  try {
    return new URL(raw, page?.url ?? undefined).toString();
  } catch {
    return raw;
  }
}

export function snippetForPage(page: PageSnapshot | null, url: string): string {
  const title = page?.title?.trim() || safeHostName(url);
  const description =
    page?.metaDescription?.trim() ||
    `${safeHostName(url)} helps visitors get results faster.`;
  const canonical = page?.canonical?.trim() || url;
  const ogImage = resolvedOgImage(page);
  return [
    `<!-- Generated by Rostify from the live crawl of ${url} -->`,
    `<title>${title.slice(0, 60)}</title>`,
    `<meta name="description" content="${description.slice(0, 155)}" />`,
    `<link rel="canonical" href="${canonical}" />`,
    `<meta property="og:title" content="${(page?.ogTags?.["og:title"] || title).slice(0, 70)}" />`,
    `<meta property="og:description" content="${(page?.ogTags?.["og:description"] || description).slice(0, 160)}" />`,
    ogImage
      ? `<meta property="og:image" content="${ogImage}" />`
      : `<!-- Add an og:image (1200×630) so shared links show a visual card -->`,
    `<meta property="og:url" content="${url}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].join("\n");
}

export function isExpiredOrSoon(
  sslExpiresAt: string | null | undefined,
  referenceIso: string,
  days = 21,
): boolean {
  if (!sslExpiresAt) return false;
  const expiry = Date.parse(sslExpiresAt);
  const reference = Date.parse(referenceIso);
  if (Number.isNaN(expiry) || Number.isNaN(reference)) return false;
  return expiry - reference < days * 86_400_000;
}
