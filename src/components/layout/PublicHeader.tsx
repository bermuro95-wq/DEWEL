"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Menu, X } from "lucide-react";
import { dictionaries, type Locale } from "@/lib/i18n/dictionaries";

const navigation = [
  { name: "Home", href: "/" },
  { name: "About", href: "/about" },
  { name: "Services", href: "/services" },
  { name: "Health Education", href: "/health-education" },
  { name: "News & Events", href: "/news" },
  { name: "Ambassadors", href: "/ambassadors" },
  { name: "Partners", href: "/partners" },
  { name: "Contact", href: "/contact" },
];

export function PublicHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [locale, setLocale] = useState<Locale>("en");
  const t = dictionaries[locale];
  const labels: Record<string, string> = {
    Home: t.home,
    About: t.about,
    Services: t.services,
    "Health Education": t.education,
    "News & Events": t.news,
    Ambassadors: t.ambassadors,
    Partners: t.partners,
    Contact: t.contact,
  };

  const chooseLocale = (value: string) => {
    const next = value as Locale;
    setLocale(next);
    document.cookie = `dewel_locale=${next}; path=/; max-age=31536000; samesite=lax`;
  };

  useEffect(() => {
    setMounted(true);
    const saved = document.cookie
      .split(";")
      .map((v) => v.trim())
      .find((v) => v.startsWith("dewel_locale="))
      ?.split("=")[1];
    if (saved === "am" || saved === "om" || saved === "en") setLocale(saved);
  }, []);

  // Lock body scroll when menu open
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileMenuOpen]);

  // Close on Escape
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileMenuOpen]);

  const mobileDrawer =
    mounted &&
    mobileMenuOpen &&
    createPortal(
      <div
        className="fixed inset-0 z-[100] lg:hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Main navigation"
      >
        {/* Backdrop */}
        <button
          type="button"
          aria-label="Close navigation menu"
          className="absolute inset-0 bg-dewel-navy/50"
          onClick={() => setMobileMenuOpen(false)}
        />

        {/* Panel — full screen on small phones, slide-over on larger */}
        <div className="absolute inset-y-0 right-0 flex w-full max-w-[100vw] flex-col bg-white shadow-2xl sm:max-w-sm">
          <div className="flex items-center justify-between border-b border-dewel-neutral-100 px-4 py-3">
            <Link
              href="/"
              className="flex items-center gap-2"
              onClick={() => setMobileMenuOpen(false)}
            >
              <Image
                src="/branding/dewel-logo-official.gif"
                unoptimized
                alt="DEWEL"
                width={48}
                height={48}
                className="h-12 w-12 object-contain"
              />
              <span className="text-base font-bold text-dewel-navy">DEWEL</span>
            </Link>
            <button
              type="button"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-dewel-neutral-700 hover:bg-dewel-neutral-100"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close menu"
            >
              <X className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto overscroll-contain px-3 py-4">
            <ul className="space-y-1">
              {navigation.map((item) => (
                <li key={item.name}>
                  <Link
                    href={item.href}
                    className="flex min-h-[48px] items-center rounded-xl px-4 text-base font-semibold text-dewel-neutral-900 hover:bg-dewel-neutral-50 active:bg-dewel-neutral-100"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {labels[item.name] || item.name}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-6 space-y-3 border-t border-dewel-neutral-100 pt-6">
              <label className="block px-4 text-xs font-medium uppercase tracking-wide text-dewel-neutral-500">
                {t.language}
              </label>
              <select
                aria-label="Language"
                value={locale}
                onChange={(e) => chooseLocale(e.target.value)}
                className="mx-4 mb-2 block w-[calc(100%-2rem)] rounded-lg border border-dewel-neutral-200 bg-white px-3 py-3 text-sm"
              >
                <option value="en">English</option>
                <option value="am">አማርኛ (Amharic)</option>
                <option value="om">Afaan Oromoo</option>
              </select>

              <Link
                href="/login"
                className="mx-4 flex min-h-[48px] items-center justify-center rounded-xl border border-dewel-neutral-200 text-base font-semibold text-dewel-neutral-900 hover:bg-dewel-neutral-50"
                onClick={() => setMobileMenuOpen(false)}
              >
                {t.login}
              </Link>
              <Link
                href="/register"
                className="mx-4 flex min-h-[48px] items-center justify-center rounded-xl bg-dewel-teal text-base font-semibold text-white hover:bg-dewel-teal-600"
                onClick={() => setMobileMenuOpen(false)}
              >
                {t.register}
              </Link>
            </div>
          </nav>
        </div>
      </div>,
      document.body
    );

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-dewel-neutral-200 bg-white shadow-sm">
        <nav
          className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:h-[4.5rem] sm:px-6 lg:px-8"
          aria-label="Global"
        >
          <Link
            href="/"
            aria-label="DEWEL home"
            className="flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dewel-teal"
          >
            <Image
              src="/branding/dewel-logo-official.gif"
              unoptimized
              alt="DEWEL"
              width={48}
              height={48}
              className="h-10 w-10 object-contain sm:h-12 sm:w-12"
              priority
            />
            <span className="hidden text-sm font-bold text-dewel-navy xs:inline sm:text-base">
              DEWEL
            </span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden items-center gap-x-4 lg:flex xl:gap-x-5">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="whitespace-nowrap text-sm font-medium text-dewel-neutral-700 transition-colors hover:text-dewel-navy"
              >
                {labels[item.name] || item.name}
              </Link>
            ))}
          </div>

          <div className="hidden items-center gap-2 lg:flex">
            <select
              aria-label="Language"
              value={locale}
              onChange={(e) => chooseLocale(e.target.value)}
              className="rounded-md border border-dewel-neutral-200 bg-white px-2 py-1.5 text-xs"
            >
              <option value="en">EN</option>
              <option value="am">አማ</option>
              <option value="om">OR</option>
            </select>
            <Link
              href="/login"
              className="px-3 py-2 text-sm font-semibold text-dewel-neutral-700 hover:text-dewel-navy"
            >
              {t.login}
            </Link>
            <Link
              href="/register"
              className="rounded-md bg-dewel-teal px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-dewel-teal-600"
            >
              {t.register}
            </Link>
          </div>

          {/* Mobile hamburger — visible below lg */}
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-dewel-neutral-800 hover:bg-dewel-neutral-100 lg:hidden"
            onClick={() => setMobileMenuOpen(true)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-menu"
            aria-label="Open main menu"
          >
            <Menu className="h-6 w-6" aria-hidden="true" />
          </button>
        </nav>
      </header>

      {mobileDrawer}
    </>
  );
}
