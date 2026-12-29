"use client";

import Link from "next/link";
import { useState } from "react";
import { HeartPulse, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/reset-password`;
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo }
      );

      if (resetError) {
        setError(resetError.message);
        setLoading(false);
        return;
      }

      setSent(true);
    } catch {
      setError("Unable to send reset email. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="min-h-screen flex flex-col justify-center bg-dewel-neutral-50 px-4 py-12">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <h1 className="text-2xl font-bold text-dewel-neutral-900">
            Check your email
          </h1>
          <p className="mt-3 text-dewel-neutral-600">
            If an account exists for <strong>{email}</strong>, we sent a password
            reset link. Follow the link to choose a new password.
          </p>
          <Link
            href="/login"
            className="mt-8 inline-block text-sm font-semibold text-dewel-primary"
          >
            Back to login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col justify-center bg-dewel-neutral-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <Link href="/" className="flex justify-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-dewel-primary text-white">
            <HeartPulse className="h-7 w-7" />
          </div>
        </Link>
        <h1 className="mt-6 text-center text-2xl font-bold text-dewel-neutral-900">
          Reset password
        </h1>
        <p className="mt-2 text-center text-sm text-dewel-neutral-600">
          Enter the email associated with your DEWEL account.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white px-6 py-8 shadow-sm rounded-xl border border-dewel-neutral-200 sm:px-10">
          <form className="space-y-5" onSubmit={handleSubmit}>
            {error && (
              <div className="rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
                {error}
              </div>
            )}
            <div>
              <label htmlFor="email" className="label">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field mt-1"
                autoComplete="email"
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending…
                </>
              ) : (
                "Send reset link"
              )}
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-dewel-neutral-600">
            <Link href="/login" className="font-semibold text-dewel-primary">
              Back to login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
