
import { getT } from "@/i18n";
import { login, logout } from "../actions";
import Logo from "@/components/logo";
import Link from "next/link";

const messages: Record<string, string> = {
  blocked: "Your account is not active. Contact DEWEL.",
  failed: "Email or password is incorrect.",
  denied: "Your account cannot open that page.",
  nodash: "Signed in. There is no dashboard for your role yet.",
};

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ m?: string }>;
}) {
  const tr = await getT();
  const { m = "" } = await searchParams;
  const ready = !!process.env.NEXT_PUBLIC_SUPABASE_URL;

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="mb-6 flex flex-col items-center text-center">
          <Logo href="/" size="lg" priority />

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            {tr("Log in")}
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Access your DEWEL workspace
          </p>
        </div>

        {m && messages[m] ? (
          <p
            role="status"
            className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
          >
            {messages[m]}
          </p>
        ) : null}

        {!ready ? (
          <p
            role="status"
            className="mb-4 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
          >
            Login is not configured yet. Set{" "}
            <code className="text-xs">NEXT_PUBLIC_SUPABASE_URL</code> to enable
            sign-in.
          </p>
        ) : null}

        <form action={login} className="space-y-4">
          <label className="label">
            {tr("Email")}
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              disabled={!ready}
              className="field"
            />
          </label>

          <label className="label">
            {tr("Password")}
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
              disabled={!ready}
              className="field"
            />
          </label>

          <button
            type="submit"
            className="btn w-full"
            disabled={!ready}
          >
            {tr("Log in")}
          </button>
        </form>

        <div className="mt-6 space-y-3 text-center text-sm">
          {ready && (
            <Link
              href="/forgot"
              className="block font-medium text-teal-700 hover:text-teal-900"
            >
              {tr("Forgot password?")}
            </Link>
          )}

          <div className="border-t border-slate-100 pt-4">
            <Link
              href="/register"
              className="font-medium text-slate-800 hover:text-teal-800"
            >
              New participant? Register
            </Link>
          </div>
        </div>

        {ready && m && m !== "failed" ? (
          <form
            action={logout}
            className="mt-6 border-t border-slate-100 pt-4 text-center"
          >
            <button type="submit" className="btn-ghost text-sm">
              Log out
            </button>
          </form>
        ) : null}
      </div>
    </div>
  );
}
