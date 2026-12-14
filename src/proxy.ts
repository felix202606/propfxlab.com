import type { NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

/**
 * Next.js 16 把 middleware.ts 改名为 proxy.ts（功能不变）。
 */
const intlMiddleware = createMiddleware(routing);

/**
 * next-intl forwards the locale to the render as an overridden *request*
 * header (x-next-intl-locale). On Workers, vinext treats any middleware
 * request-header override as "this response is per-request" and skips the
 * shared page cache, so every page would render on every visit. The locale
 * here comes from the route's root params (src/i18n/request.ts), not from
 * that header, so drop the override. Rewrites and redirects are untouched.
 */
export default function proxy(request: NextRequest) {
  const response = intlMiddleware(request);
  for (const name of [...response.headers.keys()]) {
    if (name === "x-middleware-override-headers" || name.startsWith("x-middleware-request-")) {
      response.headers.delete(name);
    }
  }
  return response;
}

export const config = {
  // 匹配除 /api、/out、/trpc、/_next、/_vercel 以及带文件后缀（如 favicon.ico）之外的所有路径
  matcher: "/((?!api|out|trpc|_next|_vercel|.*\\..*).*)",
};
