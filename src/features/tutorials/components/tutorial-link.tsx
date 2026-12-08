import { CirclePlay } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { findPublished, type EpisodeSlug } from "../episodes";

// "▶ Video" on a screen that has a tutorial; opens it on the tutorials page.
// Shows nothing until that episode is published (episodes.ts).
export function TutorialLink({ slug, type = "salon" }: { slug: EpisodeSlug; type?: "salon" | "dental" }) {
  const t = useTranslations("tutorials");
  if (!findPublished(slug, type)) return null;
  return (
    <Button variant="ghost" asChild className="h-11 md:h-9">
      <Link href={`/tutorials?v=${slug}`}>
        <CirclePlay aria-hidden />
        {t("watch")}
      </Link>
    </Button>
  );
}
