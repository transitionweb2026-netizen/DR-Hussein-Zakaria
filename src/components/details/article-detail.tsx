import Image from "next/image";
import { Calendar, Tag } from "lucide-react";

export type ArticleDetailData = {
  id: string;
  slug: string;
  category: string;
  date: string;
  title: string;
  excerpt: string;
  image: string | null;
  content: string;
};

export function formatArticleDate(iso: string, locale: string) {
  return new Date(iso).toLocaleDateString(locale === "ar" ? "ar-EG" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** CMS article bodies are plain text typed in the admin textarea, which
 * submits Windows line endings: blank lines separate paragraphs and a
 * single line break (e.g. after a sub-heading) is kept as a break. */
function ArticleBody({ content }: { content: string }) {
  const paragraphs = content
    .replace(/\r\n?/g, "\n")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  return (
    <div className="space-y-4">
      {paragraphs.map((p, i) => (
        <p key={i} className="whitespace-pre-line text-[0.98rem] leading-relaxed text-ink-600">
          {p}
        </p>
      ))}
    </div>
  );
}

/** One article's full content -- shared by the popup on /articles and the
 * standalone /articles/<slug> page. */
export function ArticleDetail({
  article,
  locale,
  titleId,
  titleAs: Title = "h2",
  imagePriority = false,
}: {
  article: ArticleDetailData;
  locale: string;
  titleId?: string;
  titleAs?: "h1" | "h2";
  imagePriority?: boolean;
}) {
  return (
    <>
      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-t-card">
        <Image
          src={article.image || "/images/article-1.jpg"}
          alt={article.title}
          fill
          priority={imagePriority}
          sizes="(min-width: 768px) 700px, 100vw"
          className="object-cover"
        />
      </div>
      <div className="p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-brand-600">
          <span className="inline-flex items-center gap-1.5">
            <Tag className="h-3.5 w-3.5" aria-hidden />
            {article.category}
          </span>
          <span className="inline-flex items-center gap-1.5 text-ink-400">
            <Calendar className="h-3.5 w-3.5" aria-hidden />
            <time dateTime={article.date}>{formatArticleDate(article.date, locale)}</time>
          </span>
        </div>
        <Title id={titleId} className="mt-3 text-xl font-extrabold text-ink-900 sm:text-2xl">
          {article.title}
        </Title>
        <div className="mt-5">
          <ArticleBody content={article.content} />
        </div>
      </div>
    </>
  );
}
