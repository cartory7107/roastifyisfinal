import {
  ArrowRight,
  ArrowUpRight,
  Gauge,
  LineChart,
  Lock,
  Sparkles,
  Timer,
  TrendingUp,
  Wrench,
} from "lucide-react";

import { WebGLShader } from "@/components/ui/web-gl-shader";

import { AnimatedGetFound } from "./AnimatedGetFound";
import { Container } from "./primitives";

function GoogleBadge() {
  return (
    <span
      aria-hidden
      className="mx-1.5 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white align-middle shadow-md sm:mx-2 sm:h-14 sm:w-14 sm:rounded-2xl"
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6 sm:h-8 sm:w-8">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1Z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A10.97 10.97 0 0 0 1 12c0 1.77.42 3.45 1.18 4.93l3.66-2.84Z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
        />
      </svg>
    </span>
  );
}

function ChatGptBadge() {
  return (
    <span
      aria-hidden
      className="mx-1.5 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#161616] text-white align-middle shadow-md sm:mx-2 sm:h-14 sm:w-14 sm:rounded-2xl"
    >
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6 sm:h-8 sm:w-8">
        <path d="M22.28 9.82a5.98 5.98 0 0 0-.52-4.91 6.05 6.05 0 0 0-6.51-2.9A6.07 6.07 0 0 0 4.98 4.18a5.98 5.98 0 0 0-4 2.9 6.05 6.05 0 0 0 .74 7.1 5.98 5.98 0 0 0 .51 4.91 6.05 6.05 0 0 0 6.52 2.9 5.98 5.98 0 0 0 4.5 2.01 6.06 6.06 0 0 0 5.77-4.21 5.99 5.99 0 0 0 4-2.9 6.06 6.06 0 0 0-.74-7.07Zm-9.02 12.61a4.48 4.48 0 0 1-2.88-1.04l.14-.08 4.78-2.76a.79.79 0 0 0 .39-.68v-6.74l2.02 1.17a.07.07 0 0 1 .04.06v5.58a4.5 4.5 0 0 1-4.49 4.49Zm-9.66-4.13a4.47 4.47 0 0 1-.54-3.01l.14.08 4.78 2.76a.77.77 0 0 0 .78 0l5.84-3.37v2.33a.08.08 0 0 1-.03.06L9.74 19.95a4.5 4.5 0 0 1-6.14-1.65ZM2.34 7.9a4.49 4.49 0 0 1 2.37-1.97V11.6a.77.77 0 0 0 .39.68l5.81 3.35-2.02 1.17a.08.08 0 0 1-.07 0l-4.83-2.79A4.5 4.5 0 0 1 2.34 7.87Zm16.6 3.86L13.1 8.36l2.02-1.16a.08.08 0 0 1 .07 0l4.83 2.79a4.49 4.49 0 0 1-.68 8.1v-5.67a.79.79 0 0 0-.4-.66Zm2.01-3.02-.14-.08-4.78-2.78a.78.78 0 0 0-.78 0L9.41 9.23V6.9a.07.07 0 0 1 .03-.06l4.83-2.79a4.5 4.5 0 0 1 6.68 4.66ZM8.31 12.86l-2.02-1.16a.08.08 0 0 1-.04-.06V6.06a4.5 4.5 0 0 1 7.38-3.45l-.14.08-4.78 2.76a.79.79 0 0 0-.4.68Zm1.1-2.37 2.6-1.5 2.6 1.5v3l-2.6 1.5-2.6-1.5Z" />
      </svg>
    </span>
  );
}

function ClaudeBadge() {
  return (
    <span
      aria-hidden
      className="mx-1.5 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#d96432] text-white align-middle shadow-md sm:mx-2 sm:h-14 sm:w-14 sm:rounded-2xl"
    >
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6 sm:h-8 sm:w-8">
        <path d="M12 2.2c.45 0 .82.37.82.82v5.1l2.55-4.41a.82.82 0 1 1 1.42.82l-2.55 4.41 4.41-2.55a.82.82 0 0 1 .82 1.42l-4.41 2.55h5.1a.82.82 0 1 1 0 1.64h-5.1l4.41 2.55a.82.82 0 1 1-.82 1.42l-4.41-2.55 2.55 4.41a.82.82 0 1 1-1.42.82l-2.55-4.41v5.1a.82.82 0 1 1-1.64 0v-5.1l-2.55 4.41a.82.82 0 1 1-1.42-.82l2.55-4.41-4.41 2.55a.82.82 0 1 1-.82-1.42l4.41-2.55h-5.1a.82.82 0 1 1 0-1.64h5.1L4.53 8.07a.82.82 0 1 1 .82-1.42l4.41 2.55-2.55-4.41a.82.82 0 1 1 1.42-.82l2.55 4.41V3.02c0-.45.37-.82.82-.82Z" />
      </svg>
    </span>
  );
}

