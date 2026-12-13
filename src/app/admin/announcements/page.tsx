import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { createAnnouncement } from "@/lib/operations/actions";

export const metadata = { title: "Announcements" };

export default async function AnnouncementsPage() {
  await requireRole("super_admin", "dewel_admin");
  const supabase = await createClient();
  const { data: items } = await supabase
    .from("announcements")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div className="space-y-8">
      <div>
        <Link href="/admin" className="text-sm text-dewel-primary hover:underline">← Admin</Link>
        <h1 className="mt-2 text-2xl font-bold">Announcements</h1>
      </div>
      <form action={createAnnouncement} className="rounded-xl border bg-white p-6 shadow-sm space-y-3">
        <input name="title" required placeholder="Title" className="w-full rounded-lg border px-3 py-2 text-sm" />
        <textarea name="body" required rows={4} placeholder="Message" className="w-full rounded-lg border px-3 py-2 text-sm" />
        <select name="audience" className="rounded-lg border px-3 py-2 text-sm">
          <option value="all">All</option>
          <option value="participants">Participants</option>
          <option value="staff">Staff</option>
          <option value="clinical">Clinical</option>
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="publish" /> Publish now
        </label>
        <button type="submit" className="rounded-lg bg-dewel-primary px-4 py-2 text-sm text-white">
          Create announcement
        </button>
      </form>
      <ul className="space-y-3">
        {(items ?? []).map((a) => (
          <li key={a.id} className="rounded-xl border bg-white p-4 shadow-sm">
            <div className="flex justify-between gap-2">
              <h3 className="font-semibold">{a.title}</h3>
              <span className="text-xs text-dewel-neutral-500">
                {a.is_published ? "Published" : "Draft"} · {a.audience}
              </span>
            </div>
            <p className="mt-2 text-sm text-dewel-neutral-600 whitespace-pre-wrap">{a.body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
