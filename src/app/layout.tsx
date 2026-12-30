import "./globals.css";
import Link from "next/link";
import RoleMenu from "@/components/role-menu";
import { logo } from "@/lib/site";
import { getLang, languages, text } from "@/i18n";
import { setLanguage } from "@/i18n/actions";
export const metadata = { title: "DEWEL", description: "DEWEL digital health programme" };
export default async function Layout({ children }: { children: React.ReactNode }) {
  const lang = await getLang(), t = text[lang];
  const links = [["/about", t.about], ["/services", t.services], ["/content/education", t.education], ["/contact", t.contact], ["/login", t.login], ["/register", t.register]]
    .map(([h, l]) => <Link key={h} href={h} className="block py-2 hover:underline">{l}</Link>);
  return <html lang={lang}><body>
    <header className="border-b bg-white"><div className="wrap flex flex-wrap items-center justify-between gap-2 py-3">
      <Link href="/" className="text-xl font-bold text-brand">{logo ? <img src={logo} alt="DEWEL" className="h-10" /> : "DEWEL"}</Link>
      <nav className="hidden gap-5 md:flex">{links}</nav>
      <details className="md:hidden"><summary>Menu</summary><nav>{links}</nav></details>
      <form action={setLanguage} className="flex gap-2 text-sm">{Object.entries(languages).map(([k, l]) => <button key={k} name="lang" value={k} aria-pressed={k === lang} className={k === lang ? "font-bold" : "underline"}>{l}</button>)}</form>
    </div>{t.note && <p className="wrap pb-2 text-sm text-slate-600">{t.note}</p>}</header>
    <RoleMenu />
    <main>{children}</main>
    <footer className="mt-16 bg-brand py-8 text-white"><div className="wrap">DEWEL Digital Health Management System. This website is not an emergency service. <Link href="/privacy" className="underline">Privacy policy</Link></div></footer>
  </body></html>;
}
