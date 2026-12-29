import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import type { RoleCode } from "@/types/database";

/**
 * Require the user to be authenticated. Redirects to /login if not.
 */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

/**
 * Require the user to have at least one of the given roles.
 * Redirects to /login if not authenticated, or to /unauthorized if wrong role.
 */
export async function requireRole(...roles: RoleCode[]) {
  const user = await requireUser();
  const hasRole = roles.some((r) => user.roles.includes(r));
  if (!hasRole) {
    redirect("/unauthorized");
  }
  return user;
}

/**
 * Redirect the user to the appropriate dashboard based on their roles.
 */
export function getDashboardPath(roles: RoleCode[]): string {
  if (roles.includes("super_admin") || roles.includes("dewel_admin")) {
    return "/admin";
  }
  if (roles.includes("clinical_coordinator") || roles.includes("doctor") || roles.includes("nurse")) {
    return "/clinical";
  }
  if (roles.includes("programme_coordinator")) {
    return "/coordinator";
  }
  if (roles.includes("participant")) {
    return "/participant";
  }
  // Fallback
  return "/";
}
