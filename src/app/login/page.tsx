import { getT } from "@/i18n";
import { login, logout } from "../actions";
const messages: Record<string, string> = { blocked: "Your account is not active. Contact DEWEL.", failed: "Email or password is incorrect.", denied: "Your account cannot open that page.", nodash: "Signed in. There is no dashboard for your role yet." };
export default async function Login({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const tr = await getT();
  const { m = "" } = await searchParams;
  const ready = !!process.env.NEXT_PUBLIC_SUPABASE_URL;
  return <div className="wrap max-w-md py-12"><h1 className="text-2xl font-bold">{tr("Log in")}</h1>
    <p role="status" className="my-4">{ready ? messages[m] : "Login is not open yet."}</p>
    <form action={login}><fieldset disabled={!ready} className="space-y-4">
      <label className="block">{tr("Email")}<input name="email" type="email" required className="field" /></label>
      <label className="block">{tr("Password")}<input name="password" type="password" required className="field" /></label>
      {ready && <button className="btn">{tr("Log in")}</button>}
    </fieldset></form>
    {ready && <a href="/forgot" className="mt-3 block underline">{tr("Forgot password?")}</a>}
    <a href="/staff-apply" className="mt-2 block underline">Staff? Apply for access</a>
    <a href="/phone" className="mt-2 block underline">{tr("Log in with phone")}</a>
    {ready && m && m !== "failed" && <form action={logout}><button className="mt-4 underline">Log out</button></form>}</div>;
}
