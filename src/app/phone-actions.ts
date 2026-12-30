"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const Phone = z.string().regex(/^\+[0-9]{9,15}$/);
const Code = z.string().regex(/^[0-9]{4,10}$/);
const temp = { httpOnly: true, sameSite: "lax" as const, maxAge: 600 };
function requireEnabled() { if (process.env.PHONE_OTP_ENABLED !== "true") redirect("/phone"); }

export async function sendCode(f: FormData) {
  requireEnabled();
  const phone = Phone.safeParse(f.get("phone"));
  if (!phone.success) redirect("/phone?m=invalid");
  await (await createClient()).auth.signInWithOtp({ phone: phone.data, options: { shouldCreateUser: false } });
  (await cookies()).set("otp_phone", phone.data, temp);
  redirect("/phone?m=sent"); // same answer whether or not the account exists
}
export async function verifyCode(f: FormData) {
  requireEnabled();
  const jar = await cookies(), phone = jar.get("otp_phone")?.value, token = Code.safeParse(f.get("code"));
  if (!phone || !token.success) redirect("/phone?m=wrong");
  const { error } = await (await createClient()).auth.verifyOtp({ phone, token: token.data, type: "sms" });
  if (error) redirect("/phone?m=wrong");
  jar.delete("otp_phone");
  redirect("/account");
}
export async function addPhone(f: FormData) {
  requireEnabled();
  const phone = Phone.safeParse(f.get("phone"));
  if (!phone.success) redirect("/account?m=phonefailed");
  const { error } = await (await createClient()).auth.updateUser({ phone: phone.data });
  if (error) redirect("/account?m=phonefailed");
  (await cookies()).set("otp_change", phone.data, temp);
  redirect("/account");
}
export async function confirmPhone(f: FormData) {
  requireEnabled();
  const jar = await cookies(), phone = jar.get("otp_change")?.value, token = Code.safeParse(f.get("code"));
  if (!phone || !token.success) redirect("/account?m=phonefailed");
  const { error } = await (await createClient()).auth.verifyOtp({ phone, token: token.data, type: "phone_change" });
  if (error) redirect("/account?m=phonefailed");
  jar.delete("otp_change");
  redirect("/account");
}
