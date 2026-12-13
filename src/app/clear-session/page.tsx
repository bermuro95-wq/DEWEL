"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

/**
 * Emergency page for mobile browsers stuck with a bad Supabase session cookie.
 * Visit: https://dewel.netlify.app/clear-session
 */
export default function ClearSessionPage() {
  const [done, setDone] = useState(false);

  useEffect(() => {
    try {
      const keys = Object.keys(localStorage).filter(
        (k) => k.includes("sb-") || k.includes("supabase") || k.includes("auth")
      );
      keys.forEach((k) => localStorage.removeItem(k));
      sessionStorage.clear();
      document.cookie.split(";").forEach((c) => {
        const name = c.split("=")[0]?.trim();
        if (!name) return;
        document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
        document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=${window.location.hostname}`;
      });
    } finally {
      setDone(true);
    }
  }, []);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-white px-6 text-center">
      <h1 className="text-xl font-bold text-slate-900">Session cleared</h1>
      <p className="max-w-sm text-sm text-slate-600">
        {done
          ? "Local login data was removed. You can register or sign in again."
          : "Clearing…"}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href="/register"
          className="rounded-lg bg-[#0A4D68] px-4 py-3 text-sm font-semibold text-white"
        >
          Register
        </Link>
        <Link
          href="/login"
          className="rounded-lg border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-800"
        >
          Sign in
        </Link>
        <Link href="/" className="rounded-lg px-4 py-3 text-sm text-slate-600 underline">
          Home
        </Link>
      </div>
    </div>
  );
}
