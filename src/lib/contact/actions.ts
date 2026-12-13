"use server";

import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

const contactSchema = z.object({
  fullName: z.string().min(2, "Name is required").max(120),
  email: z.string().email("Valid email is required"),
  phone: z.string().max(40).optional().or(z.literal("")),
  subject: z.string().min(2, "Subject is required").max(200),
  message: z.string().min(10, "Message must be at least 10 characters").max(5000),
  // Honeypot — bots fill this; humans leave empty
  website: z.string().max(0).optional().or(z.literal("")),
});

export type ContactFormState = {
  error?: string;
  success?: boolean;
  fieldErrors?: Record<string, string[]>;
};

export async function submitContactForm(
  _prev: ContactFormState,
  formData: FormData
): Promise<ContactFormState> {
  const raw = {
    fullName: String(formData.get("fullName") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    subject: String(formData.get("subject") ?? ""),
    message: String(formData.get("message") ?? ""),
    website: String(formData.get("website") ?? ""),
  };

  // Honeypot triggered
  if (raw.website) {
    return { success: true }; // silent success for bots
  }

  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      error: "Please check the form fields.",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const supabase = await createClient();

  const { error } = await supabase.from("contact_submissions").insert({
    full_name: parsed.data.fullName.trim(),
    email: parsed.data.email.trim().toLowerCase(),
    phone: parsed.data.phone?.trim() || null,
    subject: parsed.data.subject.trim(),
    message: parsed.data.message.trim(),
    status: "new",
  });

  if (error) {
    console.error("contact_submissions insert failed:", error.message);
    return {
      error:
        "Unable to send your message right now. Please try again later or use the email address listed on this page.",
    };
  }

  // Email/SMS notification to admins is deferred until a messaging provider is configured.
  return { success: true };
}
