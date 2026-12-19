import { z } from "zod";

/* ---------- Enums ---------- */

export const AuditStatusSchema = z.enum([
  "pending",
  "running",
  "completed",
  "failed",
]);

export const AuditStepSchema = z.enum([
  "crawl_target",
  "niche",
  "technical",
  "ai_readiness",
  "performance",
  "competitor",
  "crawl_competitors",
  "onpage",
  "content",
  "offpage",
  "vision",
  "synthesize",
  "pdf",
]);

export const SeveritySchema = z.enum(["critical", "high", "medium", "low"]);

export const GradeSchema = z.enum(["A+", "A", "B", "C", "D", "F"]);

/* ---------- Crawl ---------- */

export const CrawledImageSchema = z.object({
  src: z.string(),
  alt: z.string().nullable(),
});

export const CrawledImageEvidenceSchema = z.object({
  src: z.string(),
  alt: z.string().nullable(),
  bytes: z.number().nullable().optional(),
  width: z.number().nullable().optional(),
  height: z.number().nullable().optional(),
  hasDimensions: z.boolean().optional(),
});

export const CrawledLinkEvidenceSchema = z.object({
  href: z.string(),
  kind: z.enum(["internal", "external"]),
  status: z.number().nullable().optional(),
  broken: z.boolean().optional(),
  text: z.string().optional(),
});

export const CrawledHeadingSchema = z.object({
  level: z.number().int(),
  text: z.string(),
});

export const CrawlDataSchema = z.object({
  url: z.string(),
  finalUrl: z.string(),
  statusCode: z.number(),
  isHttps: z.boolean(),
  redirectCount: z.number(),

  title: z.string(),
  metaDescription: z.string(),
  metaRobots: z.string().nullable(),
  canonical: z.string().nullable(),
  viewportMeta: z.string().nullable(),
  hreflang: z.array(z.string()),
  ogTags: z.record(z.string()),

  h1: z.array(z.string()),
  h2: z.array(z.string()),
  h3: z.array(z.string()),

  bodyText: z.string(),
  wordCount: z.number(),
  images: z.array(CrawledImageSchema),
  internalLinks: z.array(z.string()),
  externalLinks: z.array(z.string()),

  jsonLd: z.array(z.unknown()),
  microdata: z.boolean(),
  metaRefresh: z.boolean(),

  robotsTxt: z.string().nullable(),
  sitemapXml: z.string().nullable(),

  screenshotDesktopUrl: z.string(),
  screenshotMobileUrl: z.string(),

  crawledAt: z.string(),
  crawlDurationMs: z.number(),

  // Optional crawl evidence (additive; older stored rows remain valid).
  ttfbMs: z.number().nullable().optional(),
  htmlBytes: z.number().nullable().optional(),
  jsBytes: z.number().nullable().optional(),
  cssBytes: z.number().nullable().optional(),
  imageBytes: z.number().nullable().optional(),
  totalTransferBytes: z.number().nullable().optional(),
  requestCount: z.number().nullable().optional(),
  sslExpiresAt: z.string().nullable().optional(),
  sslIssuer: z.string().nullable().optional(),
  redirectChain: z.array(z.string()).optional(),
  headings: z.array(CrawledHeadingSchema).optional(),
  faviconUrl: z.string().nullable().optional(),
  heavyImages: z.array(CrawledImageEvidenceSchema).optional(),
  links: z.array(CrawledLinkEvidenceSchema).optional(),
});

/* ---------- Analysis ---------- */

export const FindingSchema = z.object({
  severity: SeveritySchema,
  category: z.string(),
  issue: z.string(),
  detail: z.string(),
  recommendation: z.string(),
  evidence: z.record(z.unknown()).optional(),
});

export const CategoryAnalysisSchema = z.object({
  score: z.number(),
  findings: z.array(FindingSchema),
  summary: z.string(),
  metrics: z.record(z.unknown()),
});

/* ---------- Pipeline inputs ---------- */

export const NicheSchema = z.object({
  category: z.string(),
  location: z.string(),
  keywords: z.array(z.string()),
});

export const KeywordSuggestionSchema = z.object({
  keyword: z.string(),
  volume: z.number().nullable(),
  cpc: z.number().nullable(),
  overlap: z.number().nullable(),
});

export const KeywordMetricSchema = z.object({
  keyword: z.string(),
  volume: z.number().nullable(),
  cpc: z.number().nullable(),
  competition: z.number().nullable(),
  similar: z.array(KeywordSuggestionSchema).default([]),
});

export const KeywordResearchSchema = z.object({
  country: z.string(),
  keywords: z.array(KeywordMetricSchema),
  error: z.enum(["rate_limited", "unavailable"]).nullable().default(null),
});

export const CompetitorSchema = z.object({
  url: z.string(),
  title: z.string(),
  snippet: z.string(),
  da: z.number().nullable(),
});

/* ---------- Report ---------- */

export const CategoryKeySchema = z.enum([
  "technical",
  "onpage",
  "content",
  "performance",
  "offpage",
  "ai_readiness",
]);

