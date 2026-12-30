import Link from "next/link";
import Logo from "@/components/logo";
import { siteName, siteTagline } from "@/lib/site";

export default function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-slate-800 bg-[#0b1f3a] text-slate-300 no-print">
      <div className="wrap grid gap-10 py-12 md:grid-cols-3">
        <div className="space-y-4">
          <Logo href="/" size="lg" className="brightness-110" />
          <p className="text-sm font-semibold text-white">{siteName}</p>
          <p className="max-w-xs text-sm leading-relaxed text-slate-400">{siteTagline}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">Programme</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link href="/about" className="hover:text-white">About</Link></li>
            <li><Link href="/services" className="hover:text-white">Services</Link></li>
            <li><Link href="/content/education" className="hover:text-white">Health education</Link></li>
            <li><Link href="/contact" className="hover:text-white">Contact</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">Access</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link href="/login" className="hover:text-white">Log in</Link></li>
            <li><Link href="/register" className="hover:text-white">Register</Link></li>
            <li><Link href="/privacy" className="hover:text-white">Privacy policy</Link></li>
            <li><Link href="/staff-apply" className="hover:text-white">Staff access</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="wrap flex flex-col gap-2 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} DEWEL Digital Health Management System.</p>
          <p>This website is not an emergency service. In an emergency, contact local emergency services.</p>
        </div>
      </div>
    </footer>
  );
}
