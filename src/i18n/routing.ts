import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "ar"],
  defaultLocale: "en",
  localePrefix: "always",
  // Every page already emits its own reciprocal hreflang + x-default
  // <link> tags (buildAlternates in src/lib/seo.ts). next-intl's extra
  // `Link` response header pointed x-default at "/" instead, which gave
  // crawlers two conflicting x-default URLs for the same page.
  alternateLinks: false,
});

export type Locale = (typeof routing.locales)[number];
