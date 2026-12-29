import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata = {
  title: "About DEWEL",
};

export default function AboutPage() {
  return (
    <div className="bg-white">
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold tracking-tight text-dewel-neutral-900 sm:text-4xl">
          About DEWEL
        </h1>
        <p className="mt-6 text-lg text-dewel-neutral-600 leading-relaxed">
          DEWEL is a digital health management programme that supports
          participants through structured registration, clinical assessment,
          ongoing monitoring, and coordinated care pathways.
        </p>
        <p className="mt-4 text-dewel-neutral-600 leading-relaxed">
          The platform is being developed in association with EMBARK Consulting
          PLC to provide a secure, role-based environment for participants,
          healthcare professionals, and programme administrators.
        </p>
        <p className="mt-4 text-dewel-neutral-600 leading-relaxed">
          Detailed programme information, clinical criteria, partner facilities,
          and branding will be updated as DEWEL confirms final content and
          decisions. See the project documentation for outstanding client
          decisions.
        </p>
        <div className="mt-10">
          <Link
            href="/register"
            className="inline-flex items-center rounded-md bg-dewel-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-dewel-primary-800"
          >
            Register as a participant
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
