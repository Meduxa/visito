"use client";

import { ChevronDown, Globe, Menu, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import { BrandLogo } from "@/components/brand-logo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { cn } from "@/lib/utils";

// Front-page header (designer brief 2026-12-06): navy, sticky, logo + section links
// on the left; sign-in, the free-trial button and a small "KA" language menu on the
// right. It gets slimmer with a shadow once the page scrolls. Below 900px: logo,
// a short "start" button and a menu button that opens the links underneath.
const SECTIONS = ["features", "segments", "pricing", "faq"] as const;
const focusRing = "focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none";

function LanguageMenu({ wide }: { wide?: boolean }) {
  const t = useTranslations();
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={pending}
        aria-label={`${t("common.language")}: ${t(`languages.${locale as Locale}`)}`}
        className={cn(
          "inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/20 px-3 text-sm font-bold text-white hover:bg-white/10",
          wide && "min-w-24",
          focusRing,
        )}
      >
        <Globe className="size-4" aria-hidden />
        {locale.toUpperCase()}
        <ChevronDown className="size-3.5" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup
          value={locale}
          onValueChange={(next) =>
            startTransition(() => router.replace(pathname, { locale: next as Locale }))
          }
        >
          {routing.locales.map((l) => (
            <DropdownMenuRadioItem key={l} value={l} lang={l}>
              {t(`languages.${l}`)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function LandingHeader() {
  const t = useTranslations("landing");
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // the link of the section in the middle of the screen is lit
  useEffect(() => {
    const els = SECTIONS.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);

  // the phone menu closes on Escape and on a tap outside it
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const links = (phone: boolean) =>
    SECTIONS.map((id) => (
      <a
        key={id}
        href={`#${id}`}
        onClick={() => setOpen(false)}
        aria-current={active === id ? "location" : undefined}
        className={cn(
          "rounded-lg text-[15px] font-bold text-landing-nav transition-colors hover:text-white aria-[current=location]:text-white",
          phone ? "flex min-h-13 items-center border-b border-white/10 px-1" : "px-3 py-2",
          focusRing,
        )}
      >
        {t(`nav.${id}`)}
      </a>
    ));

  return (
    <header
      ref={ref}
      className={cn(
        "sticky top-0 z-30 bg-landing-header text-white transition-[box-shadow] duration-250",
        scrolled && "shadow-[0_12px_30px_-12px_rgb(8_15_56/0.55)]",
      )}
    >
      <div
        className={cn(
          "mx-auto flex max-w-6xl items-center gap-2 px-4 transition-[padding] duration-250",
          scrolled ? "py-2.5" : "py-4",
        )}
      >
        <Link href="/" className={cn("shrink-0 rounded-lg", focusRing)}>
          {/* "dark" turns the wordmark light on navy */}
          <span className="dark">
            <BrandLogo className="h-8" />
          </span>
        </Link>
        <nav aria-label={t("navLabel")} className="ml-6 hidden items-center gap-1 min-[900px]:flex">
          {links(false)}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/login"
            className={cn(
              "hidden h-11 items-center rounded-lg px-3 font-bold text-white hover:underline min-[900px]:inline-flex",
              focusRing,
            )}
          >
            {t("signIn")}
          </Link>
          <Link
            href="/signup"
            className={cn(
              "inline-flex h-11 items-center rounded-xl bg-landing-primary px-4 font-bold whitespace-nowrap text-white shadow-lg shadow-landing-primary/30 hover:bg-landing-primary-hover min-[900px]:px-5",
              focusRing,
            )}
          >
            <span className="min-[900px]:hidden">{t("ctaMobile")}</span>
            <span className="hidden min-[900px]:inline">{t("ctaShort")}</span>
          </Link>
          <span className="hidden min-[900px]:inline-flex">
            <LanguageMenu />
          </span>
          <button
            type="button"
            aria-label={t("menu")}
            aria-expanded={open}
            aria-controls="landing-menu"
            onClick={() => setOpen((o) => !o)}
            className={cn(
              "inline-flex size-11 items-center justify-center rounded-xl border border-white/20 hover:bg-white/10 min-[900px]:hidden",
              focusRing,
            )}
          >
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </div>
      {open && (
        <div id="landing-menu" className="border-t border-white/10 min-[900px]:hidden">
          <nav aria-label={t("navLabel")} className="mx-auto flex max-w-6xl flex-col px-4">
            {links(true)}
          </nav>
          <div className="mx-auto flex max-w-6xl gap-3 px-4 py-4">
            <Link
              href="/login"
              className={cn(
                "inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-white/25 font-bold hover:bg-white/10",
                focusRing,
              )}
            >
              {t("signIn")}
            </Link>
            <LanguageMenu wide />
          </div>
        </div>
      )}
    </header>
  );
}
