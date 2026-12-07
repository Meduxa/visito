"use client";

import { Check, Scissors, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { ToothIcon } from "./tooth-icon";

// "Who it's for" (designer brief 2026-12-06, variant B): three tabs (one colour) that
// take turns every 6 s on wide screens, each with four key facts about Visito for
// that business. The turns pause while the pointer or keyboard is inside,
// while the section is off screen or the browser tab is hidden; they stop for good
// once the visitor picks a tab, and never start with reduced motion or below 900px.
const TURN_MS = 6000;
const KEYS = ["salon", "barber", "dental"] as const;
type Key = (typeof KEYS)[number];

// one colour for all three tabs (Levan, 2026-12-07): active = indigo, others = white
const ICON: Record<Key, React.ComponentType<{ className?: string }>> = {
  salon: Sparkles,
  barber: Scissors,
  dental: ToothIcon,
};
const TAB_ON = "border-landing-primary bg-landing-primary text-white";
const TAB_OFF = "border-landing-line bg-white text-landing-ink hover:bg-landing-surface";
const TICK = "bg-landing-violet-soft text-landing-primary";

// four true facts about Visito for that kind of business, in large type (Levan, 2026-12-07:
// calmer and more professional than drawn calendars)
function Facts({ k }: { k: Key }) {
  const t = useTranslations(`landing.segments.${k}.facts`);
  return (
    <dl className="grid w-full grid-cols-2 gap-3">
      {(["a", "b", "c", "d"] as const).map((f) => (
        <div
          key={f}
          className="flex flex-col gap-1.5 rounded-2xl border border-landing-line bg-white p-4 md:p-5"
        >
          <dt className="sr-only">{t(`${f}.label`)}</dt>
          <dd className="text-xl leading-tight font-bold text-landing-ink sm:text-2xl md:text-3xl">
            {t(`${f}.value`)}
          </dd>
          <dd className="text-sm text-landing-muted">{t(`${f}.label`)}</dd>
        </div>
      ))}
    </dl>
  );
}

export function SegmentsTabs() {
  const t = useTranslations("landing.segments");
  const id = useId();
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(false); // decided after mount: screen width and motion setting
  const [chosen, setChosen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pageHidden, setPageHidden] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const wide = window.matchMedia("(min-width: 900px)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setAuto(wide.matches && !calm.matches);
    update();
    wide.addEventListener("change", update);
    calm.addEventListener("change", update);
    const onVis = () => setPageHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.3 });
    if (box.current) io.observe(box.current);
    return () => {
      wide.removeEventListener("change", update);
      calm.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", onVis);
      io.disconnect();
    };
  }, []);

  const turning = auto && !chosen;
  const paused = hovered || focused || !visible || pageHidden;

  const pick = (i: number, focus: boolean) => {
    setChosen(true);
    setActive(i);
    const el = tabs.current[i];
    if (focus) el?.focus();
    // keep the picked tab in view inside the scrolling tab row (phones), without moving the page
    const row = el?.parentElement;
    if (el && row)
      row.scrollTo({ left: el.offsetLeft - row.offsetWidth / 2 + el.offsetWidth / 2, behavior: "smooth" });
  };

  const onKey = (e: React.KeyboardEvent) => {
    const last = KEYS.length - 1;
    const next =
      e.key === "ArrowRight"
        ? (active + 1) % KEYS.length
        : e.key === "ArrowLeft"
          ? (active + last) % KEYS.length
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : null;
    if (next === null) return;
    e.preventDefault();
    pick(next, true);
  };

  return (
    <div
      ref={box}
      className="mt-10 flex flex-col gap-6"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocused(false);
      }}
    >
      <div
        role="tablist"
        aria-label={t("tabsLabel")}
        onKeyDown={onKey}
        className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:justify-center sm:px-0"
      >
        {KEYS.map((k, i) => {
          const Icon = ICON[k];
          const selected = i === active;
          return (
            <button
              key={k}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              id={`${id}-tab-${k}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${id}-panel-${k}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => pick(i, false)}
              className={cn(
                "relative inline-flex h-13 shrink-0 items-center gap-2 overflow-hidden rounded-full border px-5.5 font-bold whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-landing-primary/50 focus-visible:outline-none",
                selected ? TAB_ON : TAB_OFF,
              )}
            >
              <Icon className="size-5" aria-hidden />
              {t(`${k}.tab`)}
              {selected && turning && (
                <span
                  key={active}
                  aria-hidden
                  onAnimationEnd={() => setActive((a) => (a + 1) % KEYS.length)}
                  className="absolute inset-x-0 bottom-0 h-[3px] origin-left animate-landing-progress bg-white/70"
                  style={{
                    animationDuration: `${TURN_MS}ms`,
                    animationPlayState: paused ? "paused" : "running",
                  }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* all panels share one grid cell, so the block is as tall as the tallest and never jumps */}
      <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-landing-line bg-white">
        {KEYS.map((k, i) => {
          const selected = i === active;
          return (
            <div
              key={k}
              id={`${id}-panel-${k}`}
              role="tabpanel"
              aria-labelledby={`${id}-tab-${k}`}
              tabIndex={selected ? 0 : -1}
              className={cn(
                "col-start-1 row-start-1 grid min-w-0 grid-cols-1 transition-opacity duration-250 focus-visible:outline-none min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]",
                selected ? "visible opacity-100" : "invisible opacity-0",
              )}
            >
              <div className="flex flex-col gap-4 p-6 md:p-10">
                <h3 className="text-2xl leading-tight font-bold text-balance md:text-3xl">
                  {t(`${k}.title`)}
                </h3>
                <p className="text-landing-muted">{t(`${k}.text`)}</p>
                <ul className="flex flex-col divide-y divide-landing-line border-t border-landing-line">
                  {(["a", "b", "c", "d"] as const).map((l) => (
                    <li key={l} className="flex items-center gap-3 py-3">
                      <span
                        className={cn("flex size-6 shrink-0 items-center justify-center rounded-md", TICK)}
                      >
                        <Check className="size-3.5" aria-hidden />
                      </span>
                      {t(`${k}.list.${l}`)}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/signup"
                  tabIndex={selected ? undefined : -1}
                  className="mt-2 inline-flex h-12 items-center self-start rounded-xl bg-landing-primary px-6 font-bold text-white shadow-lg shadow-landing-primary/25 hover:bg-landing-primary-hover focus-visible:ring-3 focus-visible:ring-landing-primary/50 focus-visible:outline-none"
                >
                  {t("cta")}
                </Link>
              </div>
              <div className="flex min-w-0 items-center justify-center border-t border-landing-line bg-landing-surface p-5 min-[900px]:border-t-0 min-[900px]:border-l md:p-8">
                <Facts k={k} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