export const FinalReportSchema = z.object({
  overall_score: z.number(),
  grade: GradeSchema,
  category_scores: z.record(CategoryKeySchema, CategoryAnalysisSchema),
  executive_summary: z.string(),
  top_priorities: z.array(
    z.object({
      title: z.string(),
      category: z.string(),
      why: z.string(),
    }),
  ),
  competitors: z.array(
    z.object({
      url: z.string(),
      title: z.string(),
      da: z.number().nullable(),
    }),
  ),
  keywords: KeywordResearchSchema.nullable().default(null),
  screenshots: z.object({
    target: z.object({ desktop: z.string(), mobile: z.string() }),
    competitors: z.array(z.object({ url: z.string(), mobile: z.string() })),
  }),
  meta: z.object({
    url: z.string(),
    audited_at: z.string(),
    duration_ms: z.number(),
  }),
});

/* ---------- Persistence ---------- */

export const CrawlBundleSchema = z.object({
  target: CrawlDataSchema,
  competitors: z.array(CrawlDataSchema),
});

/** PocketBase record ids are short alphanumeric strings, not UUIDs. */
export const AuditIdSchema = z.string().regex(/^[A-Za-z0-9]{1,64}$/);

export const AuditRowSchema = z.object({
  id: AuditIdSchema,
  status: AuditStatusSchema,
  current_step: AuditStepSchema.nullable(),
  target_url: z.string(),
  niche: NicheSchema.nullable(),
  keyword_research: KeywordResearchSchema.nullable(),
  competitors: z.array(CompetitorSchema).nullable(),
  crawl_data: CrawlBundleSchema.nullable(),
  technical_analysis: CategoryAnalysisSchema.nullable(),
  onpage_analysis: CategoryAnalysisSchema.nullable(),
  content_analysis: CategoryAnalysisSchema.nullable(),
  performance_analysis: CategoryAnalysisSchema.nullable(),
  offpage_analysis: CategoryAnalysisSchema.nullable(),
  ai_readiness_analysis: CategoryAnalysisSchema.nullable(),
  uiux_analysis: CategoryAnalysisSchema.nullable(),
  final_report: FinalReportSchema.nullable(),
  pdf_url: z.string().nullable(),
  error_message: z.string().nullable(),
  created_at: z.string(),
  completed_at: z.string().nullable(),
});

/* ---------- API ---------- */

export const CreateAuditRequestSchema = z.object({
  url: z.string().url(),
});

export const CreateAuditResponseSchema = z.object({
  auditId: AuditIdSchema,
  status: AuditStatusSchema,
});

export const PageSnapshotSchema = z.object({
  url: z.string(),
  title: z.string(),
  metaDescription: z.string(),
  h1: z.array(z.string()),
  h2: z.array(z.string()),
  wordCount: z.number().int().min(0),
  statusCode: z.number().int().min(0),

  isHttps: z.boolean().optional(),
  redirectCount: z.number().int().optional(),
  canonical: z.string().nullable().optional(),
  metaRobots: z.string().nullable().optional(),
  viewportMeta: z.string().nullable().optional(),
  ogTags: z.record(z.string()).optional(),
  h3: z.array(z.string()).optional(),
  images: z.array(CrawledImageSchema).optional(),
  internalLinkCount: z.number().int().optional(),
  externalLinkCount: z.number().int().optional(),
  jsonLdCount: z.number().int().optional(),
  robotsTxt: z.string().nullable().optional(),
  hasSitemap: z.boolean().optional(),
  crawlDurationMs: z.number().optional(),
  screenshotDesktopUrl: z.string().optional(),
  screenshotMobileUrl: z.string().optional(),
  ttfbMs: z.number().nullable().optional(),
  htmlBytes: z.number().nullable().optional(),
  jsBytes: z.number().nullable().optional(),
  cssBytes: z.number().nullable().optional(),
  imageBytes: z.number().nullable().optional(),
  totalTransferBytes: z.number().nullable().optional(),
  requestCount: z.number().nullable().optional(),
  sslExpiresAt: z.string().nullable().optional(),
  sslIssuer: z.string().nullable().optional(),
  redirectChain: z.array(z.string()).optional(),
  headings: z.array(CrawledHeadingSchema).optional(),
  faviconUrl: z.string().nullable().optional(),
  heavyImages: z.array(CrawledImageEvidenceSchema).optional(),
  links: z.array(CrawledLinkEvidenceSchema).optional(),
});

export const AuditPollResponseSchema = z.object({
  id: AuditIdSchema,
  status: AuditStatusSchema,
  currentStep: AuditStepSchema.nullable(),
  targetUrl: z.string(),
  result: FinalReportSchema.nullable(),
  error: z.string().nullable(),
  uiux: CategoryAnalysisSchema.nullable(),
  pdfUrl: z.string().nullable(),
  page: PageSnapshotSchema.nullable(),
});

export const HealthResponseSchema = z.object({
  ok: z.literal(true),
  timestamp: z.string(),
});
