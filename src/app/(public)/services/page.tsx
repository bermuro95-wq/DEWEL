import Link from "next/link";
import {
  UserCheck,
  ClipboardList,
  Calendar,
  Building2,
  BookOpen,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";

export const metadata = { title: "Services" };

const services = [
  {
    icon: UserCheck,
    title: "Participant registration & portal",
    description:
      "Secure self-registration, profile management, approved records, appointments, and notifications for programme participants.",
  },
  {
    icon: ClipboardList,
    title: "Clinical assessment & records",
    description:
      "Structured medical histories, measurements, assessments, clinical notes, and document management for authorized professionals.",
  },
  {
    icon: Calendar,
    title: "Appointments & biweekly follow-ups",
    description:
      "Scheduling, reminders, follow-up tracking, and coordination of in-person, phone, and online check-ins.",
  },
  {
    icon: Building2,
    title: "Referrals",
    description:
      "Referral creation, status tracking, and outcome recording to partner healthcare facilities.",
  },
  {
    icon: BookOpen,
    title: "Health education",
    description:
      "Public health education resources and programme information to support informed participation.",
  },
  {
    icon: ShieldCheck,
    title: "Programme administration & reporting",
    description:
      "Registration approval, role management, announcements, and authorised programme reports.",
  },
];

export default function ServicesPage() {
  return (
    <div className="bg-white">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-dewel-neutral-900 sm:text-4xl">
            Services
          </h1>
          <p className="mt-4 text-lg text-dewel-neutral-600">
            DEWEL provides an integrated digital platform supporting
            participants, clinicians, and programme administrators.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <div
              key={s.title}
              className="rounded-xl border border-dewel-neutral-200 bg-white p-6 shadow-sm"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-dewel-primary-50 text-dewel-primary">
                <s.icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-dewel-neutral-900">
                {s.title}
              </h2>
              <p className="mt-2 text-sm text-dewel-neutral-600 leading-relaxed">
                {s.description}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-12 rounded-2xl bg-dewel-primary px-6 py-10 text-center sm:px-12">
          <h2 className="text-xl font-bold text-white">
            Ready to join the programme?
          </h2>
          <p className="mt-2 text-dewel-primary-100">
            Register to begin the secure enrolment process.
          </p>
          <Link
            href="/register"
            className="mt-6 inline-flex items-center rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-dewel-primary-800 hover:bg-dewel-primary-50"
          >
            Start registration
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
