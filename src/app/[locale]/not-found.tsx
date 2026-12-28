import { getTranslations } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";

export default async function NotFound() {
  const t = await getTranslations("ui");
  return (
    <>
      <Header />
      <main className="flex flex-1 items-center justify-center px-5 py-28 text-center sm:py-36">
        <div>
          <p className="text-6xl font-extrabold tracking-tight text-brand-500">404</p>
          <h1 className="mt-4 text-2xl font-extrabold text-ink-900 sm:text-3xl">{t("notFoundTitle")}</h1>
          <div className="mt-8 flex justify-center">
            <Button href="/" size="lg" icon={<ArrowRight className="h-4.5 w-4.5" />}>
              {t("backHome")}
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
