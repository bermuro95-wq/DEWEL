export const metadata = { title: "Health Education" };

export default function HealthEducationPage() {
  return (
    <div className="bg-white">
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-dewel-neutral-900">Health Education</h1>
        <p className="mt-4 text-lg text-dewel-neutral-600">
          Educational materials to support prevention, early warning, and healthy
          lifestyles. Content is maintained by DEWEL and will expand as materials
          are approved for publication.
        </p>
        <div className="mt-10 rounded-xl border border-dewel-neutral-200 bg-dewel-neutral-50 p-8 text-center text-dewel-neutral-600">
          Articles will appear here once published by administrators. Multilingual
          versions (English, Amharic, Afaan Oromo) are planned.
        </div>
      </div>
    </div>
  );
}
