
import { getT } from "@/i18n";
import { register } from "../actions";
import Logo from "@/components/logo";
import PasswordInput from "@/components/password-input";
import Link from "next/link";

const fields = [
  ["full_name", "Full legal name", "text"],
  ["date_of_birth", "Date of birth", "date"],
  ["phone", "Phone number", "tel"],
  ["email", "Email", "email"],
] as const;

const optional = [
  ["address", "Address"],
  ["city", "City"],
  ["region", "Region"],
  ["occupation", "Occupation"],
  ["emergency_name", "Emergency contact name"],
  ["emergency_phone", "Emergency contact phone"],
] as const;

const messages: Record<string, string> = {
  invalid: "Check each field, make sure both passwords match, and tick consent.",
  failed: "Registration failed. Try again.",
  done: "Submitted. Check your email if asked to confirm it, then wait for approval.",
};

export default async function Register({
  searchParams,
}: {
  searchParams: Promise<{ m?: string }>;
}) {
  const tr = await getT();
  const { m = "" } = await searchParams;

  const open =
    process.env.ALLOW_DEV_REGISTRATION === "true" &&
    !!process.env.NEXT_PUBLIC_SUPABASE_URL;

  return (
    <div className="auth-shell">
      <div className="auth-card max-w-lg">
        <div className="mb-6 flex flex-col items-center text-center">
          <Logo href="/" size="lg" priority />
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            {tr("Participant registration")}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Secure enrolment for the DEWEL programme
          </p>
        </div>

        <p
          role="status"
          aria-live="polite"
          className={`mb-4 rounded-xl border px-3 py-2 text-sm ${
            m === "done"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : m
                ? "border-amber-200 bg-amber-50 text-amber-900"
                : "border-slate-200 bg-slate-50 text-slate-700"
          }`}
        >
          {open
            ? messages[m] ?? "Test mode: enter made-up details only."
            : "Registration is not open yet."}
        </p>

        {open ? (
          <form action={register} className="space-y-4">
            {fields.map(([n, l, t]) => (
              <label key={n} className="label">
                {tr(l)}
                <input
                  name={n}
                  type={t}
                  required={
                    n !== "email" ||
                    process.env.PHONE_OTP_ENABLED !== "true"
                  }
                  className="field"
                  autoComplete={n === "email" ? "email" : "on"}
                />
              </label>
            ))}

            <PasswordInput
              name="password"
              label={tr("Password (10 or more characters)")}
              autoComplete="new-password"
              minLength={10}
              maxLength={128}
              placeholder="Create a password"
            />

            <PasswordInput
              name="confirm_password"
              label="Confirm password"
              autoComplete="new-password"
              minLength={10}
              maxLength={128}
              placeholder="Enter your password again"
            />

            {optional.map(([n, l]) => (
              <label key={n} className="label">
                {tr(l)}{" "}
                <span className="font-normal text-slate-400">(optional)</span>
                <input name={n} maxLength={200} className="field" />
              </label>
            ))}

            <label className="label">
              Gender <span className="font-normal text-slate-400">(optional)</span>
              <select name="gender" className="field">
                <option value="">Not given</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </label>

            <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
              <input
                type="checkbox"
                name="consent"
                required
                className="mt-1 h-4 w-4 rounded border-slate-300"
              />
              <span>I accept the draft test consent.</span>
            </label>

            <button type="submit" className="btn w-full">
              {tr("Register")}
            </button>
          </form>
        ) : null}

        <p className="mt-6 text-center text-sm text-slate-600">
          Already registered?{" "}
          <Link
            href="/login"
            className="font-semibold text-teal-700 hover:text-teal-900"
          >
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
