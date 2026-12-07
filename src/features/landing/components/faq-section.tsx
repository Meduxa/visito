"use client";

import { ArrowRight, CreditCard, Download, MessageCircle, Plus, ShieldCheck, Smartphone } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { cn } from "@/lib/utils";
import { ToothIcon } from "./tooth-icon";

// FAQ, designer brief 2026-12-06 (variant B): a little chat on the left that types
// itself out when it comes into view, topic filters and one-open-at-a-time questions
// on the right. Answers stay the ones the site already had.
const FILTERS = ["all", "start", "sms", "data", "clinics"] as const;
type Filter = (typeof FILTERS)[number];

const QUESTIONS = [
  { key: "card", topic: "start", icon: CreditCard, tone: "bg-landing-coral-soft text-landing-red" },
  { key: "phone", topic: "start", icon: Smartphone, tone: "bg-landing-violet-soft text-landing-primary" },
  { key: "sms", topic: "sms", icon: MessageCircle, tone: "bg-landing-green-soft text-landing-green" },
  { key: "data", topic: "data", icon: ShieldCheck, tone: "bg-landing-cyan-soft text-landing-blue" },
  { key: "switch", topic: "start", icon: Download, tone: "bg-landing-violet-soft text-landing-primary" },
  { key: "dental", topic: "clinics", icon: ToothIcon, tone: "bg-landing-green-soft text-landing-green" },
] as const;

const focusRing = "focus-visible:ring-3 focus-visible:ring-landing-primary/50 focus-visible:outline-none";

function Chat() {
  const t = useTranslations("landing.faq.chat");
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  // one after another, 400 ms apart; with reduced motion everything is simply there
  const rise = (i: number) =>
    shown
      ? {
          className: "animate-landing-rise [animation-duration:.4s] motion-reduce:animate-none",
          style: { animationDelay: `${i * 400}ms` },
        }
      : { className: "opacity-0 motion-reduce:opacity-100", style: undefined };
  const client =
    "max-w-[85%] self-end rounded-[20px_20px_6px_20px] bg-white px-4 py-2.5 text-[15px] font-bold shadow-sm";
  const visito = (text: string, i: number) => {
    const r = rise(i);
    return (
      <div className={cn("flex items-end gap-2.5", r.className)} style={r.style}>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white shadow-sm">
          <BrandLogo variant="mark" className="h-5" />
        </span>
        <p className="max-w-[80%] rounded-[20px_20px_20px_6px] bg-landing-primary px-4 py-2.5 text-[15px] text-white">
          {text}
        </p>
      </div>
    );
  };
  const r0 = rise(0);
  const r2 = rise(2);
  const r4 = rise(4);
  return (
    <div
      ref={ref}
      aria-hidden
      className="relative flex flex-col gap-3 overflow-hidden rounded-[28px] bg-landing-violet-soft p-6.5"
    >
      <span className="absolute -top-14 -right-14 size-30 rounded-full bg-landing-coral" />
      <p className={cn(client, "relative", r0.className)} style={r0.style}>
        {t("q1")}
      </p>
      {visito(t("a1"), 1)}
      <p className={cn(client, r2.className)} style={r2.style}>
        {t("q2")}
      </p>
      {visito(t("a2"), 3)}
      <span
        className={cn("flex gap-1.5 self-end rounded-full bg-white px-4 py-3.5 shadow-sm", r4.className)}
        style={r4.style}
      >
        {[0, 1, 2].map((d) => (
          <span
            key={d}
            className="size-2 animate-landing-dot rounded-full bg-landing-primary motion-reduce:animate-none"
            style={{ animationDelay: `${d * 150}ms` }}
          />
        ))}
      </span>
    </div>
  );
}

