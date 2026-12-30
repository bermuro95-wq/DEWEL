import { createClient } from "@/lib/supabase/server";
import { setSignup } from "@/app/fix-actions";
export async function Signup() {
  const { data } = await (await createClient()).from("app_flags").select("registration_open").single();
  return <form action={setSignup} className="space-y-2"><p>Participant sign-up is {data?.registration_open ? "open" : "closed"}.</p>
    <button className="underline" name="open" value={data?.registration_open ? "no" : "yes"}>{data?.registration_open ? "Close sign-up" : "Allow participant sign-up"}</button></form>;
}
