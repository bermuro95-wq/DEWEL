
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");

  if (!code) redirect("/forgot?m=failed");

  const db = await createClient();
  const { error } = await db.auth.exchangeCodeForSession(code);

  if (error) redirect("/forgot?m=failed");

  const { data: { user }, error: userError } = await db.auth.getUser();

  if (userError || !user) redirect("/login?m=failed");

  // Create the partner application after email confirmation.
  // This does NOT grant the partner role.
  if (user.user_metadata?.account_type === "partner_applicant") {
    const organizationName = user.user_metadata.organization_name;
    const contactName = user.user_metadata.contact_name;

    if (
      typeof organizationName !== "string" ||
      organizationName.trim().length < 2 ||
      typeof contactName !== "string" ||
      contactName.trim().length < 2
    ) {
      redirect("/partner/apply?m=application_failed");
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
      redirect("/partner/apply?m=application_failed");
    }

    redirect("/partner/apply?m=done");
  }

  redirect("/account");
}
