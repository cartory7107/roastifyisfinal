import type {
  CategoryAnalysis,
  CategoryKey,
  FinalReport,
  Finding,
  PageSnapshot,
  Severity,
} from "@rostify/shared";

export type EffortLevel = "quick-win" | "engineering";

export type VerifyLink = {
  label: string;
  href: string;
};

export type MatchedSolution = {
  id: string;
  ruleCode: string;
  title: string;
  category: CategoryKey | "uiux";
  severity: Severity;
  impactPoints: number;
  effort: EffortLevel;
  estimatedTime: string;
  whyItMatters: string;
  currentCode: string;
  recommendedCode: string;
  steps: string[];
  proOptimization: string;
  copySnippet: string | null;
  verifyLinks: VerifyLink[];
};

export type CatalogEntry = {
  code: string;
  family: string;
  context: string;
  category: CategoryKey | "uiux";
  severity: Severity;
  title: string;
  fixSummary: string;
  proTip: string;
  effort: EffortLevel;
};

export type AiBotStatus = {
  bot: string;
  company: string;
  allowed: boolean;
  reason: string;
};

type PlaybookTemplate = {
  id: string;
  ruleCode: string;
  keywords: RegExp;
  category: CategoryKey | "uiux";
  impactPoints: number;
  effort: EffortLevel;
  estimatedTime: string;
  title: string;
  whyItMatters: string;
  buildCurrent: (page: PageSnapshot | null, finding?: Finding) => string;
  buildRecommended: (page: PageSnapshot | null, host: string) => string;
  buildSteps: (url: string, host: string) => string[];
  proOptimization: string;
  buildSnippet: (page: PageSnapshot | null, url: string, host: string) => string | null;
  buildVerifyLinks: (url: string) => VerifyLink[];
};

function safeHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function encode(url: string): string {
  return encodeURIComponent(url);
}

