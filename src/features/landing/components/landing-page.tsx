import {
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  Link2,
  Lock,
  MessageCircle,
  Plus,
  Scissors,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { BrandLogo } from "@/components/brand-logo";
import { CompanyFooter } from "@/components/company-footer";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { APP_NAME } from "@/lib/app";
import { COMPANY } from "@/lib/company";
import { cn } from "@/lib/utils";
import type { LandingPlan } from "../queries";
import { HeroShowcase } from "./hero-showcase";
import { PricingSection } from "./pricing-section";
import { ToothIcon } from "./tooth-icon";

const FEATURES = [
  { key: "website", icon: Link2, tint: "violet" },
  { key: "booking", icon: CalendarDays, tint: "coral" },
  { key: "sms", icon: MessageCircle, tint: "cyan" },
  { key: "clients", icon: Users, tint: "plain" },
  { key: "checkout", icon: Wallet, tint: "violet" },
  { key: "team", icon: ShieldCheck, tint: "coral" },
  { key: "dental", icon: ToothIcon, tint: "cyan" },
  { key: "privacy", icon: Lock, tint: "plain" },
] as const;
const TINTS = {
  violet: "bg-landing-soft text-landing-primary",
  coral: "bg-landing-coral-soft text-landing-coral-ink",
  cyan: "bg-landing-cyan-soft text-landing-cyan-ink",
  plain: "bg-landing-surface text-landing-ink",
} as const;
const FAQ = ["card", "phone", "sms", "data", "switch", "dental"] as const;
const LOCALES = [
  ["ka", "ქართული"],
  ["en", "English"],
  ["ru", "Русский"],
] as const;

const focusRing = "focus-visible:ring-3 focus-visible:ring-landing-primary/50 focus-visible:outline-none";
const primaryButton = cn(
  "h-12 rounded-xl bg-landing-primary px-6 text-base font-semibold text-white shadow-lg shadow-landing-primary/25 hover:bg-landing-primary-hover",
  focusRing,
);

function SectionHead({
  kicker,
  title,
  text,
  center,
  id,
}: {
  kicker: string;
  title: string;
  text?: string;
  center?: boolean;
  id?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-3", center ? "items-center text-center" : "max-w-2xl")}>
      <p className="text-sm font-semibold text-landing-primary">{kicker}</p>
      <h2 id={id} className="text-3xl leading-tight font-bold text-balance text-landing-ink md:text-4xl">
        {title}
      </h2>
      {text && <p className="text-landing-muted">{text}</p>}
    </div>
  );
}

function Chip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap",
        className,
      )}
    >
      {children}
    </span>
  );
}

const Dot = ({ className }: { className?: string }) => (
  <span aria-hidden className={cn("size-2 shrink-0 rounded-full bg-landing-coral", className)} />
);

