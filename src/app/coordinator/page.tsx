export const dynamic = "force-dynamic";
import Stats from "@/components/stats";
import { requireRole } from "@/lib/auth";
import { logout } from "../actions";
export default async function Coordinator() {
  await requireRole("programme_coordinator");
  return <div className="wrap py-10"><h1 className="text-2xl font-bold">Programme overview</h1><Stats />
    <a href="/account" className="mr-4 block underline">Account settings</a><a href="/report" className="mr-4 block underline">Programme report</a><a href="/messages" className="mr-4 block underline">Staff messages</a><form action={logout}><button className="underline">Log out</button></form></div>;
}