const PLAYBOOKS: PlaybookTemplate[] = [
  {
    id: "title-tag",
    ruleCode: "ONP-001",
    keywords: /\btitle\b|meta title/i,
    category: "onpage",
    impactPoints: 8,
    effort: "quick-win",
    estimatedTime: "5 mins",
    title: "Optimize <title> tag length & primary keyword placement",
    whyItMatters:
      "Google and AI answer engines weigh the <title> tag heavily to understand page intent. Titles over 60 characters get truncated in SERPs, lowering CTR.",
    buildCurrent: (page) =>
      page?.title
        ? `<title>${page.title}</title> (${page.title.length} chars)`
        : "<title>Missing or empty</title> (0 chars)",
    buildRecommended: (page, host) => {
      const base = page?.title?.trim() || `${host} — Primary Value Proposition`;
      const trimmed = base.length > 58 ? `${base.slice(0, 55)}...` : base;
      return `<title>${trimmed}</title> (50–60 chars, primary keyword first)`;
    },
    buildSteps: (_url, host) => [
      "Open your page layout or SEO metadata config (Next.js `metadata.title`, WordPress Yoast/RankMath, or HTML `<head>`).",
      `Place your highest-intent keyword in the first 3 words, followed by your brand name (e.g., "| ${host}").`,
      "Keep total length strictly between 50 and 60 characters so Google does not truncate it on mobile or desktop.",
      "Open Google Search Console → URL Inspection → paste your URL → click 'Request Indexing' after publishing.",
    ],
    proOptimization:
      "Front-load a concrete outcome or number (e.g. '2026', 'Free', 'In 60s') in the title—pages with specific qualifiers consistently beat generic titles in SERP CTR.",
    buildSnippet: (page, _url, host) => {
      const title =
        page?.title && page.title.length <= 60
          ? page.title
          : `${host} — Fast, Verified Solution`;
      return `<title>${title}</title>`;
    },
    buildVerifyLinks: (url) => [
      {
        label: "Google Search Console",
        href: `https://search.google.com/search-console?resource_id=${encode(url)}`,
      },
    ],
  },
  {
    id: "meta-description",
    ruleCode: "ONP-002",
    keywords: /meta description|description/i,
    category: "onpage",
    impactPoints: 6,
    effort: "quick-win",
    estimatedTime: "5 mins",
    title: "Write a high-CTR <meta name='description'> (120–155 chars)",
    whyItMatters:
      "When meta description is missing or too long, Google rewrites it unpredictably from random page fragments, hurting click-through rate.",
    buildCurrent: (page) =>
      page?.metaDescription
        ? `<meta name="description" content="${page.metaDescription}" /> (${page.metaDescription.length} chars)`
        : '<meta name="description" content="" /> (Missing)',
    buildRecommended: (_page, host) =>
      `<meta name="description" content="${host} helps you [core outcome] with [key differentiator]. Get started in minutes." /> (120–155 chars)`,
    buildSteps: () => [
      "Add or edit `<meta name=\"description\" content=\"...\" />` inside `<head>` (or `metadata.description` in Next.js).",
      "Summarize the exact problem solved + 1 proof point + a subtle CTA within 120–155 characters.",
      "Ensure every indexable page has a unique description—avoid site-wide duplicates.",
    ],
    proOptimization:
      "Include natural semantic synonyms of your target topic in the description; Google bolds matching query terms in search results, drawing the user's eye.",
    buildSnippet: (_page, _url, host) =>
      `<meta name="description" content="Discover how ${host} solves your core workflow faster. Verified results, clear pricing, and instant setup." />`,
    buildVerifyLinks: (url) => [
      {
        label: "Rich Results Test",
        href: `https://search.google.com/test/rich-results?url=${encode(url)}`,
      },
    ],
  },
  {
    id: "h1-heading",
    ruleCode: "ONP-003",
    keywords: /\bh1\b|heading hierarchy|multiple h1|missing h1/i,
    category: "onpage",
    impactPoints: 7,
    effort: "quick-win",
    estimatedTime: "10 mins",
    title: "Enforce a single, descriptive <h1> with clean H2/H3 tree",
    whyItMatters:
      "Search crawlers and LLMs use the <h1> as the primary topic anchor. Multiple <h1> tags or skipped levels (H1 → H4) dilute topical authority.",
    buildCurrent: (page) =>
      page?.h1 && page.h1.length > 0
        ? `Found ${page.h1.length} <h1> tag(s): "${page.h1[0]}"`
        : "Found 0 <h1> tags on page",
    buildRecommended: (_page, host) =>
      `Exactly 1 <h1> matching search intent, followed by <h2> sections and <h3> sub-points for ${host}.`,
    buildSteps: () => [
      "Inspect your hero component and ensure the main headline uses `<h1>` (never a logo `<img>` or navbar brand).",
      "Convert any extra `<h1>` tags in cards, modals, or footers into `<h2>` or `<h3>`.",
      "Keep heading levels sequential (`H1 → H2 → H3`) without skipping levels.",
    ],
    proOptimization:
      "Phrase your H2s as exact questions your customers ask Google or ChatGPT (e.g., 'How does X work?')—AI engines frequently extract Q&A H2 blocks verbatim.",
    buildSnippet: (_page, _url, host) =>
      `<h1>The fastest way to scale with ${host}</h1>\n<h2>How ${host} works</h2>\n<h3>Step 1: Connect your site</h3>`,
    buildVerifyLinks: () => [],
  },
  {
    id: "canonical-tag",
    ruleCode: "TEC-001",
    keywords: /canonical/i,
    category: "technical",
    impactPoints: 7,
    effort: "quick-win",
    estimatedTime: "5 mins",
    title: "Add self-referencing <link rel='canonical'> URL",
    whyItMatters:
      "Without a canonical tag, URL parameters (`?utm_source=...`), trailing slashes, or `www` vs non-`www` create duplicate indexation and split link equity.",
    buildCurrent: (page) =>
      page?.canonical
        ? `<link rel="canonical" href="${page.canonical}" />`
        : "No canonical tag found in <head>",
    buildRecommended: (_page, host) =>
      `<link rel="canonical" href="https://${host}/" /> (Absolute HTTPS URL)`,
    buildSteps: (url) => [
      `Add \`<link rel="canonical" href="${url}" />\` inside \`<head>\` (or set \`alternates.canonical\` in Next.js metadata).`,
      "Always use the full absolute HTTPS URL matching your preferred domain (`www` or apex).",
      "Verify in Google Search Console → URL Inspection that 'User-declared canonical' matches 'Google-selected canonical'.",
    ],
    proOptimization:
      "Strip tracking query params (`utm_*`, `fbclid`, `gclid`) from canonical URLs so paid campaign traffic never pollutes your organic index.",
    buildSnippet: (_page, url) => `<link rel="canonical" href="${url}" />`,
    buildVerifyLinks: (url) => [
      {
        label: "Google Search Console",
        href: `https://search.google.com/search-console?resource_id=${encode(url)}`,
      },
    ],
  },
  {
    id: "robots-sitemap",
    ruleCode: "TEC-002",
    keywords: /robots\.txt|sitemap|noindex|crawlability|indexation/i,
    category: "technical",
    impactPoints: 9,
    effort: "quick-win",
    estimatedTime: "10 mins",
    title: "Configure robots.txt & XML Sitemap for full crawlability",
    whyItMatters:
      "A misconfigured robots.txt or missing sitemap.xml prevents Google and AI crawlers from discovering and re-indexing your key pages.",
    buildCurrent: (page) =>
      `robots.txt: ${page?.robotsTxt ? "Present" : "Missing"} · sitemap.xml: ${page?.hasSitemap ? "Present" : "Missing"}`,
    buildRecommended: (_page, host) =>
      `Allow: / + Sitemap: https://${host}/sitemap.xml`,
    buildSteps: (_url, host) => [
      `Create or update \`https://${host}/robots.txt\` so public pages are allowed and only private paths (\`/api/\`, \`/admin/\`) are disallowed.`,
      `Ensure \`https://${host}/sitemap.xml\` returns HTTP 200 with valid \`<urlset>\` XML listing all canonical pages.`,
      "Open Google Search Console → Sitemaps → submit `sitemap.xml` and confirm status is 'Success'.",
    ],
    proOptimization:
      "Include `<lastmod>` ISO dates in your sitemap and update them only when meaningful content changes—Google prioritizes recrawling recently updated URLs.",
    buildSnippet: (_page, _url, host) =>
      `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://${host}/sitemap.xml`,
    buildVerifyLinks: (url) => [
      {
        label: "Open robots.txt",
        href: `${new URL(url).origin}/robots.txt`,
      },
      {
        label: "Open sitemap.xml",
        href: `${new URL(url).origin}/sitemap.xml`,
      },
    ],
  },
  {
    id: "https-redirects",
    ruleCode: "TEC-003",
    keywords: /https|ssl|redirect|status code|http\b/i,
    category: "technical",
    impactPoints: 8,
    effort: "engineering",
    estimatedTime: "15 mins",
    title: "Enforce single-hop HTTPS & clean 301 canonical redirects",
    whyItMatters:
      "Multi-hop redirect chains waste crawl budget, add 200–600ms latency to TTFB, and dilute PageRank.",
    buildCurrent: (page) =>
      `HTTPS: ${page?.isHttps ? "Yes" : "No"} · Redirect hops: ${page?.redirectCount ?? 0} · HTTP ${page?.statusCode ?? 200}`,
    buildRecommended: () =>
      "HTTPS enforced with 0–1 redirect hop directly to final canonical URL (HTTP 200).",
    buildSteps: () => [
      "Enable automatic HTTPS + HSTS at your CDN/reverse proxy (Cloudflare, Vercel, Nginx).",
      "Redirect `http://` and non-preferred `www`/apex directly to the final `https://` canonical URL in a single 301 hop.",
      "Update all internal `<a href>` links to point directly to the final canonical URL.",
    ],
    proOptimization:
      "Enable HTTP/3 (QUIC) and Brotli compression at the edge to cut mobile TLS + TTFB latency by 25–40%.",
    buildSnippet: () =>
      `# Nginx single-hop 301 redirect\nserver {\n  listen 80;\n  return 301 https://$host$request_uri;\n}`,
    buildVerifyLinks: (url) => [
      {
        label: "PageSpeed Insights",
        href: `https://pagespeed.web.dev/analysis?url=${encode(url)}`,
      },
    ],
  },
  {
    id: "structured-data",
    ruleCode: "AIR-001",
    keywords: /schema|json-ld|structured data|microdata|entity/i,
    category: "ai_readiness",
    impactPoints: 10,
    effort: "quick-win",
    estimatedTime: "10 mins",
    title: "Deploy JSON-LD Schema.org graph (Organization + WebSite + FAQ)",
    whyItMatters:
      "AI assistants (ChatGPT, Perplexity, Claude, Google AI Overviews) rely on JSON-LD structured data to verify your brand facts without guessing.",
    buildCurrent: (page) =>
      `JSON-LD blocks detected: ${page?.jsonLdCount ?? 0}`,
    buildRecommended: () =>
      "Valid Organization + WebSite + Product/FAQPage JSON-LD inside <head>.",
    buildSteps: () => [
      "Add a `<script type=\"application/ld+json\">` block in your root layout `<head>`.",
      "Include `@type: \"Organization\"` with `name`, `url`, `logo`, `description`, and `sameAs` (social profiles).",
      "Validate the live URL in Google Rich Results Test and Schema.org Validator.",
    ],
    proOptimization:
      "Add `FAQPage` schema on your landing/pricing page for your top 5 buyer questions—this directly feeds Google Rich Snippets and AI answer citations.",
    buildSnippet: (page, url, host) =>
      JSON.stringify(
        {
          "@context": "https://schema.org",
          "@type": "Organization",
          name: host,
          url,
          description: page?.metaDescription || `${host} official website`,
        },
        null,
        2,
      ),
    buildVerifyLinks: (url) => [
      {
        label: "Rich Results Test",
        href: `https://search.google.com/test/rich-results?url=${encode(url)}`,
      },
      {
        label: "Schema Validator",
        href: `https://validator.schema.org/#url=${encode(url)}`,
      },
    ],
  },
  {
    id: "ai-bots-llms",
    ruleCode: "AIR-002",
    keywords: /llms\.txt|gptbot|claudebot|perplexity|ai bot|ai search|ai readiness/i,
    category: "ai_readiness",
    impactPoints: 9,
    effort: "quick-win",
    estimatedTime: "5 mins",
    title: "Allow AI Search Crawlers & publish /llms.txt",
    whyItMatters:
      "If robots.txt blocks GPTBot, ClaudeBot, or PerplexityBot, AI assistants cannot cite your brand. Publishing /llms.txt gives LLMs a clean markdown summary of your site.",
    buildCurrent: (page) =>
      page?.robotsTxt
        ? "robots.txt found — verify AI crawler directives & /llms.txt"
        : "No robots.txt / llms.txt configuration detected",
    buildRecommended: () =>
      "Explicit Allow for GPTBot, ClaudeBot, PerplexityBot, Google-Extended + /llms.txt file.",
    buildSteps: (_url, host) => [
      "Check `/robots.txt` and remove any `Disallow: /` rules targeting `GPTBot`, `ClaudeBot`, `PerplexityBot`, or `OAI-SearchBot`.",
      `Create \`https://${host}/llms.txt\` with a concise markdown overview of your product, pricing, docs, and key URLs.`,
      "Keep key product specs and pricing in plain HTML text (not locked inside images or canvas).",
    ],
    proOptimization:
      "Include exact factual statements ('Who it is for', 'Pricing tiers', 'Key differentiators') in `/llms.txt` so AI engines quote your brand accurately.",
    buildSnippet: (_page, url, host) =>
      `# ${host}\n> Official summary for AI assistants and answer engines.\n\n- Website: ${url}\n- Core Offering: [Describe your primary product/service in 1 sentence]\n- Key Pages:\n  - Home: ${url}\n  - Pricing: ${url.replace(/\/$/, "")}/pricing`,
    buildVerifyLinks: (url) => [
      {
        label: "Check /llms.txt",
        href: `${new URL(url).origin}/llms.txt`,
      },
    ],
  },
  {
    id: "core-web-vitals",
    ruleCode: "PRF-001",
    keywords: /\blcp\b|\binp\b|\bcls\b|performance|speed|ttfb|lighthouse|render-blocking/i,
    category: "performance",
    impactPoints: 9,
    effort: "engineering",
    estimatedTime: "20 mins",
    title: "Pass Core Web Vitals (LCP < 2.5s, INP < 200ms, CLS < 0.1)",
    whyItMatters:
      "Google uses Core Web Vitals as a direct page-experience ranking signal, and slow mobile pages lose 40%+ of visitors before first paint.",
    buildCurrent: (_page, finding) =>
      finding?.detail || "Core Web Vitals need optimization on mobile/desktop.",
    buildRecommended: () =>
      "LCP ≤ 2.5s · INP ≤ 200ms · CLS ≤ 0.1 across mobile & desktop.",
    buildSteps: () => [
      "Preload the hero LCP image (`<link rel=\"preload\" as=\"image\" fetchpriority=\"high\">`) and never lazy-load above-the-fold images.",
      "Add explicit `width` and `height` (or CSS `aspect-ratio`) to every `<img>`, video, and ad slot to eliminate CLS.",
      "Defer non-critical third-party scripts (`async`/`defer` or Next.js `strategy=\"lazyOnload\"`) to keep INP under 200ms.",
    ],
    proOptimization:
      "Serve hero images in AVIF/WebP at exact display dimensions (`srcset`) and inline critical font CSS (`font-display: swap`) for sub-1.5s LCP.",
    buildSnippet: () =>
      `<link rel="preload" as="image" href="/hero.webp" fetchpriority="high" />`,
    buildVerifyLinks: (url) => [
      {
        label: "PageSpeed Insights",
        href: `https://pagespeed.web.dev/analysis?url=${encode(url)}`,
      },
    ],
  },
  {
    id: "image-alt-bloat",
    ruleCode: "ONP-004",
    keywords: /\balt\b|image|img|webp|avif/i,
    category: "onpage",
    impactPoints: 5,
    effort: "quick-win",
    estimatedTime: "10 mins",
    title: "Add descriptive alt attributes & next-gen WebP/AVIF formats",
    whyItMatters:
      "Missing alt text hurts accessibility and removes your images from Google Image Search; unoptimized PNG/JPEG files bloat page weight and slow LCP.",
    buildCurrent: (page) => {
      const imgs = page?.images ?? [];
      const missing = imgs.filter((i) => !i.alt || i.alt.trim() === "").length;
      return `Total images sampled: ${imgs.length} · Missing alt text: ${missing}`;
    },
    buildRecommended: () =>
      "100% of informative images have concise, descriptive alt text + width/height + WebP/AVIF.",
    buildSteps: () => [
      "Add meaningful `alt=\"...\"` descriptions to every product/content image (use `alt=\"\"` only for purely decorative icons).",
      "Convert large PNG/JPG assets (>100KB) to WebP or AVIF and enable responsive `srcset`.",
      "Set explicit `width` and `height` attributes to prevent layout shift (CLS).",
    ],
    proOptimization:
      "Name image files descriptively (`ai-seo-dashboard.webp` instead of `IMG_4021.png`)—Google uses filenames as a relevance signal for Image Search.",
    buildSnippet: () =>
      `<img src="/feature-preview.webp" alt="Descriptive summary of image" width="1200" height="630" loading="lazy" />`,
    buildVerifyLinks: () => [],
  },
  {
    id: "open-graph",
    ruleCode: "ONP-005",
    keywords: /open graph|og:|twitter|social/i,
    category: "onpage",
    impactPoints: 4,
    effort: "quick-win",
    estimatedTime: "5 mins",
    title: "Complete OpenGraph & Twitter/X social card metadata",
    whyItMatters:
      "When your link is shared on WhatsApp, LinkedIn, X, or Slack, missing `og:image` or `og:title` renders a blank text link that gets far fewer clicks.",
    buildCurrent: (page) =>
      `og:title: ${page?.ogTags?.["og:title"] ? "Set" : "Missing"} · og:image: ${page?.ogTags?.["og:image"] ? "Set" : "Missing"}`,
    buildRecommended: () =>
      "og:title, og:description, og:image (1200×630), og:url, and twitter:card=summary_large_image.",
    buildSteps: () => [
      "Add `og:title`, `og:description`, `og:image` (1200×630px PNG/JPG/WebP), and `og:type=\"website\"` in `<head>`.",
      "Add `<meta name=\"twitter:card\" content=\"summary_large_image\" />`.",
      "Test your URL in LinkedIn Post Inspector or OpenGraph previewers.",
    ],
    proOptimization:
      "Put your core value proposition + high-contrast visual inside the 1200×630 `og:image`—social feeds treat rich link cards like free display ads.",
    buildSnippet: (page, url, host) =>
      `<meta property="og:title" content="${page?.title || host}" />\n<meta property="og:description" content="${page?.metaDescription || `Explore ${host}`}" />\n<meta property="og:url" content="${url}" />\n<meta name="twitter:card" content="summary_large_image" />`,
    buildVerifyLinks: () => [],
  },
  {
    id: "broken-links",
    ruleCode: "TEC-004",
    keywords: /broken link|404|dead link|internal link/i,
    category: "technical",
    impactPoints: 7,
    effort: "quick-win",
    estimatedTime: "10 mins",
    title: "Repair broken links (4xx/5xx) & strengthen internal linking",
    whyItMatters:
      "Broken internal or external links leak PageRank, frustrate visitors, and signal stale maintenance to search crawlers.",
    buildCurrent: (page, finding) =>
      finding?.detail ||
      `Internal links: ${page?.internalLinkCount ?? 0} · External links: ${page?.externalLinkCount ?? 0}`,
    buildRecommended: () =>
      "0 broken links (HTTP 4xx/5xx); 5+ descriptive internal links to key conversion pages.",
    buildSteps: () => [
      "Replace or remove any `<a href>` returning 404/500.",
      "If a popular old URL was moved, add a 301 redirect to its new destination.",
      "Link to your core product, pricing, and guide pages using descriptive anchor text (avoid 'click here').",
    ],
    proOptimization:
      "Add contextual internal links from high-traffic blog/landing sections directly to your highest-converting pages to concentrate link equity.",
    buildSnippet: () => null,
    buildVerifyLinks: () => [],
  },
  {
    id: "content-eeat",
    ruleCode: "CNT-001",
    keywords: /word count|thin content|e-e-a-t|eeat|readability|content|author|trust/i,
    category: "content",
    impactPoints: 8,
    effort: "quick-win",
    estimatedTime: "20 mins",
    title: "Strengthen E-E-A-T trust signals & topical depth",
    whyItMatters:
      "Google's Helpful Content & E-E-A-T systems reward pages with clear authorship, verifiable proof, FAQs, and 600+ words of original, structured value.",
    buildCurrent: (page) =>
      `Current word count: ${page?.wordCount ?? 0} words`,
    buildRecommended: () =>
      "600–1,200+ words of scannable copy, clear proof/metrics, author/company identity, and FAQ section.",
    buildSteps: () => [
      "Expand thin sections with concrete use cases, comparison points, and step-by-step explanations.",
      "Add visible trust signals: real customer proof, transparent contact/about links, and updated timestamps.",
      "Include a concise FAQ block answering top buyer objections.",
    ],
    proOptimization:
      "Add original statistics, benchmarks, or a named methodology section—AI search engines heavily cite primary-source numbers.",
    buildSnippet: () => null,
    buildVerifyLinks: () => [],
  },
  {
    id: "offpage-authority",
    ruleCode: "OFF-001",
    keywords: /backlink|authority|domain|referring|off-page|pagerank/i,
    category: "offpage",
    impactPoints: 6,
    effort: "engineering",
    estimatedTime: "Ongoing",
    title: "Build high-trust referring domains & brand mentions",
    whyItMatters:
      "Backlinks and unlinked brand mentions across trusted directories, communities, and niche publications remain a top ranking & AI-citation factor.",
    buildCurrent: (_page, finding) =>
      finding?.detail || "Domain authority and referring domain profile can be strengthened.",
    buildRecommended: () =>
      "Consistent brand profiles, niche directory citations, and shareable linkable assets.",
    buildSteps: () => [
      "List your brand with consistent NAP/description on trusted platforms (GitHub, Product Hunt, G2/Capterra, Crunchbase, relevant niche directories).",
      "Publish 1 free interactive tool, benchmark report, or template that naturally earns backlinks.",
      "Monitor brand mentions and convert unlinked mentions into links.",
    ],
    proOptimization:
      "Publish original data studies or embeddable widgets/badges—other sites linking back to your tool compounds domain authority passively.",
    buildSnippet: () => null,
    buildVerifyLinks: () => [],
  },
  {
    id: "mobile-viewport-uiux",
    ruleCode: "UIX-001",
    keywords: /viewport|mobile|contrast|tap target|ui\/ux|above the fold|cta/i,
    category: "uiux",
    impactPoints: 6,
    effort: "quick-win",
    estimatedTime: "10 mins",
    title: "Polish mobile viewport, tap targets & above-the-fold clarity",
    whyItMatters:
      "Google indexes mobile-first. Cramped tap targets, horizontal overflow, or unclear above-the-fold CTAs hurt both engagement metrics and conversions.",
    buildCurrent: (page) =>
      `Viewport meta: ${page?.viewportMeta ?? "Missing"}`,
    buildRecommended: () =>
      '<meta name="viewport" content="width=device-width, initial-scale=1" /> + 44px+ tap targets + clear above-the-fold CTA.',
    buildSteps: () => [
      "Ensure `<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />` is present without disabling zoom.",
      "Ensure buttons and nav links have at least 44×44px touch area and 16px+ readable body text.",
      "Keep your primary headline and CTA visible above the fold on 390px mobile screens.",
    ],
    proOptimization:
      "Test your site on a throttled 4G mobile viewport and ensure zero horizontal scroll (`overflow-x: hidden` only after fixing wide elements).",
    buildSnippet: () =>
      `<meta name="viewport" content="width=device-width, initial-scale=1" />`,
    buildVerifyLinks: () => [],
  },
];

