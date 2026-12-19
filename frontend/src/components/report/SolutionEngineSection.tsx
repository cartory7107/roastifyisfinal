"use client";

import type {
  CategoryAnalysis,
  CategoryKey,
  FinalReport,
  PageSnapshot,
} from "@rostify/shared";
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  ExternalLink,
  Gauge,
  Lightbulb,
  ListChecks,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Timer,
  Wrench,
  Zap,
} from "lucide-react";
import * as React from "react";

import {
  formatGain,
  projectScore,
  solutionOverallGain,
  verificationLinks,
} from "@/lib/evidence";
import {
  CATEGORY_META,
  CATEGORY_ORDER,
  SEVERITY_META,
  scoreBand,
} from "@/lib/report";
import {
  buildFixPack,
  matchSolutionsForReport,
  SOLUTION_CATALOG_COUNT,
  type MatchedSolution,
} from "@/lib/seo-solutions";
import { cn } from "@/lib/utils";

import { CopyButton } from "../ui/copy-button";
import { SectionCard } from "./SectionCard";

function safeAuditUrl(url: string): string {
  try {
    return new URL(url).toString();
  } catch {
    return "https://example.com/";
  }
}

/* ---------- One-Click Copy-Paste Fix Pack ---------- */

export function FixPackSection({
  page,
  url,
}: {
  page: PageSnapshot | null;
  url: string;
}) {
  const safeUrl = safeAuditUrl(url);

  const fixPack = React.useMemo(
    () => buildFixPack(page, safeUrl),
    [page, safeUrl],
  );

  const blocks = [
    {
      key: "head",
      label: "<head> tags",
      hint: "Real title, description, canonical, Open Graph & Twitter card",
      code: fixPack.headTags,
    },
    {
      key: "jsonld",
      label: "JSON-LD structured data",
      hint: "Organization schema with your live URL and description",
      code: fixPack.jsonLd,
    },
    {
      key: "robots",
      label: "robots.txt",
      hint: "Allows public pages and the major AI search crawlers",
      code: fixPack.robotsTxt,
    },
    {
      key: "llms",
      label: "llms.txt",
      hint: "Machine-readable summary for AI answer engines",
      code: fixPack.llmsTxt,
    },
  ];

  const allCode = blocks
    .map((block) => `<!-- ${block.label} -->\n${block.code}`)
    .join("\n\n");

  const titleValue = (page?.title ?? "").trim();

  return (
    <SectionCard
      id="fix-pack"
      eyebrow="Zero-AI auto-fix"
      title="One-Click Copy-Paste Fix Pack"
      description="Every block below is generated deterministically from the real page that was crawled — your title, meta description, URL and hosting origin — so you can paste it straight into your template or SEO plugin."
      actions={<CopyButton text={allCode} label="Copy entire pack" />}
    >
      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-3.5 py-3 text-xs text-muted-foreground">
        <Sparkles aria-hidden className="h-4 w-4 shrink-0 text-primary" />
        <span>
          Source snapshot:{" "}
          <strong className="font-medium text-foreground">
            {titleValue === "" ? "no <title> on the page" : `“${titleValue.slice(0, 70)}${titleValue.length > 70 ? "…" : ""}”`}
          </strong>{" "}
          at <span className="break-all font-mono">{safeUrl}</span>
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {blocks.map((block) => (
          <div
            key={block.key}
            className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card"
          >
            <div className="flex items-start justify-between gap-3 border-b border-border px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  {block.label}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">{block.hint}</p>
              </div>
              <CopyButton text={block.code} label="Copy" iconOnly />
            </div>
            <pre className="max-h-64 flex-1 overflow-auto whitespace-pre-wrap break-words bg-secondary/30 p-3.5 font-mono text-[11px] leading-relaxed text-foreground">
              {block.code}
            </pre>
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

/* ---------- Score simulator ring ---------- */

function ProjectedRing({ score }: { score: number }) {
  const clamped = Math.min(100, Math.max(0, Math.round(score)));
  const band = scoreBand(clamped);
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const dash = (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex h-24 w-24 shrink-0 items-center justify-center">
      <svg viewBox="0 0 80 80" className="h-24 w-24 -rotate-90">
        <circle cx="40" cy="40" r={radius} fill="none" stroke="hsl(var(--border))" strokeWidth="7" />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke={band.stroke}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference - dash}`}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-semibold leading-none tabular-nums">
          {clamped}
        </span>
        <span className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          projected
        </span>
      </div>
    </div>
  );
}

/* ---------- Solution card ---------- */

function SolutionCard({
  report,
  solution,
  checked,
  onToggle,
  url,
}: {
  report: FinalReport;
  solution: MatchedSolution;
  checked: boolean;
  onToggle: () => void;
  url: string;
}) {
  const severity = SEVERITY_META[solution.severity];
  const gain = solutionOverallGain(report, solution);
  const links = React.useMemo(
    () => verificationLinks(url, solution.verifyLinks),
    [url, solution.verifyLinks],
  );
  const categoryLabel =
    solution.category === "uiux"
      ? "UI/UX review"
      : CATEGORY_META[solution.category as CategoryKey].label;

  return (
    <article
      className={cn(
        "print-break rounded-xl border bg-card p-4 shadow-sm transition-colors sm:p-5",
        checked
          ? "border-primary/50 ring-1 ring-primary/15"
          : "border-border",
      )}
    >
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          aria-label={`Include “${solution.title}” in the score simulation`}
          className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[hsl(var(--primary))]"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                severity.badge,
              )}
            >
              <span className={cn("h-1.5 w-1.5 rounded-full", severity.dot)} />
              {severity.label}
            </span>
            <span className="rounded border border-border bg-secondary/50 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              {solution.ruleCode}
            </span>
            <span className="text-[11px] text-muted-foreground">{categoryLabel}</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              <Timer aria-hidden className="h-3 w-3" />
              {solution.effort === "quick-win" ? "Quick win" : "Engineering"} · {solution.estimatedTime}
            </span>
            <span
              className={cn(
                "ml-auto inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                checked
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-border bg-background text-muted-foreground",
              )}
              title="Estimated overall-score points if you ship this fix"
            >
              {solution.category === "uiux" ? "UX only" : formatGain(gain)}
            </span>
          </div>

          <h3 className="mt-2 text-sm font-semibold leading-snug sm:text-[15px]">
            {solution.title}
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            {solution.whyItMatters}
          </p>
        </div>
      </div>

      {/* Your code vs. recommended code */}
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <div className="min-w-0">
          <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            <Code2 aria-hidden className="h-3.5 w-3.5" />
            Your code / live finding
          </p>
          <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-red-200/70 bg-red-50/40 p-3 font-mono text-[11px] leading-relaxed text-foreground">
            {solution.currentCode}
          </pre>
        </div>
        <div className="min-w-0">
          <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            <CheckCircle2 aria-hidden className="h-3.5 w-3.5 text-emerald-600" />
            Recommended code
          </p>
          <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/40 p-3">
            <p className="whitespace-pre-line break-words font-mono text-[11px] leading-relaxed text-foreground">
              {solution.recommendedCode}
            </p>
            {solution.copySnippet ? (
              <div className="mt-2.5 border-t border-emerald-200/70 pt-2.5">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-800">
                    Paste-ready snippet
                  </span>
                  <CopyButton text={solution.copySnippet} label="Copy" />
                </div>
                <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-md bg-background/80 p-2.5 font-mono text-[11px] leading-relaxed">
                  {solution.copySnippet}
                </pre>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-3.5 grid gap-3 lg:grid-cols-[1fr_minmax(0,260px)]">
        <div className="rounded-lg border border-border bg-background p-3">
          <p className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            <ListChecks aria-hidden className="h-3.5 w-3.5" />
            Step-by-step fix
          </p>
          <ol className="space-y-1.5">
            {solution.steps.map((step, index) => (
              <li key={`${solution.id}-step-${index}`} className="flex gap-2 text-xs leading-relaxed">
                <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="rounded-lg border border-amber-200/80 bg-amber-50/50 p-3">
          <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-800">
            <Lightbulb aria-hidden className="h-3.5 w-3.5" />
            Pro optimization
          </p>
          <p className="text-xs leading-relaxed text-amber-950/90">
            {solution.proOptimization}
          </p>
        </div>
      </div>

      <div className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-border pt-3">
        <span className="mr-1 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          <ShieldCheck aria-hidden className="h-3.5 w-3.5" />
          Verify live
        </span>
        {links.map((link) => (
          <a
            key={link.href}
            href={link.href}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-accent hover:text-accent-foreground"
          >
            {link.label}
            <ExternalLink aria-hidden className="h-3 w-3" />
          </a>
        ))}
      </div>
    </article>
  );
}

/* ---------- Zero-AI Solution Engine + Score Simulator ---------- */

export function SolutionEngineSection({
  report,
  page,
  uiux,
  auditId,
}: {
  report: FinalReport;
  page: PageSnapshot | null;
  uiux: CategoryAnalysis | null;
  auditId: string;
}) {
  const url = page?.url || report.meta.url;
  const safeUrl = safeAuditUrl(url);
  const solutions = React.useMemo(
    () => matchSolutionsForReport(report, page, uiux),
    [report, page, uiux],
  );

  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [loaded, setLoaded] = React.useState(false);
  const storageKey = `rostify-score-sim:${auditId}`;

  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw !== null) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setSelected(
            new Set(parsed.filter((item): item is string => typeof item === "string")),
          );
        }
      }
    } catch {
      // Storage can be unavailable (private mode / quota); simulation still works.
    }
    setLoaded(true);
  }, [storageKey]);

  React.useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(Array.from(selected)));
    } catch {
      // Ignore.
    }
  }, [selected, loaded, storageKey]);

  const projected = React.useMemo(
    () => projectScore(report, solutions, selected),
    [report, solutions, selected],
  );

  const quickWinIds = React.useMemo(
    () => solutions.filter((solution) => solution.effort === "quick-win").map((solution) => solution.id),
    [solutions],
  );

  function toggle(id: string) {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAllQuickWins() {
    setSelected(new Set(quickWinIds));
  }

  const baseScore = Math.round(report.overall_score);
  const baseGrade = report.grade;
  const changed = selected.size > 0;
  const projectedBand = scoreBand(projected.score);

  return (
    <SectionCard
      id="solution-engine"
      eyebrow="Zero-AI solution engine"
      title="Automated SEO Solution Blocks"
      description={`${SOLUTION_CATALOG_COUNT.toLocaleString()} deterministic playbook rules matched against the real findings below — no external AI calls. Tick fixes to preview the score, compare your code side-by-side, and open pre-filled verification tools.`}
      actions={
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
          <Zap aria-hidden className="h-3.5 w-3.5" />
          Deterministic
        </span>
      }
    >
      {/* Score simulator */}
      <div className="mb-6 rounded-2xl border border-border bg-gradient-to-br from-background to-secondary/40 p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <ProjectedRing score={projected.score} />
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">
                <Gauge aria-hidden className="h-3.5 w-3.5" />
                Interactive Score Simulator
              </p>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="text-lg font-semibold tabular-nums text-muted-foreground">
                  {baseScore} ({baseGrade})
                </span>
                <ArrowRight aria-hidden className="h-4 w-4 self-center text-muted-foreground" />
                <span className="text-2xl font-semibold tabular-nums">
                  {projected.score} ({projected.grade})
                </span>
                {changed ? (
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                      projectedBand.bg,
                      projectedBand.border,
                      projectedBand.text,
                    )}
                  >
                    {projected.delta >= 0 ? "+" : ""}
                    {projected.delta} pts
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {selected.size === 0
                  ? "Tick any solution checkbox below to see its impact on the weighted overall score in real time."
                  : `${selected.size} fix${selected.size === 1 ? "" : "es"} selected · weighted across the six scored categories (UI/UX is advisory).`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={selectAllQuickWins}
              disabled={quickWinIds.length === 0}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Wrench aria-hidden className="h-3.5 w-3.5" />
              Select all quick wins ({quickWinIds.length})
            </button>
            <button
              type="button"
              onClick={() => setSelected(new Set())}
              disabled={selected.size === 0}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-background px-3 text-xs font-medium transition-colors hover:bg-accent hover:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RotateCcw aria-hidden className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-2 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-6">
          {CATEGORY_ORDER.map((key) => {
            const analysis = report.category_scores[key];
            const base = Math.round(analysis.score);
            const notCounted = analysis.measurement === "unavailable";
            const added = notCounted
              ? 0
              : solutions
                  .filter(
                    (solution) =>
                      selected.has(solution.id) &&
                      solution.category === key,
                  )
                  .reduce((sum, solution) => sum + solution.impactPoints, 0);
            const next = Math.min(100, base + added);
            return (
              <div
                key={key}
                className="rounded-lg border border-border bg-background px-2.5 py-2"
              >
                <p className="truncate text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                  {CATEGORY_META[key].label}
                </p>
                <p className="mt-0.5 text-sm font-semibold tabular-nums">
                  {base}
                  {added > 0 ? (
                    <>
                      <ArrowRight aria-hidden className="mx-1 inline h-3 w-3 text-emerald-600" />
                      <span className="text-emerald-700">{next}</span>
                    </>
                  ) : null}
                  {notCounted ? (
                    <span className="ml-1 align-middle text-[10px] font-normal text-muted-foreground">
                      not counted
                    </span>
                  ) : null}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {solutions.length === 0 ? (
        <p className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm leading-relaxed text-emerald-800">
          <CheckCircle2 aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          No findings were matched to playbook fixes on this page. The catalog
          still anchors the report — re-run the audit whenever the page changes.
        </p>
      ) : (
        <div className="space-y-4">
          {solutions.map((solution) => (
            <SolutionCard
              key={solution.id}
              report={report}
              solution={solution}
              checked={selected.has(solution.id)}
              onToggle={() => toggle(solution.id)}
              url={safeUrl}
            />
          ))}
        </div>
      )}
    </SectionCard>
  );
}
