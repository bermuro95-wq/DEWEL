import { createClient } from "@/lib/supabase/server";
import { submitQuestionnaire } from "@/app/question-actions";
import { submitFollowup } from "@/app/scheduling";
export default async function Questionnaire({ id }: { id: string }) {
  const { data } = await (await createClient()).from("questions").select("id,prompt").eq("active", true).order("id");
  const qs = data ?? [];
  return <form action={qs.length ? submitQuestionnaire : submitFollowup} className="space-y-2"><input type="hidden" name="id" value={id} />
    {qs.length ? qs.map((q) => <label key={q.id} className="block">{q.prompt}<input name={`q${q.id}`} required maxLength={500} className="field" /></label>)
      : <input name="answer" aria-label="How are you?" placeholder="How are you?" required minLength={3} className="field" />}
    <button className="btn">Send</button></form>;
}
