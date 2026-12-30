
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) return response;

  const db = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));

        response = NextResponse.next({ request });

        list.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  await db.auth.getUser();

  return response;
}

export const config = {
  matcher: [
    "/portal",
    "/admin/:path*",
    "/account",
    "/report",
    "/system",
    "/profile",
    "/messages",
    "/clinical",
    "/schedule",
    "/records",
    "/reviews",
    "/enrolment-report",
    "/performance",
    "/referrals",
    "/followup-report",
    "/screening-report",
    "/questions",
    "/health-report",
    "/coordinator",
    "/login",
    "/baseline-assessment",
    "/partner/:path*",
    "/care",
    "/emergency",
  ],
};