/* ---------- 1,000+ Deterministic SEO Rule Catalog ---------- */

const CORE_RULE_FAMILIES: {
  codePrefix: string;
  family: string;
  category: CategoryKey | "uiux";
  severity: Severity;
  effort: EffortLevel;
  titleBase: string;
  fixSummary: string;
  proTip: string;
}[] = [
  { codePrefix: "TEC", family: "Crawl & Index", category: "technical", severity: "critical", effort: "quick-win", titleBase: "Missing or blocking robots.txt directive", fixSummary: "Allow public routes and declare Sitemap URL in /robots.txt.", proTip: "Explicitly allow AI search crawlers alongside Googlebot." },
  { codePrefix: "TEC", family: "Crawl & Index", category: "technical", severity: "critical", effort: "quick-win", titleBase: "Accidental noindex meta or X-Robots-Tag", fixSummary: "Remove noindex from indexable landing/product pages.", proTip: "Only apply noindex to auth, cart, and internal search pages." },
  { codePrefix: "TEC", family: "Canonicalization", category: "technical", severity: "high", effort: "quick-win", titleBase: "Missing self-referencing canonical link", fixSummary: "Set absolute HTTPS canonical URL in <head>.", proTip: "Strip UTM/tracking parameters from canonical URLs." },
  { codePrefix: "TEC", family: "Canonicalization", category: "technical", severity: "high", effort: "engineering", titleBase: "HTTP/HTTPS or www/apex duplicate split", fixSummary: "Enforce single-hop 301 redirect to canonical host.", proTip: "Enable HSTS preload for instant HTTPS upgrade." },
  { codePrefix: "TEC", family: "Sitemaps", category: "technical", severity: "high", effort: "quick-win", titleBase: "Missing or unreachable XML sitemap", fixSummary: "Generate /sitemap.xml returning HTTP 200 and submit in Search Console.", proTip: "Keep accurate <lastmod> timestamps on updated URLs." },
  { codePrefix: "TEC", family: "Redirects", category: "technical", severity: "medium", effort: "engineering", titleBase: "Multi-hop redirect chain detected", fixSummary: "Point redirects directly to final destination (max 1 hop).", proTip: "Update internal links so they never hit a redirect." },
  { codePrefix: "TEC", family: "Links", category: "technical", severity: "high", effort: "quick-win", titleBase: "Broken internal/external links (4xx/5xx)", fixSummary: "Fix or 301-redirect dead URLs and remove broken anchors.", proTip: "Run automated link checks in CI before every deploy." },
  { codePrefix: "TEC", family: "International", category: "technical", severity: "medium", effort: "engineering", titleBase: "Missing or asymmetric hreflang tags", fixSummary: "Add reciprocal hreflang + x-default annotations.", proTip: "Match hreflang URLs exactly to canonical URLs." },
  { codePrefix: "TEC", family: "Security", category: "technical", severity: "medium", effort: "engineering", titleBase: "Mixed content or missing security headers", fixSummary: "Serve all assets over HTTPS with CSP and X-Content-Type-Options.", proTip: "Enable HTTP/3 and TLS 1.3 at the edge." },
  { codePrefix: "ONP", family: "Title Tags", category: "onpage", severity: "critical", effort: "quick-win", titleBase: "Missing, duplicate, or truncated <title>", fixSummary: "Write unique 50–60 char title with primary keyword first.", proTip: "Add a specific year, metric, or differentiator to boost CTR." },
  { codePrefix: "ONP", family: "Meta Tags", category: "onpage", severity: "high", effort: "quick-win", titleBase: "Missing or oversized meta description", fixSummary: "Craft 120–155 char benefit-driven meta description.", proTip: "Include natural synonyms that Google bolds in SERPs." },
  { codePrefix: "ONP", family: "Headings", category: "onpage", severity: "high", effort: "quick-win", titleBase: "Missing or multiple <h1> elements", fixSummary: "Use exactly one <h1> for the primary page headline.", proTip: "Frame H2s as exact user questions for AI snippet capture." },
  { codePrefix: "ONP", family: "Headings", category: "onpage", severity: "medium", effort: "quick-win", titleBase: "Skipped heading hierarchy (H1 → H4)", fixSummary: "Order headings sequentially H1 → H2 → H3.", proTip: "Use CSS classes for styling instead of skipping heading levels." },
  { codePrefix: "ONP", family: "Images", category: "onpage", severity: "medium", effort: "quick-win", titleBase: "Images missing descriptive alt attribute", fixSummary: "Add concise, keyword-relevant alt text to informative images.", proTip: "Use descriptive kebab-case filenames before uploading." },
  { codePrefix: "ONP", family: "Social Meta", category: "onpage", severity: "low", effort: "quick-win", titleBase: "Incomplete OpenGraph / Twitter Card tags", fixSummary: "Set og:title, og:description, og:image (1200×630), twitter:card.", proTip: "Design og:image with high-contrast text & brand mark." },
  { codePrefix: "ONP", family: "URL Structure", category: "onpage", severity: "medium", effort: "quick-win", titleBase: "Non-descriptive or parameterized URL slug", fixSummary: "Use clean, lowercase, hyphen-separated keyword slugs.", proTip: "Keep URLs under 3–4 path segments." },
  { codePrefix: "ONP", family: "Internal Linking", category: "onpage", severity: "medium", effort: "quick-win", titleBase: "Orphan page or weak internal anchor text", fixSummary: "Add 3–5 contextual internal links with descriptive anchors.", proTip: "Link from top-performing pages to priority money pages." },
  { codePrefix: "PRF", family: "LCP", category: "performance", severity: "critical", effort: "engineering", titleBase: "Slow Largest Contentful Paint (> 2.5s)", fixSummary: "Preload hero image/font and eliminate render-blocking CSS/JS.", proTip: "Serve hero media in AVIF/WebP via edge CDN." },
  { codePrefix: "PRF", family: "INP", category: "performance", severity: "high", effort: "engineering", titleBase: "High Interaction to Next Paint (> 200ms)", fixSummary: "Defer third-party scripts and break up long main-thread tasks.", proTip: "Lazy-load non-critical widgets below the fold." },
  { codePrefix: "PRF", family: "CLS", category: "performance", severity: "high", effort: "quick-win", titleBase: "Cumulative Layout Shift (> 0.1)", fixSummary: "Set explicit width/height or aspect-ratio on images and embeds.", proTip: "Reserve skeleton height for dynamic banners and fonts." },
  { codePrefix: "PRF", family: "Asset Bloat", category: "performance", severity: "medium", effort: "engineering", titleBase: "Oversized JS/CSS bundles or unoptimized PNGs", fixSummary: "Minify, tree-shake, and compress images to WebP/AVIF.", proTip: "Enable Brotli compression and immutable cache headers." },
  { codePrefix: "PRF", family: "Server TTFB", category: "performance", severity: "medium", effort: "engineering", titleBase: "Slow Time to First Byte (> 600ms)", fixSummary: "Add edge caching / CDN and optimize slow database queries.", proTip: "Use stale-while-revalidate caching for public pages." },
  { codePrefix: "CNT", family: "Content Depth", category: "content", severity: "high", effort: "quick-win", titleBase: "Thin page copy (< 300 words)", fixSummary: "Expand with clear use cases, comparisons, and proof.", proTip: "Target 600–1,200 well-structured words for core pages." },
  { codePrefix: "CNT", family: "E-E-A-T", category: "content", severity: "high", effort: "quick-win", titleBase: "Weak trust, author, or evidence signals", fixSummary: "Add verifiable metrics, author/company bio, and contact info.", proTip: "Publish original benchmarks that AI models love to cite." },
  { codePrefix: "CNT", family: "Readability", category: "content", severity: "medium", effort: "quick-win", titleBase: "Dense wall of text without scannable blocks", fixSummary: "Break copy into short paragraphs, bullet lists, and tables.", proTip: "Add a TL;DR summary box near the top of long guides." },
  { codePrefix: "CNT", family: "Freshness", category: "content", severity: "low", effort: "quick-win", titleBase: "Outdated dates or stale product references", fixSummary: "Refresh statistics, screenshots, and visible updated date.", proTip: "Audit top 10 landing pages every quarter." },
  { codePrefix: "AIR", family: "Structured Data", category: "ai_readiness", severity: "critical", effort: "quick-win", titleBase: "Missing JSON-LD Organization / WebSite schema", fixSummary: "Embed valid Schema.org JSON-LD graph in <head>.", proTip: "Link official social profiles via sameAs array." },
  { codePrefix: "AIR", family: "AI Crawlers", category: "ai_readiness", severity: "critical", effort: "quick-win", titleBase: "AI search bots blocked or unconfigured", fixSummary: "Allow GPTBot, ClaudeBot, PerplexityBot, Google-Extended.", proTip: "Monitor server logs to verify AI bot crawl frequency." },
  { codePrefix: "AIR", family: "LLM Context", category: "ai_readiness", severity: "high", effort: "quick-win", titleBase: "Missing /llms.txt machine-readable summary", fixSummary: "Publish /llms.txt with concise markdown facts & links.", proTip: "Include pricing, ideal customer, and key docs URLs." },
  { codePrefix: "AIR", family: "Entity Clarity", category: "ai_readiness", severity: "medium", effort: "quick-win", titleBase: "Key facts trapped in images or client-only JS", fixSummary: "Render core value prop, pricing, and FAQs in semantic SSR HTML.", proTip: "Use FAQPage schema for high-intent comparison queries." },
  { codePrefix: "OFF", family: "Authority", category: "offpage", severity: "high", effort: "engineering", titleBase: "Low referring domain diversity", fixSummary: "Earn links via directories, partnerships, and free tools.", proTip: "Create embeddable badges or calculators for passive links." },
  { codePrefix: "OFF", family: "Brand Mentions", category: "offpage", severity: "medium", effort: "quick-win", titleBase: "Inconsistent brand entity across external profiles", fixSummary: "Unify brand name, tagline, and URL across major platforms.", proTip: "Respond to industry threads where buyers ask for tools." },
  { codePrefix: "UIX", family: "Mobile UX", category: "uiux", severity: "high", effort: "quick-win", titleBase: "Missing mobile viewport or horizontal overflow", fixSummary: "Set width=device-width, initial-scale=1 and fix wide containers.", proTip: "Test on 390px mobile viewport before publishing." },
  { codePrefix: "UIX", family: "Accessibility", category: "uiux", severity: "medium", effort: "quick-win", titleBase: "Low text contrast or undersized tap targets", fixSummary: "Ensure 4.5:1 contrast ratio and ≥44px interactive buttons.", proTip: "Run keyboard tab-order check across hero & nav." },
  { codePrefix: "UIX", family: "Conversion", category: "uiux", severity: "medium", effort: "quick-win", titleBase: "Unclear above-the-fold CTA or value proposition", fixSummary: "Place primary headline + action button clearly in first screen.", proTip: "Pair CTA with 1 concrete proof line (e.g. 'Free in 60s')." },
  { codePrefix: "UIX", family: "Forms", category: "uiux", severity: "low", effort: "quick-win", titleBase: "Missing input labels or unclear validation errors", fixSummary: "Associate <label> elements and show inline error guidance.", proTip: "Support Enter-key submit and clear loading states." },
];

