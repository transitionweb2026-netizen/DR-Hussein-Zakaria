import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { FinalCta } from "@/components/sections/final-cta";
import { JsonLd } from "@/components/seo/json-ld";
import { DetailPageShell } from "@/components/details/detail-page-shell";
import { SurgeryDetail, type SurgeryDetailData } from "@/components/details/surgery-detail";
import { getPublishedSurgeries, getServicesPageContent } from "@/lib/data/services";
import { getNavLabel } from "@/lib/data/nav-labels";
import { pickLocale } from "@/lib/i18n-content";
import { buildDetailMetadata, localizedUrl } from "@/lib/seo";

type Props = PageProps<"/[locale]/services/[slug]">;

async function getSurgery(slug: string, locale: string): Promise<SurgeryDetailData | null> {
  const surgeries = await getPublishedSurgeries();
  const s = surgeries.find((row) => row.slug === decodeURIComponent(slug));
  if (!s) return null;
  return {
    id: s.id,
    slug: s.slug,
    title: pickLocale(s.title, locale),
    short: pickLocale(s.short_description, locale),
    fullDescription: pickLocale(s.full_description, locale),
    symptoms: s.symptoms ? pickLocale(s.symptoms, locale) : "",
    treatmentInfo: s.treatment_info ? pickLocale(s.treatment_info, locale) : "",
    faq: (s.faq ?? []).map((f) => ({ question: pickLocale(f.question, locale), answer: pickLocale(f.answer, locale) })),
    videoUrl: s.video_url,
    videoProvider: s.video_provider,
    image: s.primary_image_url,
  };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { locale, slug } = await props.params;
  const surgery = await getSurgery(slug, locale);
  if (!surgery) return {};
  return buildDetailMetadata({
    locale,
    path: `/services/${surgery.slug}`,
    title: surgery.title,
    description: surgery.short,
    image: surgery.image,
  });
}

export default async function SurgeryPage(props: Props) {
  const { locale, slug } = await props.params;
  const [surgery, content, homeLabel, servicesLabel] = await Promise.all([
    getSurgery(slug, locale),
    getServicesPageContent(),
    getNavLabel("/", locale, "Home"),
    getNavLabel("/services", locale, "Services"),
  ]);
  if (!surgery) notFound();

  const path = `/services/${surgery.slug}`;
  const procedureJsonLd = {
    "@context": "https://schema.org",
    "@type": "MedicalProcedure",
    name: surgery.title,
    description: surgery.fullDescription || surgery.short,
    url: localizedUrl(locale, path),
    ...(surgery.image ? { image: surgery.image } : {}),
  };

  return (
    <>
      <Header />
      <main className="flex-1">
        <JsonLd data={procedureJsonLd} />
        <DetailPageShell
          locale={locale}
          crumbs={[
            { name: homeLabel, path: "" },
            { name: servicesLabel, path: "/services" },
            { name: surgery.title, path },
          ]}
        >
          <SurgeryDetail
            surgery={surgery}
            symptomsLabel={pickLocale(content?.symptoms_label, locale)}
            treatmentLabel={pickLocale(content?.treatment_label, locale)}
            titleAs="h1"
            imagePriority
          />
        </DetailPageShell>
        <FinalCta title={pickLocale(content?.cta_title, locale)} subtitle={pickLocale(content?.cta_subtitle, locale)} />
      </main>
      <Footer />
    </>
  );
}
