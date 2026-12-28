import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { GlassCard } from "@/components/ui/glass-card";
import { GlowOrb } from "@/components/decorative/glow-orb";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbJsonLd } from "@/lib/seo";

/** Frame for a standalone CMS detail page (a surgery or an article):
 * visible breadcrumb trail + matching BreadcrumbList JSON-LD, and the
 * detail itself in the same glass card the popup uses. */
export async function DetailPageShell({
  locale,
  crumbs,
  children,
}: {
  locale: string;
  crumbs: { name: string; path: string }[];
  children: ReactNode;
}) {
  const t = await getTranslations({ locale, namespace: "ui" });
  return (
    <section className="relative overflow-hidden py-12 sm:py-16">
      <JsonLd data={breadcrumbJsonLd(locale, crumbs)} />
      <GlowOrb className="top-10 -end-16 h-72 w-72" />
      <div className="relative mx-auto max-w-3xl px-5 sm:px-8">
        <nav aria-label={t("breadcrumb")} className="mb-6">
          <ol className="flex flex-wrap items-center gap-1.5 text-sm text-ink-400">
            {crumbs.map((crumb, i) => {
              const last = i === crumbs.length - 1;
              return (
                <li key={crumb.path} className="flex items-center gap-1.5">
                  {last ? (
                    <span aria-current="page" className="font-semibold text-ink-600">
                      {crumb.name}
                    </span>
                  ) : (
                    <>
                      <Link href={crumb.path || "/"} className="transition-colors hover:text-brand-600">
                        {crumb.name}
                      </Link>
                      <ChevronRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden />
                    </>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
        <GlassCard className="overflow-hidden p-0">{children}</GlassCard>
      </div>
    </section>
  );
}