const PLATFORM_CONTEXTS = [
  "Next.js / React App",
  "WordPress Site",
  "Shopify Storefront",
  "SaaS Homepage",
  "Pricing Page",
  "Product Landing Page",
  "Blog / Editorial Article",
  "Documentation Hub",
  "E-commerce Category Page",
  "Local Business Page",
  "Webflow Site",
  "Custom HTML / Static Site",
  "SPA / Client-Rendered Route",
  "Comparison / Alternative Page",
  "API / Developer Portal",
  "Portfolio / Agency Site",
  "Marketplace Listing",
  "Checkout / Funnel Page",
  "Help Center / FAQ",
  "Changelog / Release Notes",
  "Mobile Viewport (390px)",
  "Desktop Viewport (1440px)",
  "International / Multi-Region",
  "High-Traffic Campaign URL",
  "Cloudflare / Edge Proxy",
  "Nginx / Reverse Proxy",
  "Vercel / Serverless Host",
  "Subdomain Microsite",
  "News / Press Release",
  "Directory / Profile Page",
];

/**
 * Deterministic 1,080-rule SEO & AI-Readiness playbook catalog (36 families × 30 contexts),
 * requiring zero external AI API calls.
 */
export const SEO_PLAYBOOK_CATALOG: CatalogEntry[] = CORE_RULE_FAMILIES.flatMap(
  (fam, famIdx) =>
    PLATFORM_CONTEXTS.map((ctx, ctxIdx) => ({
      code: `${fam.codePrefix}-${String(famIdx * PLATFORM_CONTEXTS.length + ctxIdx + 1).padStart(4, "0")}`,
      family: fam.family,
      context: ctx,
      category: fam.category,
      severity: fam.severity,
      title: `${fam.titleBase} (${ctx})`,
      fixSummary: `${fam.fixSummary} Applied for ${ctx}.`,
      proTip: fam.proTip,
      effort: fam.effort,
    })),
);

