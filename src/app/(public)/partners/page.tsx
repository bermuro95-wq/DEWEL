export const metadata = { title: "Partner Organizations" };

export default function PartnersPage() {
  return (
    <div className="bg-white">
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-dewel-neutral-900">Partner Organizations</h1>
        <p className="mt-4 text-lg text-dewel-neutral-600">
          Healthcare facilities and organisations collaborating with DEWEL.
          Partner facility user access is enabled only after formal arrangements
          are confirmed.
        </p>
        <div className="mt-10 rounded-xl border border-dewel-neutral-200 bg-dewel-neutral-50 p-8 text-center text-dewel-neutral-600">
          Partner listings will appear here when approved by DEWEL administration.
        </div>
      </div>
    </div>
  );
}
