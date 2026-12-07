"use client";

import { Check } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { discountedMonthly, PERIODS } from "../pricing";
import type { LandingPlan } from "../queries";

// Plan cards (prices from /admin/plans) with a prepaid-period switch, then Premium.
// Designer brief 2026-12-06: all cards look the same; one turns navy and lifts only
// while pointed at (devices with a mouse) or while it has keyboard focus. A new plan
// added in /admin/plans appears here by itself and the grid grows to four columns.
const focusRing = "focus-visible:ring-3 focus-visible:ring-landing-primary/50 focus-visible:outline-none";

// the card's look, normal → pointed at / focused (Tailwind's hover only fires with a real pointer)
const card =
  "group flex h-full min-w-0 flex-col rounded-3xl border border-landing-line bg-white px-6.5 py-7 transition-[background-color,color,transform,box-shadow] duration-250 hover:-translate-y-2 hover:border-transparent hover:bg-landing-header hover:text-white hover:shadow-[0_30px_60px_-28px_rgb(11_18_64/0.65)] has-focus-visible:-translate-y-2 has-focus-visible:border-transparent has-focus-visible:bg-landing-header has-focus-visible:text-white has-focus-visible:shadow-[0_30px_60px_-28px_rgb(11_18_64/0.65)] motion-reduce:hover:translate-y-0 motion-reduce:has-focus-visible:translate-y-0";
const soft =
  "text-landing-muted transition-colors group-hover:text-landing-on-dark-muted group-has-focus-visible:text-landing-on-dark-muted";
const button = cn(
  "mt-auto inline-flex h-13 w-full items-center justify-center rounded-xl border-[1.5px] border-landing-ink bg-white text-base font-bold text-landing-ink transition-colors group-hover:border-landing-primary group-hover:bg-landing-primary group-hover:text-white group-has-focus-visible:border-landing-primary group-has-focus-visible:bg-landing-primary group-has-focus-visible:text-white",
  focusRing,
);

function Feature({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      <Check
        className="mt-0.5 size-4 shrink-0 text-landing-primary transition-colors group-hover:text-landing-coral-light group-has-focus-visible:text-landing-coral-light"
        aria-hidden
      />
      <span>{children}</span>
    </li>
  );
}

function Divider() {
  return (
    <hr className="my-6 border-landing-divider transition-colors group-hover:border-white/12 group-has-focus-visible:border-white/12" />
  );
}