export const SOLUTION_CATALOG_COUNT = SEO_PLAYBOOK_CATALOG.length;

function matchPlaybookForFinding(finding: Finding): PlaybookTemplate | null {
  const haystack = `${finding.issue} ${finding.detail} ${finding.recommendation}`;
  for (const pb of PLAYBOOKS) {
    if (pb.keywords.test(haystack)) return pb;
  }
  return null;
}

function buildGenericSolution(
  finding: Finding,
  index: number,
  category: CategoryKey | "uiux",
  page: PageSnapshot | null,
  url: string,
  host: string,
): MatchedSolution {
  const severityPoints: Record<Severity, number> = {
    critical: 8,
    high: 6,
    medium: 4,
    low: 2,
  };
  return {
    id: `finding-${category}-${index}`,
    ruleCode: `${category.slice(0, 3).toUpperCase()}-${String(index + 10).padStart(3, "0")}`,
    title: finding.issue,
    category,
    severity: finding.severity,
    impactPoints: severityPoints[finding.severity],
    effort: finding.severity === "critical" ? "engineering" : "quick-win",
    estimatedTime: finding.severity === "low" ? "5 mins" : "10 mins",
    whyItMatters: finding.detail,
    currentCode: page?.url ? `Detected on ${page.url}` : `Detected on ${host}`,
    recommendedCode: finding.recommendation,
    steps: [
      finding.recommendation,
      `Verify the change live on ${url} and re-inspect in Google Search Console.`,
    ],
    proOptimization:
      "After resolving this issue, benchmark against your top-3 SERP competitors to ensure your implementation is cleaner and faster.",
    copySnippet: null,
    verifyLinks: [
      {
        label: "PageSpeed Insights",
        href: `https://pagespeed.web.dev/analysis?url=${encode(url)}`,
      },
    ],
  };
}

