"use client";

import Link from "next/link";
import { useState } from "react";
import Logo from "@/components/logo";

type NavItem = { href: string; label: string };

export default function SiteHeader({
  links,
  langButtons,
  note,
}: {
  links: NavItem[];
  langButtons: React.ReactNode;
  note?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-md no-print">
      <div className="wrap flex h-16 items-center justify-between gap-3 sm:h-[4.25rem]">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 md:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            <span className="sr-only">Menu</span>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              {open ? (
                <path d="M6 6l12 12M18 6L6 18" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>
          <Logo size="md" priority />
        </div>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="nav-link">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden sm:block">{langButtons}</div>
          <Link href="/login" className="btn-ghost hidden sm:inline-flex">
            Log in
          </Link>
          <Link href="/register" className="btn !px-3 !py-2 text-xs sm:text-sm">
            Register
          </Link>
        </div>
      </div>

      {open && (
        <div id="mobile-nav" className="border-t border-slate-100 bg-white md:hidden">
          <nav className="wrap flex flex-col gap-1 py-3" aria-label="Mobile">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="rounded-xl px-3 py-3 text-sm font-medium text-slate-800 hover:bg-slate-50"
                onClick={() => setOpen(false)}
              >
                {l.label}
              </Link>
            ))}
            <div className="mt-2 border-t border-slate-100 pt-3">{langButtons}</div>
          </nav>
        </div>
      )}

      {note ? (
        <p className="border-t border-amber-100 bg-amber-50 px-4 py-2 text-center text-xs text-amber-900 sm:text-sm">
          {note}
        </p>
      ) : null}
    </header>
  );
}