function CodexBadge() {
  return (
    <span
      aria-hidden
      className="mx-1.5 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#3b56f5] text-white align-middle shadow-md sm:mx-2 sm:h-14 sm:w-14 sm:rounded-2xl"
    >
      <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6 sm:h-8 sm:w-8">
        <path
          fill="currentColor"
          d="M7.2 18.5h10.1a4.2 4.2 0 0 0 .68-8.34A5.5 5.5 0 0 0 7.45 8.58 4.6 4.6 0 0 0 7.2 18.5Z"
        />
        <path
          stroke="#3b56f5"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="m8.8 11.4 2 1.8-2 1.8m4 0h2.8"
        />
      </svg>
    </span>
  );
}

function PerplexityBadge() {
  return (
    <span
      aria-hidden
      className="mx-1.5 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#1f7b7a] text-white align-middle shadow-md sm:mx-2 sm:h-14 sm:w-14 sm:rounded-2xl"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-6 w-6 sm:h-8 sm:w-8"
      >
        <path d="M12 3v18" />
        <path d="M12 7.5 6.5 3.5v6.5l5.5 3.5" />
        <path d="M12 7.5 17.5 3.5v6.5L12 13.5" />
        <path d="M5 10h14v7.5l-7-4-7 4V10Z" />
      </svg>
    </span>
  );
}

const METRICS = [
  {
    label: "Technical Foundation",
    score: "98/100",
    detail:
      "0 indexation blockers • Canonical tags verified • XML sitemap pristine",
    bar: "w-[98%] bg-emerald-400",
    chip: "text-emerald-400 bg-emerald-500/10",
  },
  {
    label: "On-Page Architecture",
    score: "91/100",
    detail: "H1–H3 structural coherence • OpenGraph & Twitter cards compliant",
    bar: "w-[91%] bg-ember",
    chip: "text-ember bg-ember/20",
  },
  {
    label: "Semantic Intent & AI Readability",
    score: "96/100",
    detail: "Deep topical coverage • Zero keyword cannibalization detected",
    bar: "w-[96%] bg-emerald-400",
    chip: "text-emerald-400 bg-emerald-500/10",
  },
  {
    label: "Backlink Authority & Domain Trust",
    score: "87/100",
    detail: "342 high-authority referring domains • Toxic anchor ratios < 0.4%",
    bar: "w-[87%] bg-mist/70",
    chip: "text-bone bg-ink-highest",
  },
];

const HIGHLIGHTS = [
  {
    icon: Timer,
    tone: "text-ember",
    title: "Instant SEO analysis",
    body: "Deep crawling and indexing audit delivered within 60 seconds with AI precision.",
  },
  {
    icon: LineChart,
    tone: "text-ember-soft",
    title: "Actionable insights",
    body: "Prioritized, high-leverage issues ranked systematically by revenue and rank impact.",
  },
  {
    icon: Wrench,
    tone: "text-mist",
    title: "Easy optimization",
    body: "Automated meta descriptions, structured schema snippets, and dev-ready fixes.",
  },
  {
    icon: TrendingUp,
    tone: "text-emerald-400",
    title: "Grow organically",
    body: "Build sustainable, compounding first-page keyword velocity backed by verified search data.",
  },
];