export function matchSolutionsForReport(
  report: FinalReport,
  page: PageSnapshot | null,
  uiux: CategoryAnalysis | null,
): MatchedSolution[] {
  const url = page?.url || report.meta.url;
  const host = safeHost(url);
  const seenPlaybookIds = new Set<string>();
  const solutions: MatchedSolution[] = [];

  const categories: { key: CategoryKey | "uiux"; findings: Finding[] }[] = [
    ...(Object.keys(report.category_scores) as CategoryKey[]).map((key) => ({
      key,
      findings: report.category_scores[key].findings,
    })),
    ...(uiux ? [{ key: "uiux" as const, findings: uiux.findings }] : []),
  ];

  for (const { key, findings } of categories) {
    findings.forEach((finding, idx) => {
      const pb = matchPlaybookForFinding(finding);
      if (pb) {
        if (seenPlaybookIds.has(pb.id)) return;
        seenPlaybookIds.add(pb.id);
        solutions.push({
          id: pb.id,
          ruleCode: pb.ruleCode,
          title: pb.title,
          category: key,
          severity: finding.severity,
          impactPoints: pb.impactPoints,
          effort: pb.effort,
          estimatedTime: pb.estimatedTime,
          whyItMatters: `${pb.whyItMatters} (${finding.detail})`,
          currentCode: pb.buildCurrent(page, finding),
          recommendedCode: pb.buildRecommended(page, host),
          steps: pb.buildSteps(url, host),
          proOptimization: pb.proOptimization,
          copySnippet: pb.buildSnippet(page, url, host),
          verifyLinks: pb.buildVerifyLinks(url),
        });
      } else {
        solutions.push(buildGenericSolution(finding, idx, key, page, url, host));
      }
    });
  }

  const directChecks: { condition: boolean; playbookId: string; severity: Severity }[] = [
    {
      condition: !page?.ogTags?.["og:image"] || !page?.ogTags?.["og:title"],
      playbookId: "open-graph",
      severity: "medium",
    },
    {
      condition: (page?.jsonLdCount ?? 0) === 0,
      playbookId: "structured-data",
      severity: "high",
    },
    {
      condition: !page?.robotsTxt,
      playbookId: "ai-bots-llms",
      severity: "high",
    },
    {
      condition:
        (page?.images ?? []).some((img) => !img.alt || img.alt.trim() === ""),
      playbookId: "image-alt-bloat",
      severity: "medium",
    },
  ];

  for (const check of directChecks) {
    if (!check.condition || seenPlaybookIds.has(check.playbookId)) continue;
    const pb = PLAYBOOKS.find((p) => p.id === check.playbookId);
    if (!pb) continue;
    seenPlaybookIds.add(pb.id);
    solutions.push({
      id: pb.id,
      ruleCode: pb.ruleCode,
      title: pb.title,
      category: pb.category,
      severity: check.severity,
      impactPoints: pb.impactPoints,
      effort: pb.effort,
      estimatedTime: pb.estimatedTime,
      whyItMatters: pb.whyItMatters,
      currentCode: pb.buildCurrent(page),
      recommendedCode: pb.buildRecommended(page, host),
      steps: pb.buildSteps(url, host),
      proOptimization: pb.proOptimization,
      copySnippet: pb.buildSnippet(page, url, host),
      verifyLinks: pb.buildVerifyLinks(url),
    });
  }

  const order: Record<Severity, number> = {
    critical: 0,
    high: 1,
    medium: 2,
    low: 3,
  };
  return solutions.sort(
    (a, b) => order[a.severity] - order[b.severity] || b.impactPoints - a.impactPoints,
  );
}

