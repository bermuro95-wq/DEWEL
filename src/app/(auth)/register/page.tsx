"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import Image from "next/image";
import { completeParticipantRegistration } from "@/lib/auth/register-actions";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("");
  const [occupation, setOccupation] = useState("");
  const [emergencyName, setEmergencyName] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");
  const [emergencyRelationship, setEmergencyRelationship] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<"confirm" | "done" | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const result = await completeParticipantRegistration({
        fullName,
        email,
        phone,
        password,
        dateOfBirth: dateOfBirth || undefined,
        gender: gender || undefined,
        city: city || undefined,
        region: region || undefined,
        occupation: occupation || undefined,
        emergencyName: emergencyName || undefined,
        emergencyPhone: emergencyPhone || undefined,
        emergencyRelationship: emergencyRelationship || undefined,
        consentAccepted: consent,
      });

      if (result.error) {
        setError(result.error);
        return;
      }

      if (result.needsEmailConfirm) {
        setSuccess("confirm");
        return;
      }

      setSuccess("done");
      router.refresh();
      router.replace("/participant");
    } catch (err) {
      console.error(err);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("Unexpected") || msg.includes("Server Components") || msg.includes("digest")) {
        setError(
          "Server error while registering. On Netlify, set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY under Site configuration → Environment variables, then trigger a new deploy. Also add https://dewel.netlify.app in Supabase → Authentication → URL configuration."
        );
      } else {
        setError(msg || "Registration could not be completed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  if (success === "confirm") {
    return (
      <div className="min-h-screen flex flex-col justify-center bg-dewel-neutral-50 px-4 py-12">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <div className="flex justify-center">
            <Image
            src="/branding/dewel-logo-official.gif"
            alt="DEWEL"
            width={72}
            height={72}
            unoptimized
            className="h-16 w-16 object-contain"
            priority
          />
          </div>
          <h1 className="mt-6 text-2xl font-bold text-dewel-neutral-900">
            Check your email
          </h1>
          <p className="mt-3 text-dewel-neutral-600">
            We sent a confirmation link to <strong>{email}</strong>. Please
            confirm your email to activate your account.
          </p>
          <p className="mt-4 text-sm text-dewel-neutral-500">
            After confirmation, your registration remains <strong>pending</strong>{" "}
            until a DEWEL administrator approves it and issues your DEWEL ID.
          </p>
          <Link
            href="/login"
            className="mt-8 inline-block text-sm font-semibold text-dewel-primary hover:text-dewel-primary-800"
          >
            Go to login
          </Link>
        </div>
      </div>
    );
  }

  if (success === "done") {
    return (
      <div className="min-h-screen flex flex-col justify-center bg-dewel-neutral-50 px-4 py-12">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <h1 className="text-2xl font-bold text-dewel-neutral-900">
            Registration submitted
          </h1>
          <p className="mt-3 text-dewel-neutral-600">
            Your account is pending administrative approval. You will receive a
            DEWEL ID once approved.
          </p>
          <p className="mt-2 text-sm text-dewel-neutral-500">Redirecting…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col justify-center bg-dewel-neutral-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-lg">
        <Link href="/" className="flex justify-center items-center gap-2">
          <Image
            src="/branding/dewel-logo-official.gif"
            alt="DEWEL"
            width={72}
            height={72}
            unoptimized
            className="h-16 w-16 object-contain"
            priority
          />
        </Link>
        <h1 className="mt-6 text-center text-2xl font-bold tracking-tight text-dewel-neutral-900">
          Participant Registration
        </h1>
        <p className="mt-2 text-center text-sm text-dewel-neutral-600">
          Secure enrolment for the DEWEL programme. Phone is the primary contact
          method.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-lg">
        <div className="bg-white px-6 py-8 shadow-sm rounded-xl border border-dewel-neutral-200 sm:px-10">
          <div className="rounded-md bg-dewel-primary-50 border border-dewel-primary-100 p-4 mb-6">
            <p className="text-sm text-dewel-primary-900">
              After registration, an administrator must approve your account
              before a unique DEWEL ID is issued. OTP messaging will be enabled
              once a provider is configured.
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            {error && (
              <div className="rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="fullName" className="label">
                Full legal name <span className="text-red-600">*</span>
              </label>
              <input
                id="fullName"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="input-field mt-1"
                autoComplete="name"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="phone" className="label">
                  Phone <span className="text-red-600">*</span>
                </label>
                <input
                  id="phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="input-field mt-1"
                  placeholder="+251…"
                  autoComplete="tel"
                />
              </div>
              <div>
                <label htmlFor="email" className="label">
                  Email <span className="text-red-600">*</span>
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
            </div>

            <div>
              <label htmlFor="password" className="label">
                Password <span className="text-red-600">*</span>
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field mt-1"
                autoComplete="new-password"
              />
              <p className="mt-1 text-xs text-dewel-neutral-500">
                At least 8 characters
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="dob" className="label">
                  Date of birth
                </label>
                <input
                  id="dob"
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label htmlFor="gender" className="label">
                  Gender
                </label>
                <select
                  id="gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="input-field mt-1"
                >
                  <option value="">Prefer not to say</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="city" className="label">
                  City
                </label>
                <input
                  id="city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label htmlFor="region" className="label">
                  Region
                </label>
                <input
                  id="region"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="input-field mt-1"
                />
              </div>
            </div>

            <div>
              <label htmlFor="occupation" className="label">
                Occupation
              </label>
              <input
                id="occupation"
                value={occupation}
                onChange={(e) => setOccupation(e.target.value)}
                className="input-field mt-1"
              />
            </div>

            <fieldset className="rounded-lg border border-dewel-neutral-200 p-4">
              <legend className="px-1 text-sm font-semibold text-dewel-neutral-800">
                Emergency contact (optional)
              </legend>
              <div className="mt-2 space-y-3">
                <input
                  placeholder="Full name"
                  value={emergencyName}
                  onChange={(e) => setEmergencyName(e.target.value)}
                  className="input-field"
                />
                <input
                  placeholder="Phone"
                  value={emergencyPhone}
                  onChange={(e) => setEmergencyPhone(e.target.value)}
                  className="input-field"
                />
                <input
                  placeholder="Relationship"
                  value={emergencyRelationship}
                  onChange={(e) => setEmergencyRelationship(e.target.value)}
                  className="input-field"
                />
              </div>
            </fieldset>

            <div className="flex items-start gap-3">
              <input
                id="consent"
                type="checkbox"
                required
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-dewel-neutral-300 text-dewel-primary focus:ring-dewel-primary"
              />
              <label htmlFor="consent" className="text-sm text-dewel-neutral-700">
                I have read the{" "}
                <Link href="/privacy" className="font-medium text-dewel-primary underline">
                  Privacy Notice
                </Link>{" "}
                and provide informed consent for DEWEL to process my information
                for programme enrolment and care coordination.{" "}
                <span className="text-red-600">*</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-2.5"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting…
                </>
              ) : (
                "Submit registration"
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-dewel-neutral-600">
            Already registered?{" "}
            <Link
              href="/login"
              className="font-semibold text-dewel-primary hover:text-dewel-primary-800"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
