export const metadata = { title: "News and Events" };

export default function NewsPage() {
  return (
    <div className="bg-white">
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-dewel-neutral-900">News and Events</h1>
        <p className="mt-4 text-lg text-dewel-neutral-600">
          Programme updates, community events, and announcements from DEWEL.
        </p>
        <div className="mt-10 rounded-xl border border-dewel-neutral-200 bg-dewel-neutral-50 p-8 text-center text-dewel-neutral-600">
          No published items yet. Administrators can add news once the content
          management screens are enabled.
        </div>
      </div>
    </div>
  );
}