export function PricingSection({
  plans,
  contactEmail,
}: {
  plans: LandingPlan[];
  contactEmail: string | null;
}) {
  const t = useTranslations("landing.pricing");
  const locale = useLocale();
  const [months, setMonths] = useState<number>(1);
  const period = PERIODS.find((p) => p.months === months) ?? PERIODS[0];
  const money = (minor: number) => formatMoney(minor, `${locale}-GE`);
  const popular = plans.length > 1 ? plans[1].code : null;
  const cards = plans.length + 1;

  return (
    <div className="flex flex-col gap-10">
      <fieldset className="flex flex-col items-center">
        <legend className="sr-only">{t("periodLabel")}</legend>
        <div className="grid w-full max-w-xl grid-cols-2 gap-1 rounded-2xl bg-landing-surface p-1.5 sm:flex">
          {PERIODS.map((p) => (
            <label
              key={p.months}
              className="flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-landing-muted transition-colors has-checked:bg-white has-checked:text-landing-ink has-checked:shadow-sm has-focus-visible:ring-3 has-focus-visible:ring-landing-primary/50"
            >
              <input
                type="radio"
                name="period"
                value={p.months}
                checked={months === p.months}
                onChange={() => setMonths(p.months)}
                className="sr-only"
              />
              {p.months === 1 ? t("monthly") : t("months", { count: p.months })}
              {p.discount > 0 && (
                <span className="rounded-full bg-landing-coral-soft px-1.5 py-0.5 text-xs font-bold text-landing-coral-ink">
                  −{p.discount}%
                </span>
              )}
            </label>
          ))}
        </div>
      </fieldset>

      <ul
        className={cn(
          "grid grid-cols-1 items-stretch gap-4.5 min-[700px]:grid-cols-2",
          cards >= 4 ? "min-[1200px]:grid-cols-4" : "min-[1200px]:grid-cols-3",
        )}
      >
        {plans.map((p, i) => {
          const monthly = discountedMonthly(p.priceMinor, period.discount);
          const from = i === 0 ? 1 : (plans[i - 1].maxStaff ?? 0) + 1;
          const staff =
            p.maxStaff === null
              ? t("staffUnlimited")
              : from >= p.maxStaff
                ? t("staffExactly", { count: p.maxStaff })
                : t("staffRange", { from, to: p.maxStaff });
          const forWhom =
            p.maxStaff === null
              ? t("forAll")
              : from >= p.maxStaff
                ? t("forOne")
                : t("forTeam", { from, to: p.maxStaff });
          return (
            <li key={p.code}>
              <div className={card}>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-[21px] font-bold">{p.name}</h3>
                  {p.code === popular && (
                    <span className="rounded-full bg-landing-coral-soft px-2.5 py-1 text-xs font-bold whitespace-nowrap text-landing-coral-ink transition-colors group-hover:bg-landing-coral group-hover:text-landing-coral-deep group-has-focus-visible:bg-landing-coral group-has-focus-visible:text-landing-coral-deep">
                      {t("popular")}
                    </span>
                  )}
                </div>
                <p className={cn("mt-1 min-h-[42px] text-sm", soft)}>{forWhom}</p>
                <p className="mt-4">
                  <span className="text-[44px] leading-none font-bold tabular-nums">{money(monthly)}</span>{" "}
                  <span className={cn("text-[15px]", soft)}>{t("perMonth")}</span>
                </p>
                {period.discount > 0 ? (
                  <p className={cn("mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]", soft)}>
                    <s>{money(p.priceMinor)}</s>
                    <span>
                      {t("total", { total: money(monthly * period.months), months: period.months })}
                    </span>
                  </p>
                ) : (
                  <p className={cn("mt-2 text-[13px]", soft)}>{t("billedMonthly")}</p>
                )}
                <Divider />
                <ul className="mb-7 flex flex-col gap-2.5 text-[15px]">
                  <Feature>{staff}</Feature>
                  {p.smsPerMonth > 0 && <Feature>{t("sms", { count: p.smsPerMonth })}</Feature>}
                  {i === 0 && <Feature>{t("features.website")}</Feature>}
                  {i > 0 && <Feature>{t("features.marketingSms")}</Feature>}
                  {p.payroll && <Feature>{t("features.payroll")}</Feature>}
                </ul>
                <Link href="/signup" className={button}>
                  {t("choose")}
                </Link>
              </div>
            </li>
          );
        })}
        <li>
          <div className={card}>
            <h3 className="text-[21px] font-bold">{t("premium.name")}</h3>
            <p className={cn("mt-1 min-h-[42px] text-sm", soft)}>{t("premium.for")}</p>
            <p className="mt-4 flex min-h-11 items-end text-[23px] leading-tight font-bold whitespace-nowrap">
              {t("premium.price")}
            </p>
            <p className={cn("mt-2 text-[13px]", soft)}>{t("premium.priceNote")}</p>
            <Divider />
            <ul className="mb-7 flex flex-col gap-2.5 text-[15px]">
              {(["staff", "sms", "onboarding", "support"] as const).map((k) => (
                <Feature key={k}>{t(`premium.features.${k}`)}</Feature>
              ))}
            </ul>
            {contactEmail ? (
              <a href={`mailto:${contactEmail}`} className={button}>
                {t("contact")}
              </a>
            ) : (
              <Link href="/signup" className={button}>
                {t("choose")}
              </Link>
            )}
          </div>
        </li>
      </ul>
      <p className="text-center text-sm text-landing-muted">{t("footnote")}</p>
    </div>
  );
}
