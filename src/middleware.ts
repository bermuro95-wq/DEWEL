import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

function dashboardForRoleCodes(codes: string[]) {
  if (codes.includes("super_admin") || codes.includes("dewel_admin")) return "/admin";
  if (
    codes.includes("clinical_coordinator") ||
    codes.includes("doctor") ||
    codes.includes("nurse")
  )
    return "/clinical";
  if (codes.includes("programme_coordinator")) return "/coordinator";
  if (codes.includes("participant")) return "/participant";
  if (codes.includes("partner_facility")) return "/partner";
  return null;
}

/**
 * Session refresh + route protection.
 * Must never throw — bad/expired mobile cookies previously caused
 * "Application error: a server-side exception" only on phones.
 */
export async function middleware(request: NextRequest) {
  try {
    let response = NextResponse.next({ request });

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const supabaseAnonKey =
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

    const path = request.nextUrl.pathname;
    const protectedPrefixes = [
      "/admin",
      "/clinical",
      "/coordinator",
      "/participant",
      "/partner",
    ];
    const isProtected = protectedPrefixes.some(
      (prefix) => path === prefix || path.startsWith(`${prefix}/`)
    );
    const isAuthPage = path === "/login" || path === "/register";

    if (!supabaseUrl || !supabaseAnonKey) {
      if (isProtected) {
        const loginUrl = request.nextUrl.clone();
        loginUrl.pathname = "/login";
        loginUrl.searchParams.set("redirect", path);
        return NextResponse.redirect(loginUrl);
      }
      return response;
    }

    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    });

    // Invalid/expired refresh tokens on phones must not crash the request
    let user: { id: string } | null = null;
    try {
      const { data, error } = await supabase.auth.getUser();
      if (!error && data.user) {
        user = data.user;
      } else if (error) {
        // Clear broken auth cookies so the next request is clean
        const broken = request.cookies
          .getAll()
          .filter(
            (c) => c.name.includes("sb-") && c.name.includes("auth-token")
          );
        for (const c of broken) {
          response.cookies.set(c.name, "", { path: "/", maxAge: 0 });
        }
      }
    } catch {
      user = null;
    }

    if (isProtected && !user) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("redirect", path);
      return NextResponse.redirect(loginUrl);
    }

    // Logged-in users visiting login/register → send to their dashboard
    // Do not hard-fail if roles cannot be loaded
    if (isAuthPage && user) {
      let roleCodes: string[] = [];
      try {
        // Read the schema-backed tables directly. The project migrations do not
        // define get_my_role_codes(), so relying on that RPC caused needless failures.
        const { data: roleRows, error: roleRowsError } = await supabase
          .from("user_roles")
          .select("role_id")
          .eq("user_id", user.id);
        if (!roleRowsError && roleRows?.length) {
          const ids = roleRows.map((r: { role_id: string }) => r.role_id);
          const { data: roleCodeRows, error: roleCodeError } = await supabase
            .from("roles")
            .select("code")
            .in("id", ids);
          if (!roleCodeError) {
            roleCodes = (roleCodeRows ?? []).map((r: { code: string }) => r.code);
          }
        }
      } catch {
        roleCodes = [];
      }

      const destination = dashboardForRoleCodes(roleCodes);
      // If roles unknown, let them stay on login/register instead of crashing
      if (destination) {
        const targetUrl = request.nextUrl.clone();
        targetUrl.pathname = destination;
        targetUrl.search = "";
        return NextResponse.redirect(targetUrl);
      }
      return response;
    }

    return response;
  } catch (err) {
    console.error("middleware error (swallowed):", err);
    return NextResponse.next({ request });
  }
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|branding|images|icons|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
