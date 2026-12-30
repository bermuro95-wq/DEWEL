import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { addPhone, confirmPhone } from "@/app/phone-actions";
export default async function PhoneVerify() {
  if (process.env.PHONE_OTP_ENABLED !== "true") return null;
  const { data: { user } } = await (await createClient()).auth.getUser();
  if (user?.phone_confirmed_at) return <p>Phone verified.</p>;
  const waiting = (await cookies()).has("otp_change");
  return <section className="space-y-2"><h2 className="font-semibold">Verify your phone</h2>
    <form action={addPhone} className="flex gap-2"><input name="phone" type="tel" aria-label="Phone number" placeholder="+251…" required className="field" /><button className="btn">Send code</button></form>
    {waiting && <form action={confirmPhone} className="flex gap-2"><input name="code" inputMode="numeric" aria-label="Code" placeholder="Code" required className="field" /><button className="btn">Verify</button></form>}</section>;
}
