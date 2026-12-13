"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("DEWEL application error:", error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-12">
      <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xl shadow-slate-900/5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
          <AlertTriangle className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-teal-700">DEWEL system notice</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">We couldn&apos;t load this page</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">An unexpected server error occurred. Your account and saved data have not been deleted. Please try again. If the problem continues, share the error reference below with your DEWEL administrator.</p>
        {error.digest ? (
          <p className="mt-5 rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs text-slate-600">Error reference: {error.digest}</p>
        ) : null}
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <button onClick={() => reset()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800">
            <RefreshCw className="h-4 w-4" /> Try again
          </button>
          <Link href="/" className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
            <Home className="h-4 w-4" /> Homepage
          </Link>
        </div>
      </section>
    </main>
  );
}
