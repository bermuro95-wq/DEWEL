import Link from "next/link";
import Image from "next/image";
import { Mail, Phone, MapPin } from "lucide-react";

const footerNavigation = {
  programme: [
    { name: "About DEWEL", href: "/about" },
    { name: "Services", href: "/services" },
    { name: "Health Education", href: "/health-education" },
    { name: "Health Ambassadors", href: "/ambassadors" },
  ],
  resources: [
    { name: "News & Events", href: "/news" },
    { name: "Partner Organizations", href: "/partners" },
    { name: "Privacy Policy", href: "/privacy" },
    { name: "Contact Us", href: "/contact" },
  ],
  account: [
    { name: "Participant Login", href: "/login" },
    { name: "Register", href: "/register" },
  ],
};

export function PublicFooter() {
  return (
    <footer className="bg-[#0A4D68] text-white/80" aria-labelledby="footer-heading">
      <h2 id="footer-heading" className="sr-only">
        Footer
      </h2>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="xl:grid xl:grid-cols-3 xl:gap-8">
          {/* Brand */}
          <div className="space-y-6">
            <Link href="/" className="flex items-center gap-3">
              <Image
                src="/branding/dewel-logo-official.gif"
                unoptimized
                alt="DEWEL"
                width={112}
                height={112}
                sizes="112px"
                className="h-24 w-24 shrink-0 rounded-lg object-contain sm:h-28 sm:w-28"
              />

            </Link>
            <p className="text-sm leading-6 text-white/70 max-w-xs">
              Supporting healthier communities through early warning, education,
              coordinated care, and participant empowerment.
            </p>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#5BC0DE]" />
                <span>info@dewel.example</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-[#5BC0DE]" />
                <span>+251 XXX XXX XXX</span>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-[#5BC0DE] mt-0.5" />
                <span>Addis Ababa, Ethiopia</span>
              </div>
            </div>
          </div>

          {/* Links */}
          <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 sm:gap-8 xl:col-span-2 xl:mt-0">
            <div className="md:grid md:grid-cols-2 md:gap-8">
              <div>
                <h3 className="text-sm font-semibold leading-6 text-white">
                  Programme
                </h3>
                <ul role="list" className="mt-4 space-y-3">
                  {footerNavigation.programme.map((item) => (
                    <li key={item.name}>
                      <Link
                        href={item.href}
                        className="text-sm leading-6 text-white/70 hover:text-white transition-colors"
                      >
                        {item.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-10 md:mt-0">
                <h3 className="text-sm font-semibold leading-6 text-white">
                  Resources
                </h3>
                <ul role="list" className="mt-4 space-y-3">
                  {footerNavigation.resources.map((item) => (
                    <li key={item.name}>
                      <Link
                        href={item.href}
                        className="text-sm leading-6 text-white/70 hover:text-white transition-colors"
                      >
                        {item.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold leading-6 text-white">
                Account
              </h3>
              <ul role="list" className="mt-4 space-y-3">
                {footerNavigation.account.map((item) => (
                  <li key={item.name}>
                    <Link
                      href={item.href}
                      className="text-sm leading-6 text-white/70 hover:text-white transition-colors"
                    >
                      {item.name}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                <p className="text-xs text-white/50">
                  Associated with EMBARK Consulting PLC
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-8 flex flex-col sm:flex-row justify-between gap-4">
          <p className="text-xs leading-5 text-white/50">
            &copy; {new Date().getFullYear()} DEWEL. All rights reserved.
          </p>
          <p className="text-xs leading-5 text-white/50">
            Platform under active development. Not for clinical use until
            formally commissioned.
          </p>
        </div>
      </div>
    </footer>
  );
}
