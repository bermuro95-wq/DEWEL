import Link from "next/link";
import {
  HeartPulse,
  Users,
  ClipboardList,
  Calendar,
  ShieldCheck,
  ArrowRight,
  BookOpen,
  Building2,
  UserCheck,
  Activity,
  Stethoscope,
  LineChart,
} from "lucide-react";
import { FadeIn } from "@/components/motion/FadeIn";

const features = [
  {
    icon: UserCheck,
    title: "Participant registration",
    body: "Structured onboarding with consent, identity details and programme enrolment workflows.",
  },
  {
    icon: Stethoscope,
    title: "Clinical coordination",
    body: "Assessments, measurements, notes and health-status tracking for authorised clinicians.",
  },
  {
    icon: Calendar,
    title: "Appointments & follow-up",
    body: "Schedule visits, monitor biweekly follow-ups and keep care pathways visible.",
  },
  {
    icon: Building2,
    title: "Referrals & partners",
    body: "Coordinate referrals to partner facilities with clear status tracking.",
  },
  {
    icon: ShieldCheck,
    title: "Privacy by design",
    body: "Role-based access, audit metadata and secure document handling for sensitive data.",
  },
  {
    icon: LineChart,
    title: "Programme reporting",
    body: "Aggregate operational views for administrators and programme coordinators.",
  },
];

const stats = [
  { label: "Secure role-based access", value: "8+", sub: "role types" },
  { label: "Care workflows", value: "6", sub: "core modules" },
  { label: "Languages prepared", value: "3", sub: "EN · AM · OM" },
  { label: "Platform focus", value: "100%", sub: "healthcare ops" },
];

export default function HomePage() {
  return (
    <div className="bg-white">
      {/* Hero */}
      <section className="relative overflow-hidden bg-dewel-navy">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-24 top-0 h-72 w-72 rounded-full bg-dewel-teal/20 blur-3xl" />
          <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-dewel-teal/10 blur-3xl" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:48px_48px]" />
        </div>

        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-2 lg:items-center lg:px-8 lg:py-28">
          <FadeIn>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-dewel-teal-200">
              <HeartPulse className="h-3.5 w-3.5" />
              Digital Health Management
            </p>
            <h1 className="mt-5 text-balance text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Coordinated care for healthier communities
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-dewel-navy-200">
              DEWEL connects participants, clinicians and programme teams in one
              secure platform for registration, clinical follow-up, referrals and
              operational reporting.
            </p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link href="/register" className="btn-primary bg-dewel-teal-500 px-6 py-3 text-base">
                Register as participant
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center justify-center rounded-xl border border-white/20 px-6 py-3 text-base font-semibold text-white transition hover:bg-white/10"
              >
                Learn about DEWEL
              </Link>
            </div>
          </FadeIn>

          <FadeIn delay={0.12} className="relative">
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { icon: Users, title: "Participants", text: "Enrolment & profiles" },
                { icon: Activity, title: "Clinical status", text: "Manual authorised updates" },
                { icon: ClipboardList, title: "Follow-ups", text: "Biweekly pathways" },
                { icon: BookOpen, title: "Education", text: "Awareness resources" },
              ].map((card) => (
                <div
                  key={card.title}
                  className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm"
                >
                  <div className="mb-3 inline-flex rounded-xl bg-dewel-teal/20 p-2.5 text-dewel-teal-200">
                    <card.icon className="h-5 w-5" />
                  </div>
                  <p className="font-semibold text-white">{card.title}</p>
                  <p className="mt-1 text-sm text-dewel-navy-200">{card.text}</p>
                </div>
              ))}
            </div>
          </FadeIn>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-dewel-neutral-200 bg-dewel-neutral-50">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 md:grid-cols-4 sm:px-6 lg:px-8">
          {[
            { icon: Users, label: "Participant-centred" },
            { icon: ShieldCheck, label: "Secure & private" },
            { icon: ClipboardList, label: "Structured care" },
            { icon: Calendar, label: "Coordinated follow-up" },
          ].map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-3 text-sm font-medium text-dewel-neutral-700"
            >
              <span className="inline-flex rounded-lg bg-white p-2 shadow-sm ring-1 ring-dewel-neutral-200">
                <item.icon className="h-4 w-4 text-dewel-teal" />
              </span>
              {item.label}
            </div>
          ))}
        </div>
      </section>

      {/* Stats */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((s, i) => (
              <FadeIn key={s.label} delay={i * 0.05}>
                <div className="card text-center sm:text-left">
                  <p className="text-3xl font-bold text-dewel-navy">{s.value}</p>
                  <p className="mt-1 text-sm font-semibold text-dewel-neutral-800">
                    {s.label}
                  </p>
                  <p className="mt-1 text-xs text-dewel-neutral-500">{s.sub}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="bg-dewel-neutral-50 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <h2 className="section-title">Built for real care programmes</h2>
            <p className="section-sub">
              Practical modules for registration, clinical work, operations and
              reporting — designed for DEWEL teams and partners.
            </p>
          </FadeIn>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => (
              <FadeIn key={f.title} delay={i * 0.04}>
                <div className="card-hover h-full">
                  <div className="mb-4 inline-flex rounded-xl bg-dewel-teal-50 p-3 text-dewel-teal">
                    <f.icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-semibold text-dewel-navy">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-dewel-neutral-500">
                    {f.body}
                  </p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* About + CTA */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <FadeIn>
              <h2 className="section-title">About the DEWEL programme</h2>
              <p className="mt-4 text-lg leading-relaxed text-dewel-neutral-600">
                DEWEL supports participants through structured registration,
                clinical assessment, ongoing monitoring and coordinated care
                pathways with authorised professionals.
              </p>
              <p className="mt-4 leading-relaxed text-dewel-neutral-500">
                The platform is operated with EMBARK Consulting PLC partners and
                is designed for secure, role-appropriate access to programme
                information.
              </p>
              <Link
                href="/about"
                className="mt-6 inline-flex items-center text-sm font-semibold text-dewel-teal hover:text-dewel-teal-700"
              >
                Read more about the programme
                <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </FadeIn>
            <FadeIn delay={0.1}>
              <div className="rounded-2xl border border-dewel-teal-100 bg-gradient-to-br from-dewel-teal-50 to-white p-8">
                <h3 className="text-xl font-bold text-dewel-navy">
                  Ready to get started?
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-dewel-neutral-600">
                  Participants can register online. Staff access is granted by
                  DEWEL administrators after approval.
                </p>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <Link href="/register" className="btn-primary">
                    Create account
                  </Link>
                  <Link href="/contact" className="btn-secondary">
                    Contact DEWEL
                  </Link>
                </div>
              </div>
            </FadeIn>
          </div>
        </div>
      </section>
    </div>
  );
}
