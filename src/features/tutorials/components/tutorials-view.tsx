"use client";

import { CirclePlay, Clock } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { usePathname, useRouter } from "@/i18n/navigation";
import { embedUrl } from "../episodes";

export type TutorialCard = {
  slug: string;
  youtubeId: string;
  duration: string | null;
  title: string;
  description: string;
};

// The video list (decision 044): our own cards, so nothing loads from YouTube until a
// video is opened; then the youtube-nocookie player plays it in a dialog.
export function TutorialsView({ cards, initial }: { cards: TutorialCard[]; initial: string | null }) {
  const t = useTranslations("tutorials");
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState<TutorialCard | null>(cards.find((c) => c.slug === initial) ?? null);

  const close = () => {
    setOpen(null);
    // drop ?v= so a reload doesn't reopen the video
    if (initial) router.replace(pathname, { scroll: false });
  };

  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card, i) => (
          <li key={card.slug}>
            <button
              type="button"
              onClick={() => setOpen(card)}
              className="group flex h-full w-full flex-col overflow-hidden rounded-xl border bg-card text-left outline-none hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="relative flex aspect-video items-center justify-center bg-accent text-primary">
                <CirclePlay className="size-12 transition-transform group-hover:scale-110" aria-hidden />
                <span className="absolute top-2 left-2 rounded-full bg-card px-2 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
                  {t("episode", { n: i + 1 })}
                </span>
                {card.duration && (
                  <span className="absolute right-2 bottom-2 flex items-center gap-1 rounded-full bg-card px-2 py-0.5 text-xs text-muted-foreground tabular-nums">
                    <Clock className="size-3" aria-hidden />
                    {card.duration}
                  </span>
                )}
              </span>
              <span className="flex flex-col gap-1 p-4">
                <span className="font-medium">{card.title}</span>
                <span className="text-sm text-muted-foreground">{card.description}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <Dialog open={!!open} onOpenChange={(o) => !o && close()}>
        <DialogContent className="gap-3 sm:max-w-4xl">
          {open && (
            <>
              <DialogTitle className="pr-8">{open.title}</DialogTitle>
              <DialogDescription className="sr-only">{open.description}</DialogDescription>
              <div className="aspect-video overflow-hidden rounded-lg bg-foreground">
                <iframe
                  src={embedUrl(open.youtubeId)}
                  title={open.title}
                  className="size-full"
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
