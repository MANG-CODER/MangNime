import { NextResponse } from "next/server";

const rateLimitMap = new Map();

// true = seluruh website dalam maintenance
const MAINTENANCE_MODE = false;

// 1. Hanya izinkan bot mesin pencari utama untuk SEO (Google & Bing)
const GOOD_BOTS = /googlebot|google-inspectiontool|bingbot/i;

// 2. Tangkap SEMUA jenis bot/crawler/scraper/AI
const ALL_BOTS_AND_SCRAPERS =
  /bot|crawler|spider|crawling|scraper|reflection|claude|anthropic|gpt|chatgpt|oai-search|perplexity|meta-externalagent|facebookexternalhit|facebot|ccbot|headless|google-extended|googleother|bytespider|tiktokspider|amazonbot|applebot|petalbot|ahrefs|semrush|mj12bot|dotbot|blexbot|yandex|baiduspider|duckduckbot|slurp|meta-webindexer|diffbot|imagesift|youbot|scrapy|python|curl|wget|urllib|axios|go-http-client|node-fetch|undici|httpie|postman/i;

const WHITELISTED_IPS = new Set([
  "127.0.0.1",
  "::1",
  ...(process.env.WHITELISTED_IPS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
]);

// 3. Route berat yang memicu request ke Proxy API (Episode, Batch, Chapter Komik)
function isHeavyProxyRoute(pathname) {
  return (
    pathname.includes("/episode") ||
    pathname.includes("/batch") ||
    pathname.includes("/watch") ||
    pathname.startsWith("/api/") ||
    /^\/anime\/[^/]+\/[^/]+/.test(pathname) ||
    (/^\/komik\/[^/]+\/[^/]+/.test(pathname) &&
      !pathname.startsWith("/komik/genre/"))
  );
}

export function proxy(request) {
  const pathname = request.nextUrl.pathname;
  const userAgent = request.headers.get("user-agent") || "";

  // 0. BYPASS MUTLAK: SITEMAP, ROBOTS.TXT, & ASET STATIS
  if (
    pathname === "/sitemap.xml" ||
    pathname === "/sitemap-index.xml" ||
    pathname === "/robots.txt" ||
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/img/") ||
    pathname.startsWith("/assets/") ||
    /\.(ico|png|jpg|jpeg|svg|webp|gif|avif|css|js|woff|woff2|ttf|xml|txt)$/i.test(
      pathname,
    )
  ) {
    return NextResponse.next();
  }

  // 1. MAINTENANCE MODE
  if (MAINTENANCE_MODE && pathname !== "/maintenance") {
    return NextResponse.redirect(new URL("/maintenance", request.url));
  }

  // 2. PROTEKSI ANTI-BOT & CRAWLER
  if (!userAgent || userAgent.trim().length < 10) {
    return new NextResponse(null, { status: 403 });
  }

  if (ALL_BOTS_AND_SCRAPERS.test(userAgent)) {
    if (!GOOD_BOTS.test(userAgent)) {
      return new NextResponse(null, { status: 403 });
    }

    if (isHeavyProxyRoute(pathname)) {
      return new NextResponse("Crawling episode/chapter routes is disallowed", {
        status: 403,
        headers: { "X-Robots-Tag": "noindex, nofollow" },
      });
    }

    return NextResponse.next();
  }

  // 3. WHITELIST & PREFETCH (HANYA UNTUK USER MANUSIA)
  const cfIp = request.headers.get("cf-connecting-ip");
  const rawForwarded = request.headers.get("x-forwarded-for");
  const ip =
    (cfIp && cfIp.trim()) ||
    request.ip ||
    (rawForwarded ? rawForwarded.split(",")[0].trim() : "unknown");

  if (WHITELISTED_IPS.has(ip)) {
    return NextResponse.next();
  }

  const isPrefetch =
    request.headers.get("next-router-prefetch") === "1" ||
    request.headers.get("purpose") === "prefetch";

  if (isPrefetch) {
    return NextResponse.next();
  }

  // 4. RATE LIMITING
  const LIMIT = 40;
  const TIME_WINDOW_MS = 60 * 1000;

  if (ip !== "unknown") {
    const currentTime = Date.now();

    if (rateLimitMap.size > 5000) {
      rateLimitMap.clear();
    }

    const requestData = rateLimitMap.get(ip) || {
      count: 0,
      startTime: currentTime,
    };

    if (currentTime - requestData.startTime > TIME_WINDOW_MS) {
      requestData.count = 1;
      requestData.startTime = currentTime;
    } else {
      requestData.count++;
    }

    rateLimitMap.set(ip, requestData);

    if (requestData.count > LIMIT) {
      console.log(
        `[BLOCKED] IP ${ip} melebihi limit. Count: ${requestData.count}`,
      );

      return new NextResponse(
        JSON.stringify({
          error: "Terlalu banyak request. Silakan coba lagi nanti.",
        }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": "no-store",
          },
        },
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|sitemap-index.xml|robots.txt).*)",
  ],
};
