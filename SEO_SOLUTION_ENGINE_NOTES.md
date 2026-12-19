# Rostify — Zero-AI SEO Solution Engine & Report Upgrade (Working Notes)

> Status: implemented locally and verified; **nothing is committed or pushed to GitHub.**
> Local preview is running; pushing happens only after explicit approval.

## 1. Requirements noted from the brief

| # | Requirement | Notes / Approach |
|---|-------------|------------------|
| 1 | **Zero-AI Automated Solution Engine** in the middle of the report | 1,080-rule deterministic playbook catalog (`frontend/src/lib/seo-solutions.ts`, 36 families × 30 platform contexts) matched to the audit's real findings. Each matched solution gets 100% concrete step-by-step instructions, ready code, and a "Pro Optimization" tip. No AI API calls. |
| 2 | **Do not damage existing data / design / pipeline** | Only additive changes: new optional fields on crawl snapshots (backward compatible), new report sections rendered with the existing design system, existing sections and stored rows untouched. |
| 3 | **Live Browser Inspector** (10–15s auto-scroll, no popup blocker, works on mobile & desktop) | A real Playwright-driven live window embedded inside `/audit/[id]`: the server opens the audited URL in headless Chromium, scrolls the real page for ~12s, streams JPEG frames + scan checks over SSE, and the user watches it inside the report page. Browsers cannot legally script/scroll a cross-origin third-party tab, so the inspector uses our own backend browser instead (no popup blocker, no Same-Origin violation). Falls back to a clear error + Retry state when Chromium is unavailable; all stored crawl evidence sections stay unaffected. |
| 4 | **One-Click Copy-Paste Fix Pack** | Auto-generates real `<title>`, meta description, canonical, OG/Twitter tags, JSON-LD schema, `robots.txt` (AI crawlers allowed) and `llms.txt` from the audited page, each with a copy button. |
| 5 | **Interactive Score Simulator (+X pts)** | Every solution card has a checkbox with its point impact. Selecting fixes live-recomputes the weighted overall score (using the same category weights and the same "unavailable category" renormalisation as the backend) and animates the projected score/grade. |
| 6 | **Pre-filled Verification Deep-Links** | Each solution carries direct links to Google Rich Results Test, PageSpeed Insights, Schema Validator, Search Console / robots.txt / sitemap / llms.txt with the audited URL already filled in. |
| 7 | **Your Code vs. Recommended Code** | Side-by-side current markup/evidence vs. recommended structure for every matched fix. |
| 8 | **AI Bot Visibility Check** | GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended parsed from the real `robots.txt`, plus `llms.txt` presence and detected schema types. |
| 9 | **Live Google SERP + Social Share Preview** | Desktop/Mobile toggle Google result built from the real title/meta/favicon; Facebook, X and LinkedIn cards built from the real OG tags. Truncation and broken `og:image` are surfaced. |
| 10 | **Real-Time Crawl Proof & Raw Evidence Drawer** | HTTP status, TTFB, redirect chain (http → https → www), SSL certificate expiry, HTML/JS/CSS/image byte sizes, request count, plus a raw evidence JSON drawer. Collected by the backend crawler (fetch mode and Playwright mode). |
| 11 | **Visibility Leak % animated estimator** | Animated meter driven purely by deterministic signals already in the audit (score gap, missing schema, missing sitemap/canonical, missing AI-bot access, slow LCP, etc.). |
| 12 | **Heading & Link X-Ray Map** | Real heading outline (h1–h6 in DOM order) rendered as a tree with skipped-level detection, and internal / external / broken link tree with probe statuses. |
| 13 | **Shareable Rostify Verified Score badge** | Embeddable HTML + Markdown badge snippets, shareable report link, one-click copy. |
| 14 | **First-5-Seconds Fold Test** | Desktop & mobile real screenshots with an above-the-fold overlay line and explanation of what a visitor sees before scrolling. |
| 15 | **Image & Asset Bloat Detector** | Real image file names, byte size, missing alt, missing width/height (CLS) with totals, sorted heaviest first. |
| 16 | **Existing landing page, form & design stay unchanged** | No separate audit page, no CTA/nav/footer/header redesign. The original `#audit-preview` form and every existing design remain exactly as they were. |
| 17 | **No GitHub push** | `git push` will not be run under any circumstance without an explicit instruction. |

## 2. Suggestions (uncommon / pro ideas)

