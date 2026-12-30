import { getT } from "@/i18n";
import PageText from "@/components/page-text";
import Highlights from "@/components/highlights";
import Logo from "@/components/logo";
import Link from "next/link";

const services = [
  ["Registration", "Join the programme and receive a DEWEL ID once approved."],
  ["Health assessments", "Authorised professionals record and review your health information."],
  ["Follow-up", "Scheduled check-ins and appointments."],
  ["Referrals", "Referral to a healthcare facility when a clinician advises it."],
];
const pending = [
  ["education", "Health education"],
  ["news", "News and events"],
  ["ambassadors", "Health ambassadors"],
  ["partners", "Partner organizations"],
];

export default async function Home() {
  const tr = await getT();
  return (
    <>
      <section className="hero-gradient relative overflow-hidden text-white">
        <div className="wrap relative grid items-center gap-10 py-16 sm:py-20 lg:grid-cols-2 lg:py-24">
          <div>
            <p className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-teal-100 backdrop-blur">
              Digital health programme
            </p>
            <h1 className="mt-5 max-w-xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
              {tr("Health follow-up that stays with you")}
            </h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-200 sm:text-lg">
              {tr("DEWEL’s programme for registration, health assessment, follow-up and referral.")}

            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/register" className="btn-light">
                {tr("Register as a participant")}
              </Link>
              <Link href="/login" className="btn-outline !border-white/30 !bg-transparent !text-white hover:!bg-white/10">
                {tr("Log in")}
              </Link>
            </div>
          </div>
          <div className="flex justify-center lg:justify-end">
            <div className="rounded-3xl border border-white/15 bg-white/10 p-6 shadow-2xl backdrop-blur-sm sm:p-8">
              <Logo href={null} size="xl" className="mx-auto drop-shadow-lg" priority />
              {/* Logo without link on hero decorative mark */}
            </div>
          </div>
        </div>
      </section>

      <section id="about" className="wrap py-14 sm:py-16">
        <h2 className="section-title">{tr("About DEWEL")}</h2>
        <p className="section-sub">The official description will be supplied by DEWEL.</p>
        <PageText slug="about" fallback="" />
      </section>

      <Highlights />

      <section id="services" className="bg-white py-14 sm:py-16">
        <div className="wrap">
          <h2 className="section-title">{tr("Services")}</h2>
          <p className="section-sub">Structured pathways for participants and clinical teams.</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {services.map(([title, desc]) => (
              <article key={title} className="card-hover">
                <div className="mb-3 h-1 w-10 rounded-full bg-accent" />
                <h3 className="text-lg font-semibold text-slate-900">{tr(title)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap py-14">
        <h2 className="section-title">Explore</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {pending.map(([id, title]) => (
            <Link key={id} href={`/content/${id}`} className="card-hover group block">
              <h3 className="font-semibold text-slate-900 group-hover:text-teal-800">{tr(title)}</h3>
              <p className="mt-2 text-sm text-teal-700">{tr("View")} →</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-t border-slate-200 bg-slate-50 py-14">
        <div className="wrap">
          <h2 className="section-title">{tr("Contact us")}</h2>
          <PageText slug="contact" fallback="Phone and address will be supplied by DEWEL." />
          <Link href="/contact" className="btn mt-6">
            Send a message
          </Link>
        </div>
      </section>
    </>
  );
}
