"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Menu, X, LogOut } from "lucide-react";

export type DashNavItem = {
  name: string;
  href: string;
  icon?: React.ComponentType<{ className?: string }>;
};

export function DashboardShell({
  title,
  subtitle,
  nav,
  children,
  signOutAction,
  userLabel,
}: {
  title: string;
  subtitle?: string;
  nav: DashNavItem[];
  children: React.ReactNode;
  signOutAction: (formData?: FormData) => void | Promise<void>;
  userLabel?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const safeNav = Array.isArray(nav) ? nav : [];

  const drawer =
    mounted &&
    open &&
    typeof document !== "undefined"
      ? createPortal(
          <div className="fixed inset-0 z-[100] md:hidden" role="dialog" aria-modal="true">
            <button
              type="button"
              className="absolute inset-0 bg-slate-900/40"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
            />
            <div className="absolute inset-y-0 left-0 flex w-[min(100%,20rem)] flex-col bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <span className="font-bold text-slate-900">{title}</span>
                <button
                  type="button"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl hover:bg-slate-100"
                  onClick={() => setOpen(false)}
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto p-3">
                <ul className="space-y-1">
                  {safeNav.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className="flex min-h-[48px] items-center gap-3 rounded-xl px-3 text-sm font-medium text-slate-800 hover:bg-slate-50"
                      >
                        {item.icon ? (
                          <item.icon className="h-4 w-4 shrink-0 text-teal-700" />
                        ) : null}
                        {item.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
              <div className="border-t border-slate-100 p-3">
                <form action={signOutAction}>
                  <button
                    type="submit"
                    className="flex min-h-[48px] w-full items-center gap-2 rounded-xl px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </form>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:h-16 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-900 hover:bg-slate-100 md:hidden"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-6 w-6" />
            </button>
            <Link href={safeNav[0]?.href ?? "/"} className="flex min-w-0 items-center gap-2.5">
              <Image
                src="/branding/dewel-logo-header.png"
                alt="DEWEL"
                width={36}
                height={36}
                className="h-9 w-9 object-contain"
                unoptimized
              />
              <div className="min-w-0">
                <span className="block truncate text-sm font-bold text-slate-900">{title}</span>
                {subtitle ? (
                  <span className="hidden text-[10px] font-medium text-slate-500 sm:block">
                    {subtitle}
                  </span>
                ) : null}
              </div>
            </Link>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {userLabel ? (
              <span className="hidden max-w-[12rem] truncate rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 sm:inline">
                {userLabel}
              </span>
            ) : null}
            <form action={signOutAction} className="hidden sm:block">
              <button
                type="submit"
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
        <div className="border-t border-slate-100 md:hidden">
          <nav className="flex gap-2 overflow-x-auto px-3 py-2">
            {safeNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap"
              >
                {item.icon ? <item.icon className="h-3.5 w-3.5 text-teal-700" /> : null}
                {item.name}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      {drawer}
      <div className="mx-auto flex max-w-7xl gap-6 px-3 py-4 sm:gap-8 sm:px-6 sm:py-8 lg:px-8">
        <aside className="hidden w-60 shrink-0 md:block">
          <nav className="sticky top-24 space-y-1 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            {safeNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
              >
                {item.icon ? <item.icon className="h-4 w-4 text-teal-700" /> : null}
                {item.name}
              </Link>
            ))}
          </nav>
        </aside>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