1. **"Fix Order Optimizer"** — automatically sort matched solutions by *points-per-minute* (impact ÷ estimated effort) so the simulator can suggest "these 3 fixes give the most score in ~20 minutes".
2. **"Export Fix Pack as a single file"** — download `rostify-fix-pack.json` / `.md` so a developer can paste it straight into a ticket.
3. **Crawl-proof fingerprint** — hash the HTML/metadata snapshot (SHA-256) and show a short fingerprint next to the audit timestamp, so the report reader can confirm the evidence was not hand-edited.
4. **Bot-by-bot robots.txt line viewer** — show the exact matching line in `robots.txt` that blocks/allows each AI bot, not just a yes/no badge.
5. **Visibility Leak attribution** — list which specific signals contribute each % of the leak (like a weighted waterfall), so the number is explainable rather than a black box.
6. **Before/After SERP diff** — after ticking fixes in the simulator, render the corrected SERP snippet side by side with the current one.
7. **Verified-badge deep link with score hash** — badge URL can carry `?score=..&grade=..` so the embed is a static image/SVG that stays truthful to the snapshot.
8. **Audit comparison ("re-audit diff")** — compare this audit against the previous audit of the same URL and show score delta, fixed findings, and regressions.
9. **Priority-weighted checklist persistence** — remember ticked simulator items in `localStorage` per audit so the user doesn't lose progress on refresh.
10. **Inspector "slow-motion" & device toggle** — allow desktop/mobile viewport in the live inspector and a pause/resume button; also emit timestamps per scan check so technical visitors see the real load timeline.
11. **Evidence download** — one-click download of the raw crawl evidence JSON for debugging/reproducibility.
12. **Rule catalog search** — expose the full 1,080-rule catalog with instant search/filter (family, category, platform context) so users can explore beyond the findings matched to their page.

## 3. Files to add / touch

- `packages/shared/src/{types.ts,schemas.ts}` — optional crawl evidence fields (additive).
- `backend/src/lib/crawl-evidence.ts` — new deterministic evidence collector (SSL, asset sizes, headings, images, links).
- `backend/src/crawler/{fetch.ts,playwright.ts}` — populate evidence fields.
- `backend/src/routes/audit.ts` — expose evidence on `GET /audit/:id` (additive).
- `backend/src/routes/inspector.ts` + `backend/src/index.ts` — SSE live inspector endpoint.
- `frontend/src/lib/evidence.ts` — formatting + score simulation helpers.
- `frontend/src/components/report/*` — new report sections (solution engine, crawl proof, X-Ray, SERP/social, fold test, asset bloat, share badge, live inspector).
- `frontend/src/components/report/ReportView.tsx` — insert the new sections in the middle of the report (existing sections untouched).
- `frontend/src/app/badge/route.ts` — SVG verified-score badge endpoint.
- `frontend/src/components/ui/copy-button.tsx` — shared one-click copy button.
- Landing files, `AuditSimulator.tsx`, `app/audit/[id]/page.tsx`: untouched / restored to original; no dedicated `/audit` page.

## 4. Local verification (2026-12-19)

- Typechecks pass: `@rostify/shared`, `backend`, `frontend`.
- Production build passes: `pnpm --filter frontend build`.
- Local preview:
  - Landing page (original design + `#audit-preview` form): http://localhost:3000
  - Report with new features + Live Browser Inspector button: http://localhost:3000/audit/ce5ff1b96d194168b67a
  - Badge endpoint: http://localhost:3000/badge?score=78&grade=C&host=example.com
- Real-browser checks (desktop 1440px + mobile 390px, zero console/page errors):
  - all 10 new report sections render;
  - Live Browser Inspector opens from the floating button, streams JPEG frames + checks, desktop/mobile switch works, Escape closes;
  - score simulator starts at `29 (F) → 29 (F)`, ticking one fix shows `31 (F) +2 pts`, "Select all quick wins" shows `50 (D) +21 pts`, Reset restores base;
  - verification deep links pre-fill the audited URL;
  - original landing header/CTAs/footer/form restored, no `/audit` page;
  - crawl evidence collector returns real headings, favicon, images, link statuses and byte totals (tested against wikipedia.org);
  - mShots screenshot fallback now rejects the dark WordPress "Generating Preview..." placeholder (`/mshots/v1/default`, GIF, <8 KB) and waits up to 5 attempts for the real JPEG; verified it returns a real 95,800-byte JPEG instead of the placeholder.
