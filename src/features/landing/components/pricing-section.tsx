"use client";

import { Check } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { discountedMonthly, PERIODS } from "../pricing";
import type { LandingPlan } from "../queries";

// Plan cards (prices from /admin/plans) with a prepaid-period switch. The most
// popular plan is the navy card; every plan button leads to the free sign-up.
const focusRing = "focus-visible:ring-3 focus-visible:ring-landing-primary/50 focus-visible:outline-none";

function Feature({ children, dark }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <li className="flex items-start gap-2.5">
      <Check
        className={cn("mt-0.5 size-4 shrink-0", dark ? "text-landing-coral" : "text-landing-primary")}
        aria-hidden
      />
      <span>{children}</span>
    </li>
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
  const outline = cn(
    "h-12 w-full rounded-xl border-landing-ink bg-white text-base font-semibold text-landing-ink hover:bg-landing-surface",
    focusRing,
  );

  return (
    <div className="flex flex-col gap-10">
      <fieldset className="flex flex-col items-center">
        <legend className="sr-only">{t("periodLabel")}</legend>
        <div className="grid w-full max-w-xl grid-cols-2 gap-1 rounded-2xl bg-landing-surface p-1.5 sm:flex">
          {PERIODS.map((p) => (
            <label
              key={p.months}
              className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-landing-muted transition-colors has-checked:bg-white has-checked:text-landing-ink has-checked:shadow-sm has-focus-visible:ring-3 has-focus-visible:ring-landing-primary/50"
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

      <ul className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3">
        {plans.map((p, i) => {
          const monthly = discountedMonthly(p.priceMinor, period.discount);
          const from = i === 0 ? 1 : (plans[i - 1].maxStaff ?? 0) + 1;
          const dark = p.code === popular;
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
              <div
                className={cn(
                  "flex h-full min-w-0 flex-col gap-5 rounded-3xl border p-6 sm:p-7",
                  dark
                    ? "border-landing-header bg-landing-header text-white shadow-2xl shadow-landing-ink/30"
                    : "border-landing-line bg-white",
                )}
              >
                <div className="flex flex-col gap-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-xl font-bold">{p.name}</h3>
                    {dark && (
                      <span className="rounded-full bg-landing-coral px-3 py-1 text-xs font-bold whitespace-nowrap text-landing-ink">
                        {t("popular")}
                      </span>
                    )}
                  </div>
                  <p className={cn("text-sm", dark ? "text-white/75" : "text-landing-muted")}>{forWhom}</p>
                </div>
                <div className="flex flex-col gap-1">
                  <p>
                    <span className="text-5xl font-bold tabular-nums">{money(monthly)}</span>{" "}
                    <span className={cn("text-sm", dark ? "text-white/75" : "text-landing-muted")}>
                      {t("perMonth")}
                    </span>
                  </p>
                  {period.discount > 0 ? (
                    <p className="flex flex-wrap items-center gap-2 text-sm">
                      <s className={dark ? "text-white/60" : "text-landing-muted"}>{money(p.priceMinor)}</s>
                      <span className="rounded-full bg-landing-coral-soft px-2 py-0.5 text-xs font-bold text-landing-coral-ink">
                        {t("save", { percent: period.discount })}
                      </span>
                      <span className={dark ? "text-white/75" : "text-landing-muted"}>
                        {t("total", { total: money(monthly * period.months), months: period.months })}
                      </span>
                    </p>
                  ) : (
                    <p className={cn("text-sm", dark ? "text-white/75" : "text-landing-muted")}>
                      {t("billedMonthly")}
                    </p>
                  )}
                </div>
                <ul className="flex flex-1 flex-col gap-2.5 text-sm">
                  <Feature dark={dark}>{staff}</Feature>
                  {p.smsPerMonth > 0 && <Feature dark={dark}>{t("sms", { count: p.smsPerMonth })}</Feature>}
                  {i === 0 && <Feature dark={dark}>{t("features.website")}</Feature>}
                  {i > 0 && <Feature dark={dark}>{t("features.marketingSms")}</Feature>}
                  {p.payroll && <Feature dark={dark}>{t("features.payroll")}</Feature>}
                </ul>
                <Button
                  asChild
                  variant={dark ? "default" : "outline"}
                  className={
                    dark
                      ? cn(
                          "h-12 w-full rounded-xl bg-landing-primary text-base font-semibold text-white hover:bg-landing-primary-hover",
                          focusRing,
                        )
                      : outline
                  }
                >
                  <Link href="/signup">{t("choose")}</Link>
                </Button>
              </div>
            </li>
          );
        })}
        <li className="md:col-span-2 lg:col-span-1">
          <div className="flex h-full min-w-0 flex-col gap-5 rounded-3xl border border-landing-line bg-white p-6 sm:p-7">
            <div className="flex flex-col gap-1">
              <h3 className="text-xl font-bold">{t("premium.name")}</h3>
              <p className="text-sm text-landing-muted">{t("premium.for")}</p>
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-2xl font-bold break-words sm:text-3xl">{t("premium.price")}</p>
              <p className="text-sm text-landing-muted">{t("premium.priceNote")}</p>
            </div>
            <ul className="flex flex-1 flex-col gap-2.5 text-sm">
              {(["staff", "sms", "onboarding", "support"] as const).map((k) => (
                <Feature key={k}>{t(`premium.features.${k}`)}</Feature>
              ))}
            </ul>
            <Button asChild variant="outline" className={outline}>
              {contactEmail ? (
                <a href={`mailto:${contactEmail}`}>{t("contact")}</a>
              ) : (
                <Link href="/signup">{t("choose")}</Link>
              )}
            </Button>
          </div>
        </li>
      </ul>
      <p className="text-center text-sm text-landing-muted">{t("footnote")}</p>
    </div>
  );
}
