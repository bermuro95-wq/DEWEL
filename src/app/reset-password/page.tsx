
import Logo from "@/components/logo";
import Link from "next/link";
import PasswordInput from "@/components/password-input";
import { updateRecoveryPassword } from "../public-actions";

const messages: Record<string, string> = {
  invalid: "Passwords must match and contain at least 10 characters.",
  failed: "The password could not be changed. Request a new reset link and try again.",
};

export default async function ResetPassword({
  searchParams,
}: {
  searchParams: Promise<{ m?: string }>;
}) {
  const { m = "" } = await searchParams;

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="mb-6 flex flex-col items-center text-center">
          <Logo href="/" size="lg" priority />

          <h1 className="mt-4 text-2xl font-bold text-slate-900">
            Choose a new password
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Create a strong password for your DEWEL account.
          </p>
        </div>

        {m && messages[m] && (
          <p
            role="alert"
            className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
          >
            {messages[m]}
          </p>
        )}

        <form action={updateRecoveryPassword} className="space-y-4">
          <PasswordInput
            name="password"
            label="New password"
            autoComplete="new-password"
            minLength={10}
            maxLength={128}
            placeholder="Enter new password"
          />

          <PasswordInput
            name="confirm_password"
            label="Confirm new password"
            autoComplete="new-password"
            minLength={10}
            maxLength={128}
            placeholder="Enter password again"
          />

          <button type="submit" className="btn w-full">
            Update password
          </button>
        </form>

        <Link
          href="/login"
          className="mt-6 block text-center text-sm font-medium text-teal-700 hover:text-teal-900"
        >
          Back to login
        </Link>
      </div>
    </div>
  );
}
