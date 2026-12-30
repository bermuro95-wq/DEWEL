
import { applyStaff } from "../more-actions";
import PasswordInput from "@/components/password-input";

const messages: Record<string, string> = {
  done: "Application sent. Wait for approval.",
  invalid: "Check each field. Passwords must match and contain at least 10 characters.",
  failed: "Application failed. The email may already be registered.",
};

export default async function Apply({
  searchParams,
}: {
  searchParams: Promise<{ m?: string }>;
}) {
  const { m = "" } = await searchParams;
  const ready = !!process.env.NEXT_PUBLIC_SUPABASE_URL;

  return (
    <div className="wrap max-w-md space-y-3 py-12">
      <h1 className="text-2xl font-bold">Staff application</h1>

      <p role="status" aria-live="polite">
        {ready ? messages[m] ?? "" : "Applications are not open yet."}
      </p>

      {ready && (
        <form action={applyStaff} className="space-y-3">
          <input
            name="full_name"
            aria-label="Full name"
            placeholder="Full name"
            required
            minLength={2}
            maxLength={150}
            autoComplete="name"
            className="field"
          />

          <input
            name="email"
            type="email"
            aria-label="Email"
            placeholder="Email"
            required
            maxLength={254}
            autoComplete="email"
            className="field"
          />

          <PasswordInput
            name="password"
            label="Password"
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

          <label className="label">
            Requested role
            <select name="staff_role" aria-label="Role" required className="field">
              <option value="clinician">Clinician</option>
              <option value="nurse">Nurse</option>
            </select>
          </label>

          <p className="text-sm text-slate-500">
            All staff applications require approval before access is granted.
          </p>

          <button type="submit" className="btn w-full">
            Submit application
          </button>
        </form>
      )}
    </div>
  );
}
