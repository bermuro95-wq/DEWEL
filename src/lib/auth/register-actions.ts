"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export type RegistrationInput = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  dateOfBirth?: string;
  gender?: string;
  city?: string;
  region?: string;
  occupation?: string;
  emergencyName?: string;
  emergencyPhone?: string;
  emergencyRelationship?: string;
  consentAccepted: boolean;
};

/**
 * Complete participant registration (sign-up + profile enrichment).
 * Never throws to the client — always returns { error } or { success }.
 */
export async function completeParticipantRegistration(
  input: RegistrationInput
): Promise<{ error?: string; success?: boolean; needsEmailConfirm?: boolean }> {
  try {
    if (!input.consentAccepted) {
      return { error: "You must accept the Privacy Notice and informed consent." };
    }
    if (!input.fullName?.trim()) {
      return { error: "Full legal name is required." };
    }
    if (!input.phone?.trim()) {
      return { error: "Phone number is required." };
    }
    if (!input.email?.trim()) {
      return { error: "Email is required." };
    }
    if (!input.password || input.password.length < 8) {
      return { error: "Password must be at least 8 characters." };
    }

    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      (!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
        !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
    ) {
      return {
        error:
          "Server is missing Supabase configuration. In Vercel → Project Settings → Environment Variables, set NEXT_PUBLIC_SUPABASE_URL and either NEXT_PUBLIC_SUPABASE_ANON_KEY or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY for the active environment, then redeploy.",
      };
    }

    const supabase = await createClient();

    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        data: {
          full_name: input.fullName.trim(),
          phone: input.phone.trim(),
          consent_accepted: input.consentAccepted,
          consent_version: "2026-12-v1",
        },
      },
    });

    if (signUpError) {
      return { error: signUpError.message };
    }

    if (signUpData.user?.identities?.length === 0) {
      return {
        error:
          "An account with this email may already exist. Please sign in or use Forgot password.",
      };
    }

    const userId = signUpData.user?.id;
    if (!userId) {
      return { error: "Registration failed. Please try again." };
    }

    const hasSession = Boolean(signUpData.session);

    if (hasSession) {
      const { data: existing } = await supabase
        .from("participants")
        .select("id")
        .eq("user_id", userId)
        .maybeSingle();

      const participantPayload = {
        user_id: userId,
        full_legal_name: input.fullName.trim(),
        phone: input.phone.trim(),
        email: input.email.trim(),
        date_of_birth: input.dateOfBirth || null,
        gender: input.gender || null,
        city: input.city || null,
        region: input.region || null,
        occupation: input.occupation || null,
        registration_status: "pending" as const,
      };

      let participantId = existing?.id;

      if (existing?.id) {
        await supabase
          .from("participants")
          .update(participantPayload)
          .eq("id", existing.id);
      } else {
        const { data: created, error: createErr } = await supabase
          .from("participants")
          .insert(participantPayload)
          .select("id")
          .maybeSingle();
        if (createErr) {
          // Trigger may have created a row already — continue
          console.error("participant insert:", createErr.message);
        } else {
          participantId = created?.id;
        }
      }

      if (!participantId) {
        const { data: again } = await supabase
          .from("participants")
          .select("id")
          .eq("user_id", userId)
          .maybeSingle();
        participantId = again?.id;
      }

      if (participantId) {
        await supabase.from("consent_records").insert({
          participant_id: participantId,
          consent_version: "2026-12-v1",
          accepted: true,
        }).then(({ error }) => {
          if (error) console.error("consent:", error.message);
        });

        if (input.emergencyName?.trim() && input.emergencyPhone?.trim()) {
          await supabase.from("emergency_contacts").insert({
            participant_id: participantId,
            full_name: input.emergencyName.trim(),
            phone: input.emergencyPhone.trim(),
            relationship: input.emergencyRelationship?.trim() || null,
            is_primary: true,
          }).then(({ error }) => {
            if (error) console.error("emergency:", error.message);
          });
        }
      }
    }

    revalidatePath("/admin/registrations");
    revalidatePath("/admin");

    if (!hasSession) {
      return { success: true, needsEmailConfirm: true };
    }

    return { success: true, needsEmailConfirm: false };
  } catch (err) {
    console.error("completeParticipantRegistration:", err);
    const message =
      err instanceof Error ? err.message : "Unexpected registration error.";
    if (message.includes("Missing Supabase")) {
      return {
        error:
          "Supabase is not configured on the server. Set the Supabase public environment variables in Vercel for the active environment and redeploy.",
      };
    }
    return {
      error:
        "Registration could not be completed (" +
        message +
        "). Please try again or contact DEWEL support.",
    };
  }
}
