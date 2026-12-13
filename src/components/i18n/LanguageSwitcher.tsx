"use client";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/i18n/dictionaries";
export function LanguageSwitcher({ locale = "en" }: { locale?: Locale }) {
  const router = useRouter();
  return <label className="inline-flex items-center gap-2 text-sm"><span className="sr-only">Language</span><select aria-label="Language" defaultValue={locale} onChange={(e) => { document.cookie = `dewel_locale=${e.target.value}; path=/; max-age=31536000; samesite=lax`; router.refresh(); }} className="rounded-lg border border-dewel-neutral-200 bg-white px-2 py-1.5"><option value="en">English</option><option value="am">አማርኛ</option><option value="om">Afaan Oromo</option></select></label>;
}
