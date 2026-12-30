import "./globals.css";
import Link from "next/link";
import RoleMenu from "@/components/role-menu";
import SiteHeader from "@/components/site-header";
import SiteFooter from "@/components/site-footer";
import { getLang, languages, text } from "@/i18n";
import { setLanguage } from "@/i18n/actions";

export const metadata = {
  title: "DEWEL | Digital Health Management",
  description: "DEWEL — Diseases Early Warning and Education in Life Style",
};

export default async function Layout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const t = text[lang];
  const links = [
    { href: "/about", label: t.about },
    { href: "/services", label: t.services },
    { href: "/content/education", label: t.education },
    { href: "/contact", label: t.contact },
  ];

  const langButtons = (
    <form action={setLanguage} className="flex flex-wrap gap-1">
      {Object.entries(languages).map(([k, label]) => (
        <button
          key={k}
          name="lang"
          value={k}
          type="submit"
          aria-pressed={k === lang}
          className={
            k === lang
              ? "rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white"
              : "rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
          }
        >
          {label}
        </button>
      ))}
    </form>
  );

  return (
    <html lang={lang}>
      <body className="flex min-h-dvh flex-col">
        <SiteHeader links={links} langButtons={langButtons} note={t.note || undefined} />
        <RoleMenu />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
