"use client";

import { useEffect, useState } from "react";

const PHRASE = "Get found on";

/**
 * Cycles a character-by-character typing highlight over "Get found on":
 * sweeps from white into the ember-orange selection block, pauses, then
 * sweeps back out to white without shifting surrounding layout.
 */
export function AnimatedGetFound() {
  const [count, setCount] = useState(0);
  const [phase, setPhase] = useState<"in" | "hold-orange" | "out" | "hold-white">(
    "hold-white",
  );

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    let delay = 85;
    if (phase === "hold-white") delay = 700;
    else if (phase === "hold-orange") delay = 1400;
    else if (phase === "out") delay = 60;

    const timer = window.setTimeout(() => {
      if (phase === "hold-white") {
        setPhase("in");
        setCount(1);
      } else if (phase === "in") {
        if (count < PHRASE.length) {
          setCount((c) => c + 1);
        } else {
          setPhase("hold-orange");
        }
      } else if (phase === "hold-orange") {
        setPhase("out");
        setCount(PHRASE.length - 1);
      } else if (phase === "out") {
        if (count > 0) {
          setCount((c) => c - 1);
        } else {
          setPhase("hold-white");
        }
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [count, phase]);

  const highlighted = PHRASE.slice(0, count);
  const rest = PHRASE.slice(count);
  const showCaret = phase === "in" || phase === "out";

  return (
    <span className="relative inline-block whitespace-pre">
      {highlighted.length > 0 ? (
        <span className="bg-ember text-ink">{highlighted}</span>
      ) : null}
      {showCaret ? (
        <span
          aria-hidden
          className="inline-block h-[0.9em] w-[2px] -mx-[1px] align-baseline bg-ember animate-pulse"
        />
      ) : null}
      {rest.length > 0 ? <span className="text-white">{rest}</span> : null}
    </span>
  );
}
