export const dynamic = "force-dynamic";
import PhoneVerify from "@/components/phone-verify";
import Preferences from "@/components/preferences";
import { requireRole } from "@/lib/auth";
import { changePassword, withdraw } from "../public-actions";
const messages: Record<string, string> = { password: "Password changed.", failed: "Password not changed. Use 10 or more characters.", preferences: "Preferences saved.", phonefailed: "Phone not verified. Check the number, with country code, and the code.", withdrawal: "Your withdrawal request is recorded. Your records have not been deleted." };
export default async function Account({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { db, user, roles } = await requireRole("participant", "dewel_admin", "clinical_coordinator", "clinician", "nurse", "programme_coordinator", "super_admin");
  const { m = "" } = await searchParams;
  const { data: consent } = await db.from("participants").select("consent_version,consented_at").eq("user_id", user.id).maybeSingle();
  return <div className="wrap max-w-md space-y-4 py-10"><h1 className="text-2xl font-bold">Account settings</h1><p role="status">{messages[m]}</p>
    <PhoneVerify />
    <Preferences userId={user.id} />
    {consent && <p>Consent: version {consent.consent_version}, accepted {new Date(consent.consented_at).toLocaleDateString("en-GB")}. <a href="/privacy" className="underline">Privacy policy</a></p>}
    <form action={changePassword} className="space-y-2"><label className="block">New password<input name="password" type="password" minLength={10} required className="field" /></label><button className="btn">Change password</button></form>
    {roles.includes("participant") && <form action={withdraw} className="space-y-2"><label className="block">Reason for withdrawing (optional)<textarea name="reason" maxLength={2000} className="field" /></label><button className="underline">Request withdrawal</button></form>}</div>;
}
