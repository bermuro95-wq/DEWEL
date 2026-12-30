import { getT } from "@/i18n";
import PageText from "@/components/page-text";
import { sendContact } from "../public-actions";
const messages: Record<string, string> = { done: "Your message was sent.", invalid: "Check each field. The message needs at least 10 characters.", failed: "The message was not sent. Try again later." };
export default async function Contact({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const tr = await getT();
  const { m = "" } = await searchParams;
  const ready = !!process.env.NEXT_PUBLIC_SUPABASE_URL;
  return <div className="wrap max-w-lg py-12 sm:py-16"><h1 className="section-title">{tr("Contact us")}</h1>
    <PageText slug="contact" fallback="Phone and address will be supplied by DEWEL." />
    <p role="status" className="my-4">{ready ? messages[m] : "The contact form is not open yet."}</p>
    {ready && <form action={sendContact} className="space-y-3">
      {[["name","Name","text"],["email","Email","email"],["phone","Phone (optional)","tel"],["subject","Subject","text"]].map(([n,l,t]) => <label key={n} className="block">{tr(l)}<input name={n} type={t} required={n !== "phone"} className="field" /></label>)}
      <label className="block">{tr("Message")}<textarea name="message" required minLength={10} className="field" /></label>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <button type="submit" className="btn w-full sm:w-auto">{tr("Send message")}</button></form>}</div>;
}