function DashboardMock() {
  return (
    <div className="relative mt-14 w-full max-w-5xl">
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-4 rounded-full bg-ember/10 blur-3xl"
      />

      {/* Floating traffic card */}
      <div className="absolute -left-8 -top-6 z-20 hidden w-64 -rotate-2 flex-col rounded-xl bg-ink-high/90 p-4 text-left shadow-xl backdrop-blur-xl transition-transform duration-300 hover:rotate-0 lg:flex">
        <div className="mb-1 flex items-center justify-between">
          <span className="text-[11px] uppercase tracking-[0.12em] text-clay">
            Search velocity
          </span>
          <span className="rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-400">
            +142.8%
          </span>
        </div>
        <div className="mb-1 font-display text-[22px] leading-tight text-bone">
          48,910{" "}
          <span className="font-sans text-[13px] font-normal text-clay">
            clicks/mo
          </span>
        </div>
        <svg
          viewBox="0 0 200 40"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden
          className="h-10 w-full text-emerald-400"
        >
          <path
            d="M0,35 Q30,30 60,25 T120,15 T160,8 L200,4"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M0,35 Q30,30 60,25 T120,15 T160,8 L200,4 L200,40 L0,40 Z"
            fill="currentColor"
            fillOpacity="0.12"
          />
        </svg>
        <div className="mt-1 flex items-center gap-1 text-[11px] text-clay">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          30-day algorithmic momentum
        </div>
      </div>

      {/* Floating crawl depth card */}
      <div className="absolute -right-6 top-1/3 z-20 hidden w-60 rotate-2 flex-col rounded-xl bg-ink-high/90 p-4 text-left shadow-xl backdrop-blur-xl transition-transform duration-300 hover:rotate-0 lg:flex">
        <div className="mb-1 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-ember/20 text-ember">
            <Gauge aria-hidden className="h-4 w-4" />
          </div>
          <div>
            <div className="text-[11px] text-clay">Live crawl depth</div>
            <div className="text-sm font-semibold text-bone">12,480+ pages</div>
          </div>
        </div>
        <div className="my-2 h-1.5 w-full overflow-hidden rounded-full bg-ink-lowest">
          <div className="h-full w-[94%] rounded-full bg-ember" />
        </div>
        <div className="flex justify-between text-[11px] text-clay">
          <span>Latency: 4.2s</span>
          <span className="text-ember">100% inspected</span>
        </div>
      </div>

      {/* Main glass screen */}
      <div className="relative z-10 w-full rounded-2xl bg-ink-low/95 p-4 text-left shadow-2xl backdrop-blur-2xl sm:p-6">
        <div className="-mx-4 -mt-4 mb-4 flex items-center justify-between rounded-t-2xl bg-ink-card/40 px-4 pb-4 pt-2 sm:-mx-6 sm:-mt-6 sm:px-6">
          <div className="flex items-center gap-1.5" aria-hidden>
            <span className="h-3 w-3 rounded-full bg-red-900" />
            <span className="h-3 w-3 rounded-full bg-amber-500/80" />
            <span className="h-3 w-3 rounded-full bg-emerald-500/80" />
          </div>
          <div className="hidden items-center gap-1.5 rounded-full bg-ink-lowest px-4 py-1 text-[13px] text-clay sm:inline-flex">
            <Lock aria-hidden className="h-3.5 w-3.5 text-emerald-400" />
            https://rostify.dev/audit/report-09x8
          </div>
          <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
            Audit complete
          </span>
        </div>

        <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-12">
          <div className="flex flex-col items-center justify-center rounded-xl bg-ink-card p-4 text-center md:col-span-4">
            <span className="mb-1 text-[11px] uppercase tracking-[0.12em] text-clay">
              Global search health
            </span>
            <div className="relative my-2 flex h-36 w-36 items-center justify-center">
              <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="transparent"
                  stroke="#2a2a2a"
                  strokeWidth="9"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="transparent"
                  stroke="#f97316"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray="314.159"
                  strokeDashoffset="18.8"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-[40px] font-bold leading-none text-bone">
                  94
                </span>
                <span className="text-[11px] font-bold uppercase tracking-widest text-ember">
                  Grade A+
                </span>
              </div>
            </div>
            <p className="mt-1 max-w-xs text-[13px] leading-relaxed text-clay">
              Top 3% percentile for search architecture across SaaS benchmarks.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:col-span-8">
            {METRICS.map((metric) => (
              <div
                key={metric.label}
                className="rounded-xl bg-ink-card p-4 transition-colors hover:bg-ink-high"
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-bone">
                    {metric.label}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold ${metric.chip}`}
                  >
                    {metric.score}
                  </span>
                </div>
                <div className="text-[13px] leading-relaxed text-clay">
                  {metric.detail}
                </div>
                <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-ink-lowest">
                  <div className={`h-full ${metric.bar}`} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-col items-start justify-between gap-2 rounded-xl bg-gradient-to-r from-ink-card via-ink-high to-ink-card p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ember/20 text-ember">
              <Sparkles aria-hidden className="h-4 w-4" />
            </span>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-ember">
                AI high impact discovery
              </span>
              <p className="text-[13px] leading-relaxed text-bone">
                Add Schema{" "}
                <code className="rounded bg-ink-lowest px-1.5 py-0.5 font-mono text-[12px] text-ember">
                  SoftwareApplication
                </code>{" "}
                markup to pricing cards for estimated{" "}
                <span className="font-semibold text-emerald-400">
                  +18.4% SERP CTR
                </span>{" "}
                boost.
              </p>
            </div>
          </div>
          <span className="flex shrink-0 items-center gap-1 rounded-lg bg-ink-lowest px-4 py-1.5 text-[11px] text-bone">
            Apply fix
            <ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <div id="top" className="relative isolate">
      <section className="relative overflow-hidden bg-[#0a0a0a]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[100svh] min-h-[620px] max-h-[960px]"
        >
          <WebGLShader className="block h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a]/35 via-transparent to-[#0a0a0a]" />
        </div>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-40 bg-gradient-to-b from-transparent to-ink"
        />

        <Container className="relative z-10 flex flex-col items-center pb-20 pt-24 text-center sm:pb-28 sm:pt-32">
          <h1 className="mb-6 max-w-5xl font-sans text-[32px] font-medium leading-[1.22] tracking-[-0.03em] text-white sm:text-[54px] sm:leading-[1.18] lg:text-[60px]">
            <span className="block sm:whitespace-nowrap">
              <AnimatedGetFound /> <GoogleBadge /> Google,
            </span>
            <span className="mt-1 block sm:mt-2 sm:whitespace-nowrap">
              <ChatGptBadge /> ChatGPT, <ClaudeBadge /> Claude, <CodexBadge />{" "}
              Codex
            </span>
            <span className="mt-1 block sm:mt-2 sm:whitespace-nowrap">
              and <PerplexityBadge /> every AI answer
            </span>
          </h1>

          <div className="relative mb-9 max-w-2xl overflow-hidden rounded-2xl border border-white/25 bg-[#131313]/55 px-5 py-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.28),0_12px_36px_rgba(0,0,0,0.55)] backdrop-blur-xl backdrop-saturate-150 sm:px-7 sm:py-5">
            <div
              aria-hidden
              className="hero-glass-sheen pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/15 to-transparent"
            />
            <p className="relative z-10 text-[16px] leading-relaxed text-[#f4f4f5] sm:text-[18px]">
              Rostify checks what Google and AI assistants say about your brand
              every day, and shows you which pages to fix so they mention you
              more.
            </p>
          </div>

          <div className="flex w-full max-w-md flex-col items-center justify-center gap-3.5 sm:flex-row">
            <a
              href="#audit-preview"
              className="inline-flex w-full items-center justify-center rounded-full border border-[#6c92ff]/40 bg-gradient-to-b from-[#4f78ff] via-[#3459e6] to-[#1e3aa8] px-8 py-3.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(59,102,245,0.35)] transition-all duration-200 hover:scale-[1.02] hover:shadow-[0_0_34px_rgba(59,102,245,0.55)] active:scale-[0.98] sm:w-auto"
            >
              Start for free
            </a>
            <a
              href="#audit-preview"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-[#121214] px-7 py-3.5 text-sm font-medium text-white transition-colors hover:bg-white/[0.06] sm:w-auto"
            >
              See it on your site
              <ArrowRight aria-hidden className="h-4 w-4" />
            </a>
          </div>

          <DashboardMock />
        </Container>
      </section>

      {/* Highlight strip, overlapping the hero */}
      <section className="relative z-20 -mt-8 w-full sm:-mt-12">
        <Container>
          <div className="grid grid-cols-1 gap-4 rounded-2xl bg-ink-card/95 p-6 shadow-xl backdrop-blur-xl sm:grid-cols-2 lg:grid-cols-4">
            {HIGHLIGHTS.map(({ icon: Icon, tone, title, body }) => (
              <div key={title} className="flex items-start gap-2">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-high text-ember">
                  <Icon aria-hidden className={`h-[22px] w-[22px] ${tone}`} />
                </div>
                <div>
                  <div className="mb-0.5 text-sm font-semibold text-bone">
                    {title}
                  </div>
                  <div className="text-[13px] leading-relaxed text-clay">
                    {body}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>
    </div>
  );
}
