"use client";

import { ArrowRight, Menu, X } from "lucide-react";
import Image from "next/image";
import * as React from "react";

import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#audit-preview", label: "Audit preview" },
  { href: "#faq", label: "FAQ" },
];

/** Sticky floating frosted-glass header with specular edge highlight. */
export function SiteHeader() {
  const [open, setOpen] = React.useState(false);

  return (
    <header className="fixed inset-x-0 top-3 z-50 mx-auto w-full max-w-7xl px-4 sm:px-6">
      <div className="rounded-2xl border border-white/[0.12] bg-[#131313]/45 px-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.14),0_12px_36px_rgba(0,0,0,0.45)] backdrop-blur-2xl backdrop-saturate-150 sm:px-6">
        <div className="flex h-14 items-center justify-between gap-4 sm:h-16">
          <a href="#top" className="flex items-center gap-2.5">
            <Image
              src="/logo-mark.svg"
              alt=""
              width={28}
              height={28}
              className="h-7 w-7"
              priority
            />
            <span className="font-display text-lg tracking-tight text-bone">
              Rostify
            </span>
          </a>

          <nav aria-label="Primary" className="hidden items-center gap-7 lg:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm text-bone/80 transition-colors hover:text-white"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <a
              href="#audit-preview"
              className="hidden items-center gap-1.5 rounded-full bg-ember px-4 py-2 text-sm font-semibold text-ink transition-shadow hover:shadow-[0_0_24px_rgba(249,115,22,0.45)] sm:inline-flex"
            >
              Start free audit
              <ArrowRight aria-hidden className="h-4 w-4" />
            </a>

            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? "Close menu" : "Open menu"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/[0.06] text-bone transition-colors hover:bg-white/[0.12] lg:hidden"
            >
              {open ? (
                <X aria-hidden className="h-4 w-4" />
              ) : (
                <Menu aria-hidden className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <div
          id="mobile-nav"
          className={cn(
            "overflow-hidden border-t border-white/[0.08] py-2 lg:hidden",
            open ? "block" : "hidden",
          )}
        >
          <div className="flex flex-col">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-2 py-3 text-sm text-bone/80 transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
