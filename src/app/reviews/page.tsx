export const dynamic = "force-dynamic";
import { requireRole } from "@/lib/auth";
import { requestReview, resolveReview } from "../review-actions";
export default async function Reviews() {
  const { db, roles } = await requireRole("participant", "clinical_coordinator", "clinician", "nurse");
  const canAnswer = roles.includes("clinical_coordinator") || roles.includes("clinician");
  const [list, people] = await Promise.all([
    db.from("status_review_requests").select("id,participant_id,reason,response,resolved_at").order("id", { ascending: false }),
    db.from("participants").select("id,full_name").eq("status", "approved"),
  ]);
  if (list.error || people.error) throw new Error("Could not load");
  return <div className="wrap max-w-md space-y-3 py-10"><h1 className="text-2xl font-bold">Status review requests</h1>
    <p>This is not for emergencies.</p>{!list.data.length && <p>No requests.</p>}
    {list.data.map((r) => <div key={r.id} className="border-b py-2"><p><b>{people.data.find((p) => p.id === r.participant_id)?.full_name}</b>: {r.reason}</p>
      {r.resolved_at ? <p>Answer: {r.response}</p> : canAnswer ? <form action={resolveReview} className="flex gap-2"><input type="hidden" name="id" value={r.id} /><input name="response" aria-label="Answer" placeholder="Answer (participant can see)" required minLength={3} className="field" /><button className="underline">Close</button></form> : <p>Waiting for review.</p>}</div>)}
    <form action={requestReview} className="space-y-2"><select name="participant" aria-label="Participant" required className="field">{people.data.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select>
      <textarea name="reason" aria-label="Reason" placeholder="Reason for review" required minLength={5} className="field" /><button className="btn">Request review</button></form></div>;
}