// Visito's own front page (visito.ge), from the designer's redesign (2026-12):
// what it does and for whom, the real calendar and reports, prices and
// questions, with one action everywhere: start the free trial. Always light.
export async function LandingPage({ plans, demoUrl }: { plans: LandingPlan[]; demoUrl: string | null }) {
  const t = await getTranslations("landing");
  const locale = await getLocale();
  const contactEmail = COMPANY.email;
  const contactPhone = COMPANY.phone;
  const start = (
    <Button asChild className={primaryButton}>
      <Link href="/signup">{t("cta")}</Link>
    </Button>
  );

  const segments = [
    {
      key: "salon",
      icon: Sparkles,
      art: (
        <div className="flex max-w-60 flex-wrap gap-2">
          {["10:00", "11:30", "12:00", "14:30"].map((time, i) => (
            <Chip key={time} className={i % 3 === 0 ? "bg-white text-landing-ink" : "bg-white/20 text-white"}>
              {i % 3 === 0 && <Dot />}
              {time}
            </Chip>
          ))}
        </div>
      ),
    },
    {
      key: "barber",
      icon: Scissors,
      art: (
        <div className="flex items-center gap-2">
          <Chip className="bg-white/20 text-white">{t("segments.barber.bio")}</Chip>
          <ArrowRight className="size-4 text-white" aria-hidden />
          <Chip className="bg-white text-landing-ink">
            <Dot />
            {t("segments.barber.booked")} · 18:30
          </Chip>
        </div>
      ),
    },
    {
      key: "dental",
      icon: ToothIcon,
      art: (
        <div className="flex w-full max-w-64 flex-col gap-2">
          {[1, 2].map((n) => (
            <div key={n} className="flex items-center gap-2">
              <Chip className="w-24 bg-white/20 text-white">{t("segments.chair", { n })}</Chip>
              <span
                className={cn(
                  "flex h-6 flex-1 items-center gap-1.5 rounded-md px-2 text-xs font-semibold",
                  n === 1 ? "bg-white text-landing-ink" : "bg-white/30",
                )}
              >
                {n === 1 && (
                  <>
                    <Dot />
                    09:00–10:30
                  </>
                )}
              </span>
            </div>
          ))}
        </div>
      ),
    },
  ] as const;

  return (
    <div className="flex flex-1 flex-col overflow-x-clip bg-landing-bg text-landing-ink">
      {/* "dark" gives the language menu and the sign-in button their light-on-dark look */}
      <header className="dark sticky top-0 z-30 bg-landing-header text-foreground">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3">
          <Link href="/" className={cn("mr-auto shrink-0 rounded-lg", focusRing)}>
            {/* narrow phones: just the mark, so the bar never pushes the page wider */}
            <BrandLogo variant="mark" className="h-8 sm:hidden" />
            <BrandLogo className="hidden h-8 sm:block" />
          </Link>
          <nav aria-label={t("navLabel")} className="mr-4 hidden items-center gap-1 lg:flex">
            {(["features", "segments", "pricing", "faq"] as const).map((id) => (
              <a
                key={id}
                href={`#${id}`}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-semibold text-white/85 hover:text-white",
                  focusRing,
                )}
              >
                {t(`nav.${id}`)}
              </a>
            ))}
          </nav>
          <LanguageSwitcher />
          <Button variant="ghost" asChild className="h-10 font-semibold text-white">
            <Link href="/login">{t("signIn")}</Link>
          </Button>
          <Button asChild className={cn(primaryButton, "hidden h-10 sm:inline-flex")}>
            <Link href="/signup">{t("ctaShort")}</Link>
          </Button>
        </div>
      </header>

      <main>
        {/* hero: the real calendar and reports take turns on the right */}
        <section
          id="top"
          className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-12 pb-20 md:pt-16 lg:grid-cols-[1fr_1.1fr] lg:pb-24"
        >
          <div className="flex flex-col gap-6">
            <Chip className="self-start border border-landing-line bg-white px-3.5 py-1.5 text-landing-ink">
              <Dot />
              {t("hero.kicker")}
            </Chip>
            <h1 className="text-4xl leading-tight font-bold text-balance md:text-5xl">{t("hero.title")}</h1>
            <p className="text-lg text-landing-muted">{t("hero.subtitle")}</p>
            <div className="flex flex-wrap items-center gap-3">
              {start}
              <Button
                variant="outline"
                asChild
                className={cn(
                  "h-12 rounded-xl border-landing-line bg-white px-6 text-base font-semibold text-landing-ink hover:bg-landing-surface",
                  focusRing,
                )}
              >
                <a href="#how">{t("hero.how")}</a>
              </Button>
            </div>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-landing-muted">
              {(["noCard", "allFeatures", "excel"] as const).map((k) => (
                <li key={k} className="flex items-center gap-1.5">
                  <Check className="size-4 text-landing-primary" aria-hidden />
                  {t(`hero.${k}`)}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative">
            <div
              aria-hidden
              className="absolute -inset-3 rounded-3xl bg-landing-soft lg:-inset-6 lg:left-12"
            />
            <div className="relative">
              <HeroShowcase />
            </div>
          </div>
        </section>

        <section
          id="segments"
          aria-labelledby="segments-title"
          className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-24"
        >
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <SectionHead id="segments-title" kicker={t("segments.kicker")} title={t("segments.title")} />
            <p className="max-w-xs text-landing-muted">{t("segments.text")}</p>
          </div>
          <ul className="mt-10 grid gap-6 md:grid-cols-3">
            {segments.map(({ key, icon: Icon, art }) => (
              <li
                key={key}
                className="overflow-hidden rounded-3xl border border-landing-line bg-white shadow-sm transition-shadow hover:shadow-lg"
              >
                <div
                  aria-hidden
                  className="relative flex h-36 flex-col justify-between overflow-hidden bg-linear-to-br from-brand-indigo to-brand-cyan p-4"
                >
                  <span className="absolute -right-6 -bottom-10 size-32 rounded-full bg-white/10" />
                  <span className="flex items-start justify-between">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-white text-landing-primary">
                      <Icon className="size-5" />
                    </span>
                    <Dot className="size-3" />
                  </span>
                  <span className="relative">{art}</span>
                </div>
                <div className="flex flex-col gap-3 p-6">
                  <h3 className="text-xl font-bold">{t(`segments.${key}.title`)}</h3>
                  <p className="text-sm text-landing-muted">{t(`segments.${key}.text`)}</p>
                  <div className="flex flex-wrap gap-2">
                    {(["a", "b"] as const).map((tag) => (
                      <Chip key={tag} className="bg-landing-soft text-landing-primary">
                        {t(`segments.${key}.tags.${tag}`)}
                      </Chip>
                    ))}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section id="how" className="scroll-mt-20 border-y border-landing-line bg-white">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-20 md:grid-cols-2">
            <div className="flex flex-col gap-5">
              <SectionHead kicker={t("page.kicker")} title={t("page.title")} text={t("page.text")} />
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-xl border border-landing-line bg-landing-surface px-4 py-2.5 text-sm">
                  <Link2 className="size-4 text-landing-primary" aria-hidden />
                  <span>
                    <b>{t("page.address")}</b>
                    <span className="text-landing-muted">.visito.ge</span>
                  </span>
                </span>
                {demoUrl && (
                  <a
                    href={demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      "inline-flex items-center gap-1 rounded-lg text-sm font-semibold text-landing-primary hover:underline",
                      focusRing,
                    )}
                  >
                    {t("page.example")}
                    <ArrowRight className="size-4" aria-hidden />
                  </a>
                )}
              </div>
            </div>
            <ol className="flex flex-col gap-3">
              {([1, 2, 3] as const).map((n) => (
                <li
                  key={n}
                  className="flex items-start gap-4 rounded-2xl border border-landing-line bg-landing-bg p-5"
                >
                  <span
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-xl font-bold text-white",
                      n === 3 ? "bg-landing-coral" : "bg-landing-primary",
                    )}
                  >
                    {n}
                  </span>
                  <div className="flex flex-col gap-1">
                    <h3 className="font-bold">{t(`page.steps.${n}.title`)}</h3>
                    <p className="text-sm text-landing-muted">{t(`page.steps.${n}.text`)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-24 pb-20">
          <div className="rounded-3xl border border-landing-primary/15 bg-landing-soft p-6 md:p-8">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <SectionHead kicker={t("features.kicker")} title={t("features.title")} />
              <p className="max-w-xs text-landing-muted">{t("features.subtitle")}</p>
            </div>
            <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map(({ key, icon: Icon, tint }) => (
                <li
                  key={key}
                  className="flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
                >
                  <span className={cn("flex size-10 items-center justify-center rounded-xl", TINTS[tint])}>
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="font-bold">{t(`features.${key}.title`)}</h3>
                  <p className="text-sm text-landing-muted">{t(`features.${key}.text`)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-24">
          <div className="grid items-center gap-8 rounded-3xl bg-landing-header p-8 text-white md:grid-cols-2 md:p-12">
            <div className="flex flex-col gap-3">
              <p className="text-sm font-semibold text-landing-coral">{t("yours.kicker")}</p>
              <h2 className="text-3xl leading-tight font-bold text-balance">{t("yours.title")}</h2>
              <p className="text-white/75">{t("yours.text")}</p>
            </div>
            <ul className="flex flex-col gap-3">
              {(["noCompetitors", "export", "delete"] as const).map((k) => (
                <li
                  key={k}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 font-semibold"
                >
                  <Dot />
                  {t(`yours.${k}`)}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-24">
          <SectionHead center kicker={t("steps.kicker")} title={t("steps.title")} />
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {([1, 2, 3] as const).map((n) => (
              <li
                key={n}
                className="relative flex flex-col rounded-3xl border border-landing-line bg-white shadow-sm"
              >
                <div
                  aria-hidden
                  className={cn(
                    "relative flex h-32 items-center justify-center overflow-hidden rounded-t-3xl",
                    n === 1 && "bg-landing-primary",
                    n === 2 && "bg-landing-coral",
                    n === 3 && "bg-landing-header",
                  )}
                >
                  <Chip className="absolute top-3 left-3 bg-white/20 text-white">
                    {t("steps.step", { n })}
                  </Chip>
                  {n === 1 && (
                    <>
                      <span className="flex size-14 items-center justify-center rounded-full bg-white text-landing-primary shadow-lg">
                        <UserPlus className="size-6" />
                      </span>
                      <Chip className="absolute right-3 bottom-3 bg-white text-landing-ink">
                        <Clock className="size-3.5" />
                        {t("steps.minutes")}
                      </Chip>
                    </>
                  )}
                  {n === 2 && (
                    <>
                      <span className="flex -space-x-2">
                        {[
                          "bg-white text-landing-coral-ink",
                          "bg-landing-ink text-white",
                          "bg-landing-soft text-landing-primary",
                        ].map((c) => (
                          <span
                            key={c}
                            className={cn(
                              "flex size-11 items-center justify-center rounded-full ring-2 ring-landing-coral",
                              c,
                            )}
                          >
                            <User className="size-5" />
                          </span>
                        ))}
                        <span className="flex size-11 items-center justify-center rounded-full border-2 border-dashed border-landing-ink bg-white text-landing-ink">
                          <Plus className="size-5" />
                        </span>
                      </span>
                      <Chip className="absolute right-3 bottom-3 bg-white text-landing-ink">
                        {t("steps.excel")}
                      </Chip>
                    </>
                  )}
                  {n === 3 && (
                    <>
                      <span className="flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm text-landing-ink shadow-lg">
                        <Link2 className="size-4 text-landing-primary" />
                        <b>{t("page.address")}</b>
                        <span className="-ml-2 text-landing-muted">.visito.ge</span>
                      </span>
                      <span className="absolute right-3 bottom-3 flex gap-1.5">
                        <Chip className="bg-landing-coral text-landing-ink">Instagram</Chip>
                        <Chip className="bg-white text-landing-ink">QR</Chip>
                      </span>
                    </>
                  )}
                </div>
                <div className="flex flex-col gap-2 p-6">
                  <h3 className="text-lg font-bold">{t(`steps.${n}.title`)}</h3>
                  <p className="text-sm text-landing-muted">{t(`steps.${n}.text`)}</p>
                </div>
                {n < 3 && (
                  <span
                    aria-hidden
                    className="absolute top-32 -right-5 z-10 hidden size-8 -translate-y-1/2 items-center justify-center rounded-full border border-landing-line bg-white text-landing-primary shadow md:flex"
                  >
                    <ArrowRight className="size-4" />
                  </span>
                )}
              </li>
            ))}
          </ol>
        </section>

        <section id="pricing" className="scroll-mt-20 border-y border-landing-line bg-white">
          <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-20">
            <SectionHead
              center
              kicker={t("pricing.kicker")}
              title={t("pricing.title")}
              text={plans.length > 0 ? t("pricing.subtitle") : undefined}
            />
            {plans.length > 0 ? (
              <PricingSection plans={plans} contactEmail={contactEmail || null} />
            ) : (
              <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 rounded-3xl border border-landing-line p-8 text-center">
                <h3 className="text-lg font-bold">{t("pricing.trialTitle")}</h3>
                <p className="text-landing-muted">{t("pricing.soon")}</p>
                {start}
              </div>
            )}
          </div>
        </section>

        <section
          id="faq"
          className="mx-auto grid max-w-6xl scroll-mt-20 gap-10 px-4 py-24 lg:grid-cols-[2fr_3fr]"
        >
          <div className="flex flex-col gap-6">
            <SectionHead kicker={t("faq.kicker")} title={t("faq.title")} text={t("faq.subtitle")} />
            {contactEmail && (
              <div className="relative overflow-hidden rounded-3xl bg-landing-header p-6 text-white">
                <span
                  aria-hidden
                  className="absolute -top-10 -right-10 size-28 rounded-full bg-landing-coral"
                />
                <h3 className="relative text-lg font-bold">{t("faq.more.title")}</h3>
                <p className="relative mt-1 text-sm text-white/75">{t("faq.more.text")}</p>
                <Button
                  asChild
                  className="relative mt-4 h-10 rounded-xl bg-white font-semibold text-landing-ink hover:bg-white/90"
                >
                  <a href={`mailto:${contactEmail}`}>
                    {t("faq.more.cta")}
                    <ArrowRight aria-hidden />
                  </a>
                </Button>
              </div>
            )}
          </div>
          <div className="flex flex-col gap-3">
            {FAQ.map((k, i) => (
              <details
                key={k}
                className="group rounded-2xl border border-landing-line bg-white open:border-landing-primary/30 open:bg-landing-soft"
              >
                <summary
                  className={cn(
                    "flex min-h-14 cursor-pointer list-none items-center gap-4 rounded-2xl px-4 py-3 font-semibold [&::-webkit-details-marker]:hidden",
                    focusRing,
                  )}
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-landing-surface text-sm font-bold text-landing-muted group-open:bg-landing-primary group-open:text-white">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="flex-1">{t(`faq.${k}.q`)}</span>
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-landing-soft text-landing-primary transition-transform group-open:rotate-180 group-open:bg-white">
                    <ArrowRight className="size-4 rotate-90" aria-hidden />
                  </span>
                </summary>
                <p className="px-4 pb-4 pl-[4.25rem] text-sm leading-relaxed text-landing-muted">
                  {t(`faq.${k}.a`)}
                </p>
              </details>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-24">
          <div className="relative overflow-hidden rounded-3xl bg-landing-primary px-6 py-14 text-center text-white">
            <span
              aria-hidden
              className="absolute -top-16 -right-16 size-48 rounded-full bg-landing-coral/90"
            />
            <span
              aria-hidden
              className="absolute -bottom-24 -left-16 size-56 rounded-full bg-landing-primary-hover/60"
            />
            <div className="relative flex flex-col items-center gap-3">
              <h2 className="text-3xl leading-tight font-bold text-balance md:text-4xl">
                {t("final.title")}
              </h2>
              <p className="text-white/85">{t("final.text")}</p>
              <Button
                asChild
                className={cn(
                  "mt-3 h-12 rounded-xl bg-white px-6 text-base font-semibold text-landing-primary hover:bg-white/90",
                  focusRing,
                )}
              >
                <Link href="/signup">{t("cta")}</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* "dark" turns the company details and links light on the navy background */}
      <footer className="dark bg-landing-ink text-sm text-muted-foreground">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-[1.2fr_1fr_1.4fr]">
          <div className="flex flex-col gap-4">
            <BrandLogo className="h-7 self-start" />
            <p className="max-w-xs leading-relaxed">{t("footer.tagline")}</p>
          </div>
          <div className="flex flex-col gap-3">
            {(contactEmail || contactPhone) && (
              <>
                <h2 className="font-semibold text-foreground">{t("footer.contact")}</h2>
                {contactEmail && (
                  <a href={`mailto:${contactEmail}`} className="hover:text-foreground">
                    {contactEmail}
                  </a>
                )}
                {contactPhone && (
                  <a href={`tel:${contactPhone.replace(/\s/g, "")}`} className="hover:text-foreground">
                    {contactPhone}
                  </a>
                )}
              </>
            )}
          </div>
          <div className="flex flex-col gap-3">
            <h2 className="font-semibold text-foreground">{t("footer.legal")}</h2>
            {/* company details, card marks, legal links (card payment providers check these) */}
            <CompanyFooter contacts={false} />
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-5">
            <span className="mr-auto">
              © {new Date().getFullYear()} {APP_NAME}
            </span>
            <nav aria-label={t("footer.languages")} className="flex gap-2">
              {LOCALES.map(([l, name], i) => (
                <span key={l} className="flex gap-2">
                  {i > 0 && <span aria-hidden>·</span>}
                  <Link
                    href="/"
                    locale={l}
                    aria-current={l === locale ? "page" : undefined}
                    className={cn("hover:text-foreground aria-[current=page]:text-foreground", focusRing)}
                  >
                    {name}
                  </Link>
                </span>
              ))}
            </nav>
            <Link href="/login" className="underline hover:text-foreground">
              {t("signIn")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
