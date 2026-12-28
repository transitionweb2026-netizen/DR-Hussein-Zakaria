import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { FinalCta } from "@/components/sections/final-cta";
import { JsonLd } from "@/components/seo/json-ld";
import { DetailPageShell } from "@/components/details/detail-page-shell";
import { ArticleDetail } from "@/components/details/article-detail";
import { getPublishedArticles } from "@/lib/data/articles";
import { getSiteSettings } from "@/lib/data/global-settings";
import { getNavLabel } from "@/lib/data/nav-labels";
import { pickLocale } from "@/lib/i18n-content";
import { PHYSICIAN_ID, buildDetailMetadata, localizedUrl } from "@/lib/seo";

type Props = PageProps<"/[locale]/articles/[slug]">;

async function getArticle(slug: string) {
  const articles = await getPublishedArticles();
  return articles.find((row) => row.slug === decodeURIComponent(slug)) ?? null;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { locale, slug } = await props.params;
  const a = await getArticle(slug);
  if (!a) return {};
  return buildDetailMetadata({
    locale,
    path: `/articles/${a.slug}`,
    title: pickLocale(a.seo_title, locale) || pickLocale(a.title, locale),
    description: pickLocale(a.seo_description, locale) || pickLocale(a.excerpt, locale),
    image: a.image_url,
    type: "article",
    publishedTime: a.published_date,
    modifiedTime: a.updated_at,
  });
}

export default async function ArticlePage(props: Props) {
  const { locale, slug } = await props.params;
  const [a, settings, homeLabel, articlesLabel] = await Promise.all([
    getArticle(slug),
    getSiteSettings(),
    getNavLabel("/", locale, "Home"),
    getNavLabel("/articles", locale, "Articles"),
  ]);
  if (!a) notFound();

  const path = `/articles/${a.slug}`;
  const article = {
    id: a.id,
    slug: a.slug,
    category: pickLocale(a.category, locale),
    date: a.published_date,
    title: pickLocale(a.title, locale),
    excerpt: pickLocale(a.excerpt, locale),
    image: a.image_url,
    content: pickLocale(a.content, locale),
  };
  const doctor = {
    "@type": "Physician",
    "@id": PHYSICIAN_ID,
    name: pickLocale(settings?.site_name, locale),
    url: localizedUrl(locale, ""),
  };
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: article.title,
    description: article.excerpt,
    url: localizedUrl(locale, path),
    mainEntityOfPage: localizedUrl(locale, path),
    inLanguage: locale,
    datePublished: a.published_date,
    dateModified: a.updated_at,
    ...(article.category ? { articleSection: article.category } : {}),
    ...(article.image ? { image: article.image } : {}),
    author: doctor,
    publisher: doctor,
  };

  return (
    <>
      <Header />
      <main className="flex-1">
        <JsonLd data={articleJsonLd} />
        <DetailPageShell
          locale={locale}
          crumbs={[
            { name: homeLabel, path: "" },
            { name: articlesLabel, path: "/articles" },
            { name: article.title, path },
          ]}
        >
          <ArticleDetail article={article} locale={locale} titleAs="h1" imagePriority />
        </DetailPageShell>
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
