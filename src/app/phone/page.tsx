import { cookies } from "next/headers";
import { sendCode, verifyCode } from "../phone-actions";
const messages: Record<string, string> = { sent: "If the number can be used, a code has been sent.", invalid: "Enter the number with its country code, for example +251…", wrong: "That code did not work. Request a new one." };
export default async function PhoneLogin({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { m = "" } = await searchParams;
  const on = process.env.PHONE_OTP_ENABLED === "true";
  const waiting = (await cookies()).has("otp_phone");
  return <div className="wrap max-w-md space-y-3 py-12"><h1 className="text-2xl font-bold">Log in with phone</h1><p role="status">{on ? messages[m] : "Phone sign-in is not available yet."}</p>
    {on && waiting && <form action={verifyCode} className="space-y-2"><input name="code" inputMode="numeric" autoComplete="one-time-code" aria-label="Code" placeholder="Code" required className="field" /><button className="btn">Verify</button></form>}
    {on && <form action={sendCode} className="space-y-2"><input name="phone" type="tel" aria-label="Phone number" placeholder="+251…" required className="field" /><button className="btn">Send code</button></form>}</div>;
}
