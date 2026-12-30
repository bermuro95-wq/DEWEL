import { getT } from "@/i18n";
import { register } from "../actions";
const fields = [["full_name","Full legal name","text"],["date_of_birth","Date of birth","date"],["phone","Phone number","tel"],["email","Email","email"],["password","Password (10 or more characters)","password"]];
const messages: Record<string, string> = { invalid: "Check each field and tick consent.", failed: "Registration failed. Try again.", done: "Submitted. Check your email if asked to confirm it, then wait for approval." };
export default async function Register({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const tr = await getT();
  const { m = "" } = await searchParams;
  const open = process.env.ALLOW_DEV_REGISTRATION === "true" && !!process.env.NEXT_PUBLIC_SUPABASE_URL;
  return <div className="wrap max-w-md py-12"><h1 className="text-2xl font-bold">{tr("Participant registration")}</h1>
    <p role="status" className="my-4">{open ? messages[m] ?? "Test mode: enter made-up details only." : "Registration is not open yet."}</p>
    {open && <form action={register} className="space-y-4">
      {fields.map(([n,l,t]) => <label key={n} className="block">{tr(l)}<input name={n} type={t} required={n !== "email" || process.env.PHONE_OTP_ENABLED !== "true"} className="field" /></label>)}
      {[["address","Address"],["city","City"],["region","Region"],["occupation","Occupation"],["emergency_name","Emergency contact name"],["emergency_phone","Emergency contact phone"]].map(([n,l]) => <label key={n} className="block">{tr(l)} (optional)<input name={n} maxLength={200} className="field" /></label>)}
      <label className="block">Gender (optional)<select name="gender" className="field"><option value="">Not given</option><option value="female">Female</option><option value="male">Male</option></select></label>
      <label className="flex gap-2"><input type="checkbox" name="consent" required />I accept the draft test consent.</label>
      <button className="btn">{tr("Register")}</button></form>}</div>;
}
