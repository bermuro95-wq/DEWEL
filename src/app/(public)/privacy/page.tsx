export const metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <div className="bg-white">
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8 prose prose-neutral">
        <h1 className="text-3xl font-bold tracking-tight text-dewel-neutral-900">
          Privacy Notice
        </h1>
        <p className="mt-4 text-dewel-neutral-600 leading-relaxed">
          This is a placeholder privacy notice for the DEWEL Digital Health
          Management System. The final privacy policy and informed consent
          documents must be approved by DEWEL Administration (the data
          controller) before production use.
        </p>
        <h2 className="mt-8 text-xl font-semibold text-dewel-neutral-900">
          Data controller
        </h2>
        <p className="mt-2 text-dewel-neutral-600">
          DEWEL Administration is identified as the data controller. Technical
          infrastructure is provided in association with EMBARK Consulting PLC.
        </p>
        <h2 className="mt-8 text-xl font-semibold text-dewel-neutral-900">
          Information we process
        </h2>
        <p className="mt-2 text-dewel-neutral-600">
          The platform may process identity and contact information, programme
          registration details, clinical assessments and measurements, appointment
          and follow-up records, and communication preferences — only as needed
          for programme delivery and only accessible according to role-based
          permissions and Row Level Security.
        </p>
        <h2 className="mt-8 text-xl font-semibold text-dewel-neutral-900">
          Your rights
        </h2>
        <p className="mt-2 text-dewel-neutral-600">
          Participants may request access to their approved information, update
          permitted profile details, and submit withdrawal requests through the
          approved DEWEL procedure. Withdrawal does not automatically erase
          medical records that must be retained under applicable policy.
        </p>
        <p className="mt-8 text-sm text-dewel-neutral-500">
          This page will be replaced with the approved legal text once provided
          by the client. See docs/CLIENT_DECISIONS_REQUIRED.md.
        </p>
      </div>
    </div>
  );
}
