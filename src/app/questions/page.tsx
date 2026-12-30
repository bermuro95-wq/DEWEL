export const dynamic = "force-dynamic";
import { requireRole } from "@/lib/auth";
import { addQuestion, retireQuestion } from "../question-actions";
export default async function Questions() {
  const { db } = await requireRole("clinical_coordinator");
  const { data, error } = await db.from("questions").select("id,prompt").eq("active", true).order("id");
  if (error) throw error;
  return <div className="wrap max-w-md space-y-3 py-10"><h1 className="text-2xl font-bold">Follow-up questions</h1><p>Use only questions approved by DEWEL’s clinical leadership.</p>
    {!data.length && <p>No questions yet.</p>}
    {data.map((q) => <form key={q.id} action={retireQuestion} className="flex gap-3"><input type="hidden" name="id" value={q.id} /><span className="grow">{q.prompt}</span><button className="underline">Remove</button></form>)}
    <form action={addQuestion} className="space-y-2"><input name="prompt" aria-label="New question" placeholder="New question" required minLength={5} maxLength={300} className="field" /><button className="btn">Add question</button></form></div>;
}
