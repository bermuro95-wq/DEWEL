import { getT } from "@/i18n";
import PageText from "@/components/page-text";
import Highlights from "@/components/highlights";
import Link from "next/link";
const services = [["Registration","Join the programme and receive a DEWEL ID once approved."],["Health assessments","Authorised professionals record and review your health information."],["Follow-up","Scheduled check-ins and appointments."],["Referrals","Referral to a healthcare facility when a clinician advises it."]];
const pending = [["education","Health education"],["news","News and events"],["ambassadors","Health ambassadors"],["partners","Partner organizations"]];
export default async function Home() {
  const tr = await getT();
  return <>
    <section className="bg-brand py-20 text-white"><div className="wrap">
      <h1 className="max-w-2xl text-4xl font-bold md:text-5xl">{tr("Health follow-up that stays with you")}</h1>
      <p className="mt-4 max-w-xl">{tr("DEWEL’s programme for registration, health assessment, follow-up and referral.")}</p>
      <Link href="/register" className="btn mt-6 !bg-white !text-brand">{tr("Register as a participant")}</Link>
      <Link href="/login" className="ml-4 underline">{tr("Log in")}</Link>
    </div></section>
    <section id="about" className="wrap py-10"><h2 className="text-2xl font-semibold">{tr("About DEWEL")}</h2><p className="mt-2 text-slate-600">The official description will be supplied by DEWEL.</p></section>
    <Highlights />
    <section id="services" className="wrap py-6"><h2 className="text-2xl font-semibold">{tr("Services")}</h2>
      <dl className="mt-4 grid gap-6 md:grid-cols-2">{services.map(([t,d]) => <div key={t} className="border-l-4 border-accent pl-4"><dt className="font-semibold">{tr(t)}</dt><dd>{d}</dd></div>)}</dl></section>
    {pending.map(([id,t]) => <section key={id} id={id} className="wrap border-t py-8"><h2 className="text-xl font-semibold">{tr(t)}</h2><a href={`/content/${id}`} className="underline">{tr("View")}</a></section>)}
    <section className="wrap border-t py-8"><h2 className="text-xl font-semibold">{tr("Contact us")}</h2><PageText slug="contact" fallback="Phone and address will be supplied by DEWEL." /><a href="/contact" className="underline">Send a message</a></section>
  </>;
}
