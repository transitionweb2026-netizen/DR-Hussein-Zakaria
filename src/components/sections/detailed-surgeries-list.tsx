"use client";

import Image from "next/image";
import { GlassCard } from "@/components/ui/glass-card";
import { Modal } from "@/components/ui/modal";
import { Reveal } from "@/components/ui/reveal";
import { useUrlModal } from "@/components/ui/use-url-modal";
import { SurgeryDetail, type SurgeryDetailData } from "@/components/details/surgery-detail";

type CategoryGroup = { id: string; slug: string; title: string; surgeries: SurgeryDetailData[] };

export function DetailedSurgeriesList({
  groups,
  locale,
  symptomsLabel,
  treatmentLabel,
}: {
  groups: CategoryGroup[];
  locale: string;
  symptomsLabel: string;
  treatmentLabel: string;
}) {
  const all = groups.flatMap((g) => g.surgeries);
  const urlOf = (s: SurgeryDetailData) => `/${locale}/services/${s.slug}`;
  const { active, onCardClick, close } = useUrlModal(all, urlOf);

  return (
    <>
      <div className="space-y-20">
        {groups.map((category) => (
          <div key={category.id} id={`surgeries-${category.slug}`} className="scroll-mt-28">
            <Reveal>
              <h3 className="text-balance text-2xl font-extrabold tracking-tight text-ink-900 sm:text-3xl">{category.title}</h3>
            </Reveal>
            <div className="mt-8 flex flex-wrap justify-center gap-5">
              {category.surgeries.map((surgery, i) => (
                <Reveal
                  key={surgery.id}
                  delay={i * 90}
                  className="w-full sm:w-[calc((100%-20px)/2)] lg:w-[calc((100%-40px)/3)]"
                >
                  <GlassCard hover className="group h-full overflow-hidden p-2.5">
                    <a href={urlOf(surgery)} onClick={(e) => onCardClick(e, surgery)} className="block w-full text-start">
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[calc(var(--radius-card)-0.625rem)]">
                        <Image
                          src={surgery.image || "/images/surgery-1.jpg"}
                          alt={surgery.title}
                          fill
                          sizes="(min-width: 1024px) 320px, 90vw"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                      <div className="px-2 pb-1 pt-4">
                        <h4 className="text-sm font-bold text-ink-900">{surgery.title}</h4>
                        <p className="mt-1.5 text-xs leading-relaxed text-ink-600">{surgery.short}</p>
                      </div>
                    </a>
                  </GlassCard>
                </Reveal>
              ))}
            </div>
          </div>
        ))}
      </div>

      <Modal open={active !== null} onClose={close} className="max-w-2xl" labelledBy="surgery-dialog-title">
        {active && (
          <SurgeryDetail
            surgery={active}
            symptomsLabel={symptomsLabel}
            treatmentLabel={treatmentLabel}
            titleId="surgery-dialog-title"
          />
        )}
      </Modal>
    </>
  );
}
