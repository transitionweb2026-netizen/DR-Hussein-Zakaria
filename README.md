# Dr. Hussein Zakaria — website

Bilingual (English / Arabic) website for Dr. Hussein Zakaria, consultant neurosurgeon, with a built-in content-management dashboard at `/admin`.

## Stack

- [Next.js 16](https://nextjs.org) (App Router, `src/proxy.ts`), React 19, Tailwind CSS 4
- [next-intl](https://next-intl.dev) for `/en` and `/ar` routing (`messages/*.json` holds UI fallback strings)
- [Supabase](https://supabase.com) for content, media storage and admin authentication (row-level security in `supabase/migrations`)
- Deployed on Vercel from the `main` branch

## Structure

- `src/app/[locale]/` — public pages: home, about, services (+ `/services/<slug>`), videos, patient stories, articles (+ `/articles/<slug>`), contact
- `src/app/admin/` — CMS dashboard (auth-gated in `src/proxy.ts`, every write re-checked by RLS)
- `src/lib/data/` — read-only data access for the public pages
- `src/lib/seo.ts` — canonical / hreflang / metadata helpers shared by every page and `sitemap.xml`

## Local development

```bash
npm ci
cp .env.example .env.local   # or: vercel env pull .env.local
npm run dev
```

Required environment variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and optionally `NEXT_PUBLIC_SITE_URL` (the public origin used for canonical URLs; defaults to the Vercel production URL).

## Checks

```bash
npm run lint
npx tsc --noEmit   # after `next build` or `next typegen`
npm run build
```
