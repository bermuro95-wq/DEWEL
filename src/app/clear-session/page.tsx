"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ClearSessionPage() {
  useEffect(() => {
    (async () => {
      try {
        const supabase = createClient();
        await supabase.auth.signOut();
      } catch {}
      try {
        localStorage.clear();
        sessionStorage.clear();
      } catch {}
      document.cookie.split(";").forEach((c) => {
        const name = c.split("=")[0].trim();
        if (!name) return;
        document.cookie = `${name}=; Max-Age=0; path=/`;
      });
      window.location.replace("/login");
    })();
  }, []);

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 p-6">
      <p className="text-sm text-slate-600">Signing out…</p>
    </main>
  );
}
