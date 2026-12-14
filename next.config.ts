import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { readFileSync } from "node:fs";
import path from "node:path";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/**
 * Firm slugs with a live profile (data/firms.json, the same roster the
 * sitemap firms shard lists). Used to build redirect regexes so a removed
 * firm's compare URLs only point at profiles that exist.
 */
const LIVE_FIRM_SLUGS: string[] = (
  JSON.parse(
    readFileSync(path.join(process.cwd(), "data/firms.json"), "utf8"),
  ) as Array<{ slug: string }>
)
  .map((firm) => firm.slug)
  .filter((slug) => slug !== "myfundedfx" && /^[a-z0-9-]+$/.test(slug));
const LIVE_FIRM_PATTERN = LIVE_FIRM_SLUGS.join("|");

/**
 * Atlas Funded was never a listed firm here (not in data/firms.json or
 * data/closed_firms.json, and still trading), but old /compare/atlas-funded-*
 * URLs collect search impressions and 404. Send each to the other firm's
 * profile when that firm is live, otherwise to the compare hub.
 */
function removedFirmCompareRedirects(removed: string) {
  const prefixes: Array<{ source: string; destination: string }> = [
    { source: "", destination: "" },
    { source: "/en", destination: "" },
    { source: "/:locale(es|cn|tw|th|vi|pt)", destination: "/:locale" },
  ];
  return prefixes.flatMap(({ source, destination }) => [
    {
      source: `${source}/compare/${removed}-vs-:other(${LIVE_FIRM_PATTERN})`,
      destination: `${destination}/firm/:other`,
      permanent: true,
    },
    {
      source: `${source}/compare/:other(${LIVE_FIRM_PATTERN})-vs-${removed}`,
      destination: `${destination}/firm/:other`,
      permanent: true,
    },
    {
      source: `${source}/compare/${removed}-vs-:rest`,
      destination: `${destination}/compare`,
      permanent: true,
    },
    {
      source: `${source}/compare/:rest(.+)-vs-${removed}`,
      destination: `${destination}/compare`,
      permanent: true,
    },
  ]);
}

const nextConfig: NextConfig = {
  // ISR / 按需静态化时 serverless 函数必须带上 JSON，否则 readdir 会失败。
  outputFileTracingIncludes: {
    "/*": [
      "./data/firms/**/*.json",
      "./data/firms.json",
      "./data/news/**/*.json",
      "./data/closed_firms.json",
      "./data/faqs.json",
    ],
  },
  outputFileTracingExcludes: {
    "/*": [
      "./data/_firms_backup/**/*",
      "./data/telegram_queue.json",
      "./scripts/**/*",
    ],
  },
  async rewrites() {
    return [
      {
        source: "/sitemap.xml",
        destination: "/api/sitemap-index",
      },
    ];
  },
  async headers() {
    const sitemapCache = [
      {
        key: "Cache-Control",
        value: "public, s-maxage=21600, stale-while-revalidate=86400",
      },
    ];
    return [
      { source: "/sitemap.xml", headers: sitemapCache },
      { source: "/sitemap/:id.xml", headers: sitemapCache },
    ];
  },
    async redirects() {
    return [
      // Apex → www (www is the canonical host everywhere: sitemap, hreflang, JSON-LD).
      {
        source: "/:path*",
        has: [{ type: "host" as const, value: "propfxlab.com" }],
        destination: "https://www.propfxlab.com/:path*",
        permanent: true,
      },
      ...removedFirmCompareRedirects("atlas-funded"),
      // MyFundedFX (→ SeacrestFunded → Seacrest Markets) is closed: no firm
      // profile, but it is listed on /defunct (data/closed_firms.json). Send the
      // old profile URL to its Boneyard card instead of the homepage (soft 404).
      {
        source: "/firm/myfundedfx",
        destination: "/defunct#myfundedfx",
        permanent: true,
      },
      {
        source: "/en/firm/myfundedfx",
        destination: "/defunct#myfundedfx",
        permanent: true,
      },
      {
        source: "/:locale(es|cn|tw|th|vi|pt)/firm/myfundedfx",
        destination: "/:locale/defunct#myfundedfx",
        permanent: true,
      },
      // Bare /firm has no index page; homepage marketplace is the live list.
      {
        source: "/firm",
        destination: "/",
        permanent: true,
      },
      {
        source: "/:locale(en|es|cn|tw|th|vi|pt)/firm",
        destination: "/:locale",
        permanent: true,
      },
      // Bare /out has no index; affiliate hops live at /out/[slug] only.
      {
        source: "/out",
        destination: "/",
        permanent: true,
      },
      {
        source: "/:locale(en|es|cn|tw|th|vi|pt)/out",
        destination: "/:locale",
        permanent: true,
      },
      // FAQ JSON-LD historically pointed at /firm/:slug/faq/:faqSlug but no
      // route exists. Send them to the firm-page accordion (#faq-:slug).
      {
        source: "/firm/:slug/faq/:faqSlug",
        destination: "/firm/:slug#faq-:faqSlug",
        permanent: true,
      },
      {
        source: "/:locale(en|es|cn|tw|th|vi|pt)/firm/:slug/faq/:faqSlug",
        destination: "/:locale/firm/:slug#faq-:faqSlug",
        permanent: true,
      },
      // Legacy /firms/... FAQ paths: one hop to the same hash, so we do not
      // rely on /firms/:path* then /firm/:slug/faq/:faqSlug.
      {
        source: "/firms/:slug/faq/:faqSlug",
        destination: "/firm/:slug#faq-:faqSlug",
        permanent: true,
      },
      {
        source: "/:locale(en|es|cn|tw|th|vi|pt)/firms/:slug/faq/:faqSlug",
        destination: "/:locale/firm/:slug#faq-:faqSlug",
        permanent: true,
      },
      // Legacy FAQ schema paths used /firms/...; live routes are /firm/...
      {
        source: "/firms/:path*",
        destination: "/firm/:path*",
        permanent: true,
      },
      {
        source: "/:locale(en|es|cn|tw|th|vi|pt)/firms/:path*",
        destination: "/:locale/firm/:path*",
        permanent: true,
      },
    ];
  },
  // Logo 来自各平台官网（多为 favicon.ico）；unoptimized 跳过优化器，
  // remotePatterns 仍需放行外链，否则 next/image 会在渲染期直接拒掉。
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
};

export default withNextIntl(nextConfig);
