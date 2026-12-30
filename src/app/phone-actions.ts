
"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const Phone = z.string().regex(/^\+[0-9]{9,15}$/);
const Code = z.string().regex(/^[0-9]{4,10}$/);

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 600,
};

function requireEnabled() {
  if (process.env.PHONE_OTP_ENABLED !== "true") {
    redirect("/phone");
  }
}

async function routeSignedInUser(db: Awaited<ReturnType<typeof createClient>>) {
  const {
    data: { user },
    error: userError,
  } = await db.auth.getUser();

  if (userError || !user) {
    redirect("/login?m=failed");
  }

  const { data: rows, error } = await db
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id);

  if (error || !rows?.length) {
    await db.auth.signOut();
    redirect("/login?m=nodash");
  }

  const roles = rows.map((row) => row.role as string);

  if (roles.includes("super_admin")) redirect("/system");
  if (roles.includes("dewel_admin")) redirect("/admin");

  if (
    roles.includes("clinical_coordinator") ||
    roles.includes("clinician") ||
    roles.includes("nurse")
  ) {
    redirect("/clinical");
  }

  if (roles.includes("programme_coordinator")) {
    redirect("/coordinator");
  }

  if (roles.includes("partner")) redirect("/partner");

  if (roles.includes("participant")) {
    const { data: participant, error: participantError } = await db
      .from("participants")
      .select("status")
      .eq("user_id", user.id)
      .maybeSingle();

    if (
      participantError ||
      !participant ||
      ["suspended", "rejected"].includes(participant.status)
    ) {
      await db.auth.signOut();
      redirect("/login?m=blocked");
    }

    redirect("/portal");
  }

  await db.auth.signOut();
  redirect("/login?m=nodash");
}

export async function sendCode(f: FormData) {
  requireEnabled();

  const phone = Phone.safeParse(f.get("phone"));

  if (!phone.success) {
    redirect("/phone?m=invalid");
  }

  const db = await createClient();

  const { error } = await db.auth.signInWithOtp({
    phone: phone.data,
    options: {
      shouldCreateUser: false,
    },
  });

  if (error) {
    redirect("/phone?m=wrong");
  }

  (await cookies()).set("otp_phone", phone.data, cookieOptions);

  redirect("/phone?m=sent");
}

export async function verifyCode(f: FormData) {
  requireEnabled();

  const jar = await cookies();
  const phone = Phone.safeParse(jar.get("otp_phone")?.value);
  const token = Code.safeParse(f.get("code"));

  if (!phone.success || !token.success) {
    redirect("/phone?m=wrong");
  }

  const db = await createClient();

  const { error } = await db.auth.verifyOtp({
    phone: phone.data,
    token: token.data,
    type: "sms",
  });

  if (error) {
    redirect("/phone?m=wrong");
  }

  jar.delete("otp_phone");

  await routeSignedInUser(db);
}

export async function addPhone(f: FormData) {
  requireEnabled();

  const phone = Phone.safeParse(f.get("phone"));

  if (!phone.success) {
    redirect("/account?m=phonefailed");
  }

  const db = await createClient();

  const {
    data: { user },
    error: userError,
  } = await db.auth.getUser();

  if (userError || !user) {
    redirect("/login");
  }

  const { error } = await db.auth.updateUser({
    phone: phone.data,
  });

  if (error) {
    redirect("/account?m=phonefailed");
  }

  (await cookies()).set("otp_change", phone.data, cookieOptions);

  redirect("/account");
}

export async function confirmPhone(f: FormData) {
  requireEnabled();

  const jar = await cookies();
  const phone = Phone.safeParse(jar.get("otp_change")?.value);
  const token = Code.safeParse(f.get("code"));

  if (!phone.success || !token.success) {
    redirect("/account?m=phonefailed");
  }

  const db = await createClient();

  const { error } = await db.auth.verifyOtp({
    phone: phone.data,
    token: token.data,
    type: "phone_change",
  });

  if (error) {
    redirect("/account?m=phonefailed");
  }

  jar.delete("otp_change");

  redirect("/account");
}
