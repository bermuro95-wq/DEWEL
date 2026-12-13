export const metadata = { title: "Health Ambassadors" };

export default function AmbassadorsPage() {
  return (
    <div className="bg-white">
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-dewel-neutral-900">Health Ambassadors</h1>
        <p className="mt-4 text-lg text-dewel-neutral-600">
          Community health ambassadors support awareness, education, and linkage
          to DEWEL services.
        </p>
        <div className="mt-10 rounded-xl border border-dewel-neutral-200 bg-dewel-neutral-50 p-8 text-center text-dewel-neutral-600">
          Ambassador profiles will be listed here after DEWEL publishes approved
          content.
        </div>
      </div>
    </div>
  );
}
