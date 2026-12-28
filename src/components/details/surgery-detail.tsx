import Image from "next/image";
import { VideoEmbed } from "@/components/ui/video-embed";
import type { VideoProvider } from "@/lib/video-embed";

export type SurgeryDetailData = {
  id: string;
  slug: string;
  title: string;
  short: string;
  fullDescription: string;
  symptoms: string;
  treatmentInfo: string;
  faq: { question: string; answer: string }[];
  videoUrl: string | null;
  videoProvider: VideoProvider;
  image: string | null;
};

/** One surgery's full detail -- shared verbatim by the popup on /services
 * and the standalone /services/<slug> page, so both always show the same
 * CMS content. */
export function SurgeryDetail({
  surgery,
  symptomsLabel,
  treatmentLabel,
  titleId,
  titleAs: Title = "h2",
  imagePriority = false,
}: {
  surgery: SurgeryDetailData;
  symptomsLabel: string;
  treatmentLabel: string;
  titleId?: string;
  titleAs?: "h1" | "h2";
  imagePriority?: boolean;
}) {
  return (
    <>
      <div className="relative aspect-video w-full overflow-hidden rounded-t-card bg-navy-950">
        {surgery.videoUrl ? (
          <VideoEmbed url={surgery.videoUrl} provider={surgery.videoProvider} title={surgery.title} />
        ) : (
          <Image
            src={surgery.image || "/images/surgery-1.jpg"}
            alt={surgery.title}
            fill
            priority={imagePriority}
            sizes="(min-width: 768px) 700px, 100vw"
            className="object-cover"
          />
        )}
      </div>
      <div className="p-6 sm:p-8">
        <Title id={titleId} className="text-xl font-extrabold text-ink-900 sm:text-2xl">
          {surgery.title}
        </Title>
        <p className="mt-4 whitespace-pre-line text-[0.98rem] leading-relaxed text-ink-600">{surgery.fullDescription}</p>

        {surgery.symptoms && (
          <div className="mt-5">
            <p className="text-xs font-bold uppercase tracking-wide text-ink-400">{symptomsLabel}</p>
            <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink-600">{surgery.symptoms}</p>
          </div>
        )}

        {surgery.treatmentInfo && (
          <div className="mt-5">
            <p className="text-xs font-bold uppercase tracking-wide text-ink-400">{treatmentLabel}</p>
            <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink-600">{surgery.treatmentInfo}</p>
          </div>
        )}

        {surgery.faq.length > 0 && (
          <div className="mt-6 space-y-3 border-t border-line pt-5">
            {surgery.faq.map((f, i) => (
              <div key={i}>
                <p className="text-sm font-bold text-ink-900">{f.question}</p>
                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink-600">{f.answer}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