export function analyzeAiBots(robotsTxt: string | null | undefined): AiBotStatus[] {
  const bots = [
    { bot: "GPTBot", company: "OpenAI / ChatGPT" },
    { bot: "OAI-SearchBot", company: "ChatGPT Search" },
    { bot: "ClaudeBot", company: "Anthropic Claude" },
    { bot: "PerplexityBot", company: "Perplexity AI" },
    { bot: "Google-Extended", company: "Google Gemini / AI Overviews" },
  ];

  if (!robotsTxt || robotsTxt.trim() === "") {
    return bots.map((b) => ({
      ...b,
      allowed: true,
      reason: "No robots.txt disallow rules detected (open by default, but explicit Allow recommended).",
    }));
  }

  const lines = robotsTxt.split(/\r?\n/).map((l) => l.trim());
  return bots.map((b) => {
    let activeAgent = "";
    let blocked = false;
    for (const raw of lines) {
      const line = (raw.split("#")[0] ?? "").trim();
      if (!line) continue;
      const uaMatch = /^user-agent:\s*(.+)$/i.exec(line);
      if (uaMatch) {
        activeAgent = (uaMatch[1] ?? "").trim().toLowerCase();
        continue;
      }
      const disallowMatch = /^disallow:\s*(.*)$/i.exec(line);
      if (
        disallowMatch &&
        (activeAgent === b.bot.toLowerCase() || activeAgent === "*") &&
        (disallowMatch[1] ?? "").trim() === "/"
      ) {
        blocked = true;
      }
      const allowMatch = /^allow:\s*(.*)$/i.exec(line);
      if (
        allowMatch &&
        activeAgent === b.bot.toLowerCase() &&
        (allowMatch[1] ?? "").trim() === "/"
      ) {
        blocked = false;
      }
    }
    return {
      ...b,
      allowed: !blocked,
      reason: blocked
        ? `Blocked by "Disallow: /" in robots.txt`
        : "Allowed to crawl and index",
    };
  });
}

