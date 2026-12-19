/* eslint-disable @next/next/no-img-element */
"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Globe,
  Info,
  Loader2,
  Monitor,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Smartphone,
  X,
  XCircle,
} from "lucide-react";
import * as React from "react";

import { API_BASE_URL } from "@/lib/api";
import { cn } from "@/lib/utils";

type Device = "desktop" | "mobile";
type CheckStatus = "pass" | "warn" | "fail" | "info";
type SessionStatus = "idle" | "connecting" | "streaming" | "done" | "error";

type InspectorCheck = {
  label: string;
  status: CheckStatus;
  detail: string;
};

type InspectorMeta = {
  url: string;
  statusCode: number;
  device: Device;
  durationMs: number;
};

type InspectorDone = {
  url: string;
  title: string;
  statusCode: number;
  ttfbMs: number | null;
  durationMs: number;
  frames: number;
  scrollHeight: number;
  headings: number;
  links: number;
  images: number;
};

const STATUS_META: Record<
  CheckStatus,
  { icon: typeof CheckCircle2; tone: string; chip: string }
> = {
  pass: {
    icon: CheckCircle2,
    tone: "text-emerald-600",
    chip: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  warn: {
    icon: AlertTriangle,
    tone: "text-amber-600",
    chip: "border-amber-200 bg-amber-50 text-amber-700",
  },
  fail: {
    icon: XCircle,
    tone: "text-red-600",
    chip: "border-red-200 bg-red-50 text-red-700",
  },
  info: {
    icon: Info,
    tone: "text-muted-foreground",
    chip: "border-border bg-secondary text-muted-foreground",
  },
};

function hostOfUrl(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/**
 * Live Browser Inspector.
 *
 * A third-party page cannot be scrolled or scripted from our tab (Same-Origin
 * Policy) and most sites refuse to be framed, so the Rostify API opens the URL
 * in its own headless Chromium, scrolls the real page over ~12 seconds and
 * streams JPEG frames + live checks over SSE into this window. Works inline on
 * mobile and desktop with no popups or browser extensions.
 */
export function LiveInspector({
  url,
  autoStart = false,
}: {
  url: string;
  autoStart?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [device, setDevice] = React.useState<Device>("desktop");
  const [status, setStatus] = React.useState<SessionStatus>("idle");
  const [frame, setFrame] = React.useState<string | null>(null);
  const [progress, setProgress] = React.useState(0);
  const [elapsedMs, setElapsedMs] = React.useState(0);
  const [meta, setMeta] = React.useState<InspectorMeta | null>(null);
  const [checks, setChecks] = React.useState<InspectorCheck[]>([]);
  const [done, setDone] = React.useState<InspectorDone | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const abortRef = React.useRef<AbortController | null>(null);
  const panelRef = React.useRef<HTMLDivElement | null>(null);

  const startSession = React.useCallback(
    async (nextDevice: Device) => {
      if (url === "") return;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setDevice(nextDevice);
      setStatus("connecting");
      setFrame(null);
      setProgress(0);
      setElapsedMs(0);
      setMeta(null);
      setChecks([]);
      setDone(null);
      setError(null);

      let terminal = false;

      function applyEvent(event: string, payload: unknown) {
        if (typeof payload !== "object" || payload === null) return;
        const data = payload as Record<string, unknown>;

        if (event === "meta") {
          setMeta({
            url: typeof data.url === "string" ? data.url : url,
            statusCode: typeof data.statusCode === "number" ? data.statusCode : 0,
            device: data.device === "mobile" ? "mobile" : "desktop",
            durationMs:
              typeof data.durationMs === "number" ? data.durationMs : 12_000,
          });
          setStatus("streaming");
          return;
        }

        if (event === "checks") {
          const incoming = Array.isArray(data.checks)
            ? (data.checks as InspectorCheck[])
            : [];
          setChecks(incoming);
          return;
        }

        if (event === "frame") {
          if (typeof data.image === "string") setFrame(data.image);
          if (typeof data.progress === "number") setProgress(data.progress);
          if (typeof data.elapsedMs === "number") setElapsedMs(data.elapsedMs);
          setStatus("streaming");
          return;
        }

        if (event === "done") {
          terminal = true;
          setDone(data as unknown as InspectorDone);
          setProgress(100);
          setStatus("done");
          return;
        }

        if (event === "error") {
          terminal = true;
          setError(
            typeof data.message === "string"
              ? data.message
              : "The live inspector stopped unexpectedly.",
          );
          setStatus("error");
        }
      }

      const params = new URLSearchParams({
        url,
        device: nextDevice,
        duration: "12000",
      });

      try {
        const response = await fetch(
          `${API_BASE_URL}/inspector/stream?${params.toString()}`,
          {
            method: "GET",
            headers: { Accept: "text/event-stream" },
            signal: controller.signal,
            cache: "no-store",
          },
        );

        if (!response.ok) {
          let message = `The live inspector could not start (HTTP ${response.status}).`;
          try {
            const body = (await response.json()) as {
              error?: string;
              message?: string;
            };
            message = body.error ?? body.message ?? message;
          } catch {
            // Non-JSON error body; keep the generic status message.
          }
          throw new Error(message);
        }

        if (!response.body) {
          throw new Error("Streaming responses are not supported in this browser.");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { value, done: streamDone } = await reader.read();
          if (streamDone) break;
          buffer += decoder.decode(value, { stream: true });

          let separator = buffer.indexOf("\n\n");
          while (separator !== -1) {
            const rawEvent = buffer.slice(0, separator);
            buffer = buffer.slice(separator + 2);
            separator = buffer.indexOf("\n\n");

            let eventName = "message";
            const dataLines: string[] = [];
            for (const line of rawEvent.split("\n")) {
              if (line.startsWith("event:")) {
                eventName = line.slice(6).trim();
              } else if (line.startsWith("data:")) {
                dataLines.push(line.slice(5).trim());
              }
            }
            if (dataLines.length === 0) continue;

            try {
              applyEvent(eventName, JSON.parse(dataLines.join("\n")));
            } catch {
              // Ignore a malformed event chunk and keep streaming.
            }
          }
        }

        if (!controller.signal.aborted && !terminal) {
          setError(
            "The live stream ended before the scroll finished. Try again.",
          );
          setStatus("error");
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error
            ? err.message
            : "The live browser session could not start.",
        );
        setStatus("error");
      }
    },
    [url],
  );

  // Auto-start when the report URL carries `?live=1`. Starting inside the
  // effect (with cleanup aborting it) means React StrictMode's dev-only
  // mount → unmount → mount cycle restarts the stream instead of leaving it
  // aborted.
  React.useEffect(() => {
    if (!autoStart || url === "") return;
    setOpen(true);
    void startSession("desktop");
    return () => {
      abortRef.current?.abort();
    };
  }, [autoStart, url, startSession]);

  // Stop the server-side browser if the report unmounts.
  React.useEffect(
    () => () => {
      abortRef.current?.abort();
    },
    [],
  );

  // Close on Escape.
  React.useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeInspector();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  function closeInspector() {
    abortRef.current?.abort();
    abortRef.current = null;
    setOpen(false);
    setStatus((previous) =>
      previous === "connecting" || previous === "streaming"
        ? "idle"
        : previous,
    );
  }

  function openInspector() {
    setOpen(true);
    if (status === "idle" || error !== null) {
      void startSession(device);
    }
  }

  function replay() {
    void startSession(device);
  }

  const busy = status === "connecting" || status === "streaming";
  const durationMs = meta?.durationMs ?? 12_000;
  const host = hostOfUrl(meta?.url ?? url);
  const passed = checks.filter((check) => check.status === "pass").length;
  const failed = checks.filter((check) => check.status === "fail").length;

  return (
    <>
      {/* Floating trigger — sits above report content and never prints. */}
      <button
        type="button"
        onClick={openInspector}
        className="no-print fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:-translate-y-0.5 hover:bg-primary/90 hover:shadow-xl"
      >
        <span className="relative flex h-2 w-2">
          <span
            aria-hidden
            className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75"
          />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-300" />
        </span>
        Live Browser Inspector
      </button>

      {!open ? null : (
        <div
          className="no-print fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Live Browser Inspector"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeInspector();
          }}
        >
          <div
            ref={panelRef}
            className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-2xl"
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-secondary/30 px-4 py-3 sm:px-5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Globe aria-hidden className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-semibold leading-tight">
                    Live Browser Inspector
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                        status === "done"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : status === "error"
                            ? "border-red-200 bg-red-50 text-red-700"
                            : "border-primary/20 bg-primary/5 text-primary",
                      )}
                    >
                      {status === "connecting"
                        ? "Launching"
                        : status === "streaming"
                          ? "Live"
                          : status === "done"
                            ? "Complete"
                            : status === "error"
                              ? "Unavailable"
                              : "Ready"}
                    </span>
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {host}
                    {meta !== null && meta.statusCode > 0
                      ? ` · HTTP ${meta.statusCode}`
                      : ""}
                    {" · "}
                    Server-side Chromium
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-border bg-background p-0.5 shadow-sm">
                  {(["desktop", "mobile"] as const).map((option) => {
                    const Icon = option === "desktop" ? Monitor : Smartphone;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => {
                          if (option === device && busy) return;
                          void startSession(option);
                        }}
                        aria-pressed={device === option}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium capitalize transition-colors",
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
                <button
                  type="button"
                  onClick={replay}
                  disabled={busy}
                  title="Replay live scroll"
                  aria-label="Replay live scroll"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RotateCcw aria-hidden className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={closeInspector}
                  title="Close live inspector"
                  aria-label="Close live inspector"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
                >
                  <X aria-hidden className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="grid min-h-0 flex-1 gap-4 overflow-auto p-4 sm:p-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
              {/* Live viewport */}
              <div className="flex min-w-0 flex-col">
                <div className="overflow-hidden rounded-xl border border-border bg-[#0f1115] shadow-inner">
                  {/* Browser chrome */}
                  <div className="flex items-center gap-2 border-b border-white/10 bg-[#171a21] px-3 py-2">
                    <span className="flex gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                    </span>
                    <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md bg-black/30 px-2.5 py-1 text-[11px] text-white/60">
                      <ShieldAlert
                        aria-hidden
                        className={cn(
                          "h-3 w-3 shrink-0",
                          (meta?.url ?? url).startsWith("https://")
                            ? "text-emerald-400"
                            : "text-amber-400",
                        )}
                      />
                      <span className="truncate font-mono">
                        {meta?.url ?? url}
                      </span>
                    </div>
                    <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-white/60">
                      {meta?.device ?? device}
                    </span>
                  </div>

                  <div
                    className={cn(
                      "relative flex items-center justify-center bg-[#0b0d11]",
                      device === "mobile" ? "p-3" : "p-0",
                    )}
                  >
                    {frame !== null ? (
                      <img
                        src={frame}
                        alt={`Live frame of ${host} streamed from headless Chromium`}
                        className={cn(
                          "block h-auto max-h-[56vh] w-full object-contain",
                          device === "mobile" && "max-w-[260px] rounded-lg",
                        )}
                      />
                    ) : (
                      <div className="flex min-h-[280px] w-full flex-col items-center justify-center gap-3 px-6 py-10 text-center text-white/70">
                        {status === "error" ? (
                          <>
                            <AlertTriangle
                              aria-hidden
                              className="h-8 w-8 text-amber-400"
                            />
                            <p className="text-sm font-medium text-white">
                              Live session unavailable
                            </p>
                            <p className="max-w-sm text-xs leading-relaxed text-white/60">
                              {error ??
                                "The live browser could not be started. Stored crawl evidence below is unaffected."}
                            </p>
                          </>
                        ) : (
                          <>
                            <Loader2
                              aria-hidden
                              className="h-8 w-8 animate-spin text-primary"
                            />
                            <p className="text-sm font-medium text-white">
                              {status === "idle"
                                ? "Ready to open the live page"
                                : "Launching headless Chromium…"}
                            </p>
                            <p className="max-w-sm text-xs leading-relaxed text-white/60">
                              Fetching the real page, including its scripts,
                              fonts and styling, so it can be scrolled for you.
                            </p>
                          </>
                        )}
                      </div>
                    )}

                    {frame !== null && status === "done" ? (
                      <span className="absolute right-3 top-3 rounded-full border border-emerald-400/40 bg-emerald-500/90 px-2 py-0.5 text-[10px] font-semibold text-white shadow">
                        Scroll complete
                      </span>
                    ) : null}
                  </div>
                </div>

                {/* Progress footer */}
                {status === "error" ? (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs leading-relaxed text-red-800">
                    <span className="flex min-w-0 items-start gap-2">
                      <AlertTriangle
                        aria-hidden
                        className="mt-0.5 h-4 w-4 shrink-0"
                      />
                      <span>
                        {error ??
                          "The live session could not be started on this server."}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={replay}
                      className="inline-flex items-center gap-1.5 rounded-md border border-red-300 bg-white px-2.5 py-1 text-xs font-medium text-red-800 transition-colors hover:bg-red-100"
                    >
                      <RefreshCw aria-hidden className="h-3.5 w-3.5" />
                      Retry
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
                        style={{ width: `${Math.max(busy ? 4 : 0, progress)}%` }}
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        {busy ? (
                          <Loader2
                            aria-hidden
                            className="h-3.5 w-3.5 animate-spin text-primary"
                          />
                        ) : status === "done" ? (
                          <CheckCircle2
                            aria-hidden
                            className="h-3.5 w-3.5 text-emerald-600"
                          />
                        ) : (
                          <Play aria-hidden className="h-3.5 w-3.5" />
                        )}
                        {status === "connecting"
                          ? "Connecting to Chromium…"
                          : status === "streaming"
                            ? `Scrolling live page… ${progress}%`
                            : status === "done"
                              ? `Scroll finished · ${done?.frames ?? 0} frames streamed`
                              : "Not started yet"}
                      </span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Clock aria-hidden className="h-3.5 w-3.5" />
                        {(elapsedMs / 1000).toFixed(1)}s /{" "}
                        {(durationMs / 1000).toFixed(0)}s
                      </span>
                    </div>
                  </>
                )}
              </div>

              {/* Live checks */}
              <div className="flex min-w-0 flex-col">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Live scan checks
                  </p>
                  {checks.length > 0 ? (
                    <span className="text-[11px] text-muted-foreground">
                      <span className="font-semibold text-emerald-700">
                        {passed} pass
                      </span>
                      {" · "}
                      <span
                        className={cn(
                          "font-semibold",
                          failed > 0 ? "text-red-700" : "text-muted-foreground",
                        )}
                      >
                        {failed} fail
                      </span>
                    </span>
                  ) : null}
                </div>

                {checks.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border bg-secondary/30 px-3.5 py-4 text-xs leading-relaxed text-muted-foreground">
                    {status === "error"
                      ? "Live checks could not be collected because the browser session did not start."
                      : "Checks on the live DOM — title, meta, headings, structured data, canonical, robots.txt, AI crawler rules, images and TTFB — appear here as soon as the page loads."}
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {checks.map((check) => {
                      const tone = STATUS_META[check.status];
                      const Icon = tone.icon;
                      return (
                        <div
                          key={check.label}
                          className="flex items-start gap-2.5 rounded-lg border border-border bg-card px-3 py-2"
                        >
                          <Icon
                            aria-hidden
                            className={cn("mt-0.5 h-4 w-4 shrink-0", tone.tone)}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold leading-snug">
                              {check.label}
                            </p>
                            <p className="mt-0.5 break-words text-[11px] leading-relaxed text-muted-foreground">
                              {check.detail}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {done !== null ? (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="rounded-lg border border-border bg-card px-3 py-2">
                      <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                        Scroll height
                      </p>
                      <p className="text-sm font-semibold tabular-nums">
                        {done.scrollHeight.toLocaleString()} px
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-card px-3 py-2">
                      <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                        TTFB
                      </p>
                      <p className="text-sm font-semibold tabular-nums">
                        {done.ttfbMs === null ? "—" : `${Math.round(done.ttfbMs)} ms`}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-card px-3 py-2">
                      <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                        Headings / links
                      </p>
                      <p className="text-sm font-semibold tabular-nums">
                        {done.headings} / {done.links}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-card px-3 py-2">
                      <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                        Images
                      </p>
                      <p className="text-sm font-semibold tabular-nums">
                        {done.images}
                      </p>
                    </div>
                  </div>
                ) : null}

                <p className="mt-3 flex items-start gap-1.5 rounded-lg border border-border bg-secondary/30 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
                  <Info aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  The server opens your URL in its own sandboxed browser and
                  streams frames here — no popups, no cross-origin restrictions.
                  If the live session cannot start, the stored crawl evidence in
                  this report is unaffected.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
