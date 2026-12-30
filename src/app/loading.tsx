import Logo from "@/components/logo";

export default function Loading() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-4 py-16">
      <Logo href={null} size="lg" className="opacity-90" />
      <p className="text-sm font-medium text-slate-500">Loading…</p>
      <div className="h-1 w-32 overflow-hidden rounded-full bg-slate-200">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-teal-600" />
      </div>
    </div>
  );
}