export function FaqSection({ messenger, email }: { messenger: string | null; email: string | null }) {
  const t = useTranslations("landing.faq");
  const id = useId();
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<string | null>("card");
  const list = QUESTIONS.filter((q) => filter === "all" || q.topic === filter);
  const ask = messenger ?? (email ? `mailto:${email}` : null);

  return (
    <section
      id="faq"
      aria-labelledby={`${id}-title`}
      className="mx-auto grid max-w-6xl scroll-mt-20 gap-x-14 gap-y-8 px-4 py-24 min-[900px]:grid-cols-[minmax(0,460px)_minmax(0,1fr)]"
    >
      <div className="flex flex-col gap-3 min-[900px]:col-start-1 min-[900px]:row-start-1">
        <p className="text-sm font-semibold text-landing-primary">{t("kicker")}</p>
        <h2 id={`${id}-title`} className="text-3xl leading-tight font-bold text-balance md:text-4xl">
          {t("title")}
        </h2>
      </div>

      <div className="flex flex-col gap-4 min-[900px]:col-start-2 min-[900px]:row-span-2 min-[900px]:row-start-1">
        <div role="group" aria-label={t("filtersLabel")} className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                "min-h-11 rounded-full border px-4 text-sm font-bold transition-colors",
                filter === f
                  ? "border-landing-header bg-landing-header text-white"
                  : "border-landing-chip-line bg-white text-landing-chip-ink hover:bg-landing-surface",
                focusRing,
              )}
            >
              {t(`filters.${f}`)}
            </button>
          ))}
        </div>
        <ul
          key={filter}
          className="flex animate-landing-rise flex-col gap-2.5 [animation-duration:.2s] motion-reduce:animate-none"
        >
          {list.map(({ key, icon: Icon, tone }) => {
            const isOpen = open === key;
            return (
              <li
                key={key}
                className={cn(
                  "rounded-[20px] border bg-white px-5 py-4 transition-[border-color,box-shadow] duration-200",
                  isOpen
                    ? "border-landing-open-line shadow-[0_20px_40px_-28px_rgb(64_30_200/0.5)]"
                    : "border-landing-card-line",
                )}
              >
                <h3>
                  <button
                    type="button"
                    id={`${id}-q-${key}`}
                    aria-expanded={isOpen}
                    aria-controls={`${id}-a-${key}`}
                    onClick={() => setOpen(isOpen ? null : key)}
                    className={cn("flex w-full items-center gap-4 rounded-xl text-left", focusRing)}
                  >
                    <span
                      className={cn("flex size-11 shrink-0 items-center justify-center rounded-[14px]", tone)}
                    >
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <span className="flex-1 text-[17px] font-bold">{t(`${key}.q`)}</span>
                    <span
                      aria-hidden
                      className={cn(
                        "flex size-[34px] shrink-0 items-center justify-center rounded-full transition-[transform,background-color,color] duration-200",
                        isOpen
                          ? "rotate-45 bg-landing-primary text-white"
                          : "bg-landing-surface text-landing-primary",
                      )}
                    >
                      <Plus className="size-4" />
                    </span>
                  </button>
                </h3>
                <div
                  id={`${id}-a-${key}`}
                  role="region"
                  aria-labelledby={`${id}-q-${key}`}
                  inert={!isOpen}
                  className={cn(
                    "grid transition-[grid-template-rows] duration-200 motion-reduce:transition-none",
                    isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                  )}
                >
                  <p className="overflow-hidden pl-15 text-[15.5px] leading-relaxed text-landing-muted">
                    <span className="block pt-3">{t(`${key}.a`)}</span>
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex flex-col gap-5 min-[900px]:col-start-1 min-[900px]:row-start-2">
        <Chat />
        {ask && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <a
              href={ask}
              {...(messenger ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className={cn(
                "inline-flex h-12 items-center gap-2 rounded-xl bg-landing-header px-5 font-bold text-white hover:bg-landing-ink",
                focusRing,
              )}
            >
              {t("ask")}
              <ArrowRight className="size-4" aria-hidden />
            </a>
            <span className="text-sm text-landing-muted">
              {t(messenger ? "askNoteChat" : "askNoteEmail")}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
