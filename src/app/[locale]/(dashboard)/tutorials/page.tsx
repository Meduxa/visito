import { CirclePlay } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { TutorialsView } from "@/features/tutorials/components/tutorials-view";
import { publishedEpisodes } from "@/features/tutorials/episodes";
import { getActiveTenant } from "@/lib/tenant";

export async function generateMetadata({ params }: PageProps<"/[locale]/tutorials">) {
  const t = await getTranslations({ locale: (await params).locale, namespace: "tutorials" });
  return { title: t("title") };
}

// Video tutorials (decision 044): everyone in the business sees them. ?v=<slug> opens one
// (the "▶ Video" link on a screen).
export default async function TutorialsPage({ params, searchParams }: PageProps<"/[locale]/tutorials">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tenant = await getActiveTenant();
  if (!tenant) return null;
  const t = await getTranslations("tutorials");
  const v = (await searchParams).v;
  const cards = publishedEpisodes(tenant.type).map((e) => ({
    slug: e.slug,
    youtubeId: e.youtubeId,
    duration: e.duration,
    title: t(`episodes.${e.slug}.title`),
    description: t(`episodes.${e.slug}.description`),
  }));
  return (
    <div className="flex max-w-5xl flex-col gap-5">
      <PageHeader
        title={t("title")}
        description={locale === "ka" ? t("subtitle") : `${t("subtitle")} ${t("georgianOnly")}`}
      />
      {cards.length === 0 ? (
        <div className="rounded-xl border bg-card">
          <EmptyState icon={<CirclePlay />} title={t("emptyTitle")} description={t("emptyBody")} />
        </div>
      ) : (
        <TutorialsView cards={cards} initial={typeof v === "string" ? v : null} />
      )}
    </div>
  );
}
