import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

/**
 * Shareable "Rostify Verified Score" badge. Query params carry the snapshot
 * so the badge stays truthful even after the report's score is updated:
 *   /badge?score=78&grade=C&host=example.com
 */
export function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const score = clampScore(Number(params.get("score") ?? "0"));
  const gradeParam = (params.get("grade") ?? "").trim().slice(0, 2).toUpperCase();
  const grade =
    gradeParam !== "" && ["A+", "A", "B", "C", "D", "F"].includes(gradeParam)
      ? gradeParam
      : score >= 90
        ? "A+"
        : score >= 80
          ? "A"
          : score >= 70
            ? "B"
            : score >= 60
              ? "C"
              : score >= 40
                ? "D"
                : "F";
  const host = escapeXml((params.get("host") ?? "website").trim().slice(0, 32) || "website");
  const accent =
    score >= 80 ? "#10b981" : score >= 60 ? "#f59e0b" : "#ef4444";
  const circumference = 2 * Math.PI * 20;
  const dash = (score / 100) * circumference;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="440" height="104" viewBox="0 0 440 104" role="img" aria-label="Rostify Verified Score ${score} out of 100, grade ${grade}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#17171a"/>
      <stop offset="1" stop-color="#101012"/>
    </linearGradient>
  </defs>
  <rect x="1" y="1" width="438" height="102" rx="18" fill="url(#bg)" stroke="#2c2c32" stroke-width="2"/>
  <circle cx="56" cy="52" r="34" fill="#0c0c0e" stroke="#2c2c32" stroke-width="7"/>
  <circle cx="56" cy="52" r="20" fill="none" stroke="#2a2a30" stroke-width="5"/>
  <circle cx="56" cy="52" r="20" fill="none" stroke="${accent}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${dash.toFixed(2)} ${(circumference - dash).toFixed(2)}" transform="rotate(-90 56 52)"/>
  <text x="56" y="58" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="19" font-weight="700" fill="#f4f4f5">${score}</text>
  <text x="106" y="34" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="700" letter-spacing="1.6" fill="#f97316">ROSTIFY VERIFIED SCORE</text>
  <text x="106" y="59" font-family="Arial, Helvetica, sans-serif" font-size="20" font-weight="700" fill="#f4f4f5">${host}</text>
  <text x="106" y="81" font-family="Arial, Helvetica, sans-serif" font-size="12" fill="#a1a1aa">Grade ${grade} · Verified by live crawl</text>
  <rect x="366" y="24" width="54" height="56" rx="12" fill="${accent}" fill-opacity="0.14" stroke="${accent}" stroke-opacity="0.4"/>
  <text x="393" y="60" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="800" fill="${accent}">${grade}</text>
</svg>`;

  return new Response(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
