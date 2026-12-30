
import { applyPartner } from "../../partner-actions";

const messages: Record<string, string> = {
  done: "Your partner application has been submitted. Wait for DEWEL administrator approval.",
  "check-email": "Your account has been created. Check your email and confirm your address to submit your application.",
  invalid: "Please check your details. Your password must contain at least 10 characters.",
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
        <h1 className="mt-2 text-3xl font-bold">Healthcare facility partner application</h1>
        <p className="mt-2 text-sm text-slate-600">
          Register your healthcare organization to apply to join the DEWEL partner network.
          Your application must be reviewed by a DEWEL administrator.
        </p>
      </div>

      {m && (
        <p role="status" className="rounded-lg border p-3 text-sm">
          {messages[m] ?? "Please try again."}
        </p>
      )}

      <form action={applyPartner} className="card space-y-4">
        <div>
          <label htmlFor="organization_name" className="mb-1 block text-sm font-medium">
            Healthcare facility / organization name
          </label>
          <input
            id="organization_name"
            name="organization_name"
            required
            minLength={2}
            maxLength={200}
            className="field"
            placeholder="Enter organization name"
          />
        </div>

        <div>
          <label htmlFor="contact_name" className="mb-1 block text-sm font-medium">
            Contact person's full name
          </label>
          <input
            id="contact_name"
            name="contact_name"
            required
            minLength={2}
            maxLength={150}
            className="field"
            placeholder="Enter contact person's name"
          />
        </div>

        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium">
            Email address
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            className="field"
            placeholder="organization@example.com"
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-medium">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={10}
            className="field"
            placeholder="At least 10 characters"
          />
        </div>

        <button type="submit" className="btn w-full">
          Submit partner application
        </button>
      </form>

      <p className="text-sm text-slate-600">
        Already registered? <a href="/login" className="font-semibold underline">Log in</a>
      </p>
    </main>
  );
}
