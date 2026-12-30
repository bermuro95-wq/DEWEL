import { requestReset } from "../staff-actions";
import Logo from "@/components/logo";
import Link from "next/link";

export default async function Forgot({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { m } = await searchParams;
  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="mb-6 flex flex-col items-center text-center">
          <Logo href="/" size="lg" priority />
          <h1 className="mt-4 text-2xl font-bold text-slate-900">Reset password</h1>
          <p className="mt-1 text-sm text-slate-500">We will email a reset link if the account exists</p>
        </div>
        {m === "sent" ? (
          <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
            If the account exists, a reset link has been sent. Open it in this browser.
          </p>
        ) : null}
        <form action={requestReset} className="space-y-4">
          <label className="label">
            Email
            <input name="email" type="email" required autoComplete="email" className="field" />
          </label>
          <button type="submit" className="btn w-full">
            Send reset link
          </button>
        </form>
        <Link href="/login" className="mt-6 block text-center text-sm font-medium text-teal-700 hover:text-teal-900">
          Back to log in
        </Link>
      </div>
    </div>
  );
}
