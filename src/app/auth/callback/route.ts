
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next");

  if (!code) {
    return NextResponse.redirect(new URL("/forgot?m=failed", url.origin));
  }

  const db = await createClient();
  const { error } = await db.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(new URL("/forgot?m=failed", url.origin));
  }

  const {
    data: { user },
    error: userError,
  } = await db.auth.getUser();

  if (userError || !user) {
    return NextResponse.redirect(new URL("/login?m=failed", url.origin));
  }

  // Password recovery takes priority for every account type.
  if (next === "/reset-password") {
    return NextResponse.redirect(
      new URL("/reset-password", url.origin)
    );
  }

  // Create partner application only after email confirmation.
  if (user.user_metadata?.account_type === "partner_applicant") {
    const organizationName = user.user_metadata.organization_name;
    const contactName = user.user_metadata.contact_name;

    if (
      typeof organizationName !== "string" ||
      organizationName.trim().length < 2 ||
      typeof contactName !== "string" ||
      contactName.trim().length < 2
    ) {
      return NextResponse.redirect(
        new URL("/partner/apply?m=application_failed", url.origin)
      );
    }

    const { error: applicationError } = await db
      .from("partner_applications")
      .upsert(
        {
          user_id: user.id,
          organization_name: organizationName.trim(),
          contact_name: contactName.trim(),
        },
        { onConflict: "user_id", ignoreDuplicates: true }
      );

    if (applicationError) {
      return NextResponse.redirect(
        new URL("/partner/apply?m=application_failed", url.origin)
      );
    }

    return NextResponse.redirect(
      new URL("/partner/apply?m=done", url.origin)
    );
  }

  return NextResponse.redirect(new URL("/account", url.origin));
}