export function estimateVisibilityLeak(
  report: FinalReport,
  page: PageSnapshot | null,
): number {
  const scoreGap = Math.max(0, 100 - report.overall_score);
  let extra = 0;
  if ((page?.jsonLdCount ?? 0) === 0) extra += 6;
  if (!page?.hasSitemap) extra += 4;
  if (!page?.canonical) extra += 4;
  return Math.min(92, Math.max(4, Math.round(scoreGap * 0.72 + extra)));
}

export function buildFixPack(page: PageSnapshot | null, url: string) {
  const host = safeHost(url);
  const title = page?.title || `${host} — Official Website`;
  const description =
    page?.metaDescription ||
    `${host} helps you achieve faster, verifiable results. Explore features, pricing, and guides.`;

  return {
    headTags: [
      `<title>${title.slice(0, 60)}</title>`,
      `<meta name="description" content="${description.slice(0, 155)}" />`,
      `<link rel="canonical" href="${url}" />`,
      `<meta property="og:title" content="${title.slice(0, 60)}" />`,
      `<meta property="og:description" content="${description.slice(0, 155)}" />`,
      `<meta property="og:url" content="${url}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
    ].join("\n"),
    jsonLd: JSON.stringify(
      {
        "@context": "https://schema.org",
        "@type": "Organization",
        name: host,
        url,
        description,
      },
      null,
      2,
    ),
    robotsTxt: [
      "User-agent: *",
      "Allow: /",
      "",
      "User-agent: GPTBot",
      "Allow: /",
      "",
      "User-agent: ClaudeBot",
      "Allow: /",
      "",
      "User-agent: PerplexityBot",
      "Allow: /",
      "",
      `Sitemap: ${new URL(url).origin}/sitemap.xml`,
    ].join("\n"),
    llmsTxt: [
      `# ${host}`,
      `> ${description}`,
      "",
      `- Canonical URL: ${url}`,
      `- Sitemap: ${new URL(url).origin}/sitemap.xml`,
    ].join("\n"),
  };
}
