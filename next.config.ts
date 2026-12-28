import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

// Derived from NEXT_PUBLIC_SUPABASE_URL so the allow-listed image host
// updates automatically once real project credentials are set -- nothing
// to hand-edit here later.
const supabaseHostname = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : undefined;

const supabaseOrigin = supabaseHostname ? `https://${supabaseHostname}` : "";
const supabaseWs = supabaseHostname ? `wss://${supabaseHostname}` : "";
const isDev = process.env.NODE_ENV === "development";

// Next.js's documented "without nonces" CSP: every page is rendered per
// request, but Next's own inline bootstrap scripts still need
// 'unsafe-inline' unless a per-request nonce is threaded through the
// next-intl proxy. Everything else is locked to this origin plus the
// Supabase project (media, video files, auth/storage API) and the video /
// map embed hosts the CMS can point an iframe at.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabaseOrigin}`,
  `media-src 'self' blob: ${supabaseOrigin}`,
  "font-src 'self' data:",
  `connect-src 'self' ${supabaseOrigin} ${supabaseWs}`,
  "frame-src https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com https://www.google.com https://maps.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
]
  .join("; ")
  .replace(/\s{2,}/g, " ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // The CMS is private: keep every /admin URL out of search indexes
      // even if one is linked from somewhere (robots.txt only stops crawling).
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/admin", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: supabaseHostname
      ? [
          {
            protocol: "https",
            hostname: supabaseHostname,
            pathname: "/storage/v1/object/public/**",
          },
        ]
      : [],
    // Vercel's on-demand image optimization has a monthly transformation
    // quota; this deployment has exhausted it (every /_next/image request
    // site-wide -- local and Supabase-hosted alike -- now returns 402
    // OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED, confirmed directly against
    // production). That's the actual cause of every "broken image" on the
    // site, not a code or storage bug -- every real file loads fine
    // directly. Turning optimization off serves the original file straight
    // from its source (Supabase Storage or /public) with no transform
    // step, so it can never hit this wall again, at the cost of no more
    // automatic per-viewport resizing or WebP/AVIF conversion. Every
    // <Image> already sets explicit width/height/fill + a sizing
    // className, so the rendered layout is unchanged.
    unoptimized: true,
  },
  experimental: {
    // Default is 1MB, well under what a real photo (logo, doctor portrait,
    // service/certificate images) commonly is -- every admin image upload
    // goes through a Server Action (MediaUploadField), so a plain JPEG
    // over ~1MB was being rejected before it ever reached our own code,
    // surfacing as a generic crash instead of a real error. Raised to 4MB,
    // just under Vercel's own hard 4.5MB request-body ceiling (which no
    // config can raise further).
    serverActions: {
      bodySizeLimit: "4mb",
    },
  },
};

export default withNextIntl(nextConfig);
