"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { AuthShell } from "@/components/layout/AuthShell";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(signInError.message);
        setLoading(false);
        return;
      }

      if (data.user) {
        let roles: string[] = [];
        const { data: roleRows, error: roleError } = await supabase
          .from("user_roles")
          .select("role_id")
          .eq("user_id", data.user.id);

        if (roleError) {
          setError(
            "Signed in, but DEWEL could not read your assigned role. " +
              "Please ask an administrator to check the user_roles read policy. " +
              `Details: ${roleError.message}`
          );
          setLoading(false);
          return;
        }

        if (roleRows?.length) {
          const roleIds = roleRows.map((r: { role_id: string }) => r.role_id);
          const { data: roleCodes, error: roleCodeError } = await supabase
            .from("roles")
            .select("code")
            .in("id", roleIds);
          if (roleCodeError) {
            setError(`Your role was found, but its definition could not be loaded: ${roleCodeError.message}`);
            setLoading(false);
            return;
          }
          roles = (roleCodes ?? []).map((r: { code: string }) => r.code);
        }

        let destination: string | null = null;
        if (roles.includes("super_admin") || roles.includes("dewel_admin")) {
          destination = "/admin";
        } else if (
          roles.includes("clinical_coordinator") ||
          roles.includes("doctor") ||
          roles.includes("nurse")
        ) {
          destination = "/clinical";
        } else if (roles.includes("programme_coordinator")) {
          destination = "/coordinator";
        } else if (roles.includes("participant")) {
          destination = "/participant";
        } else if (roles.includes("partner_facility")) {
          destination = "/partner";
        }

        if (!destination) {
          setError(
            "Login succeeded, but no DEWEL role is assigned yet. Contact a DEWEL administrator."
          );
          setLoading(false);
          return;
        }

        router.replace(destination);
        router.refresh();
        return;
      }

      router.push("/");
    } catch {
      setError("An unexpected error occurred. Please try again.");
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Sign in to DEWEL"
      subtitle="Access your participant portal or staff workspace"
    >
      <form className="space-y-5" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="email" className="label">
            Email address
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading}
            className="input-field mt-1.5"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label htmlFor="password" className="label">
            Password
          </label>
          <div className="relative mt-1.5">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              className="input-field pr-11"
              placeholder="••••••••"
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 flex items-center px-3 text-dewel-neutral-400 hover:text-dewel-navy"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {error && (
          <div
            className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
            role="alert"
          >
            {error}
          </div>
        )}

        <div className="flex justify-end">
          <Link
            href="/forgot-password"
            className="text-sm font-medium text-dewel-teal hover:text-dewel-teal-700"
          >
            Forgot password?
          </Link>
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full py-3">
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-dewel-neutral-500">
        Not registered yet?{" "}
        <Link href="/register" className="font-semibold text-dewel-teal hover:text-dewel-teal-700">
          Create an account
        </Link>
      </p>
      <p className="mt-4 text-center text-xs text-dewel-neutral-400">
        <Link href="/" className="hover:text-dewel-navy">
          ← Back to homepage
        </Link>
      </p>
    </AuthShell>
  );
}
