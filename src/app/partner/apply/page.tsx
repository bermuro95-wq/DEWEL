
import { applyPartner } from "../../partner-actions";
import PasswordInput from "@/components/password-input";

const messages: Record<string, string> = {
  done: "Your partner application has been submitted. Wait for DEWEL administrator approval.",
  "check-email": "Your account has been created. Check your email and confirm your address to submit your application.",
  invalid: "Please check your details. Passwords must match and contain at least 10 characters.",
  failed: "Registration failed. The email may already be registered. Please try again.",
  application_failed: "Your account was created, but the application could not be saved. Please contact DEWEL support.",
};

export default async function PartnerApply({
  searchParams,
}: {
  searchParams: Promise<{ m?: string }>;
}) {
  const { m = "" } = await searchParams;

  return (
    <main className="wrap max-w-lg space-y-5 py-12">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">
          DEWEL Healthcare Network
        </p>
        <h1 className="mt-2 text-3xl font-bold">
          Healthcare facility partner application
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Register your healthcare organization to apply to join the DEWEL
          partner network. Your application must be reviewed by a DEWEL administrator.
        </p>
      </div>

      {m && (
        <p role="status" className="rounded-lg border p-3 text-sm">
          {messages[m] ?? "Please try again."}
        </p>
      )}

      <form action={applyPartner} className="card space-y-4">
        <label className="block text-sm font-medium">
          Healthcare facility / organization name
          <input
            name="organization_name"
            required
            minLength={2}
            maxLength={200}
            className="field"
            placeholder="Enter organization name"
          />
        </label>

        <label className="block text-sm font-medium">
          Contact person's full name
          <input
            name="contact_name"
            required
            minLength={2}
            maxLength={150}
            className="field"
            placeholder="Enter contact person's name"
          />
        </label>

        <label className="block text-sm font-medium">
          Email address
          <input
            name="email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            className="field"
            placeholder="organization@example.com"
          />
        </label>

        <PasswordInput
          name="password"
          label="Password"
          autoComplete="new-password"
          minLength={10}
          maxLength={128}
          placeholder="At least 10 characters"
        />

        <PasswordInput
          name="confirm_password"
          label="Confirm password"
          autoComplete="new-password"
          minLength={10}
          maxLength={128}
          placeholder="Enter your password again"
        />

        <button type="submit" className="btn w-full">
          Submit partner application
        </button>
      </form>

      <p className="text-sm text-slate-600">
        Already registered?{" "}
        <a href="/login" className="font-semibold underline">
          Log in
        </a>
      </p>
    </main>
  );
}
