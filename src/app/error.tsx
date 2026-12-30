"use client";

import Logo from "@/components/logo";

export default function Error({ reset }: { reset: () => void }) {
  return (
    <div className="auth-shell">
      <div className="auth-card text-center">
        <Logo href="/" size="md" />
        <h1 className="mt-4 text-xl font-bold text-slate-900">Something went wrong</h1>
        <p role="alert" className="mt-2 text-sm text-slate-600">
          That did not work. Check your entries and try again.
        </p>
        <button type="button" className="btn mt-6" onClick={reset}>
          Try again
        </button>
      </div>
    </div>
  );
}
