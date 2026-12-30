export const dynamic = "force-dynamic";
import { setArchived } from "../staff-admin-actions";
import { requireRole } from "@/lib/auth";
import Stats from "@/components/stats";
import { logout, review } from "../actions";
import Link from "next/link";

export default async function Admin({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const { q = "", page = "1" } = await searchParams;
  const n = Math.max(1, parseInt(page) || 1);
  const { db } = await requireRole("dewel_admin");
  const { data, error } = await db
    .from("participants")
    .select("id,full_name,phone,status,dewel_id,user_id,archived_at")
    .ilike("full_name", `%${q}%`)
    .order("created_at", { ascending: false })
    .range((n - 1) * 20, n * 20 - 1);
  if (error) throw error;

  return (
    <div className="wrap py-10 sm:py-12">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">Administration</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Registrations</h1>
          <p className="mt-1 text-sm text-slate-500">Review, approve, and manage participant enrolment.</p>
        </div>
        <Link href="/admin/register" className="btn">
          Register a participant
        </Link>
      </div>

      <div className="mb-6">
        <Stats />
      </div>

      <form className="card mb-6 flex flex-wrap gap-2">
        <input
          name="q"
          defaultValue={q}
          aria-label="Search by name"
          placeholder="Search by name"
          className="field !mt-0 min-w-[12rem] flex-1"
        />
        <button type="submit" className="btn">
          Search
        </button>
      </form>

      {!data.length && <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">No registrations found.</p>}

      <div className="space-y-3">
        {data.map((p) => (
          <form key={p.id} action={review} className="card flex flex-wrap items-center gap-3 !p-4">
            <input type="hidden" name="id" value={p.id} />
            <div className="min-w-[12rem] grow">
              <p className="font-semibold text-slate-900">{p.full_name}</p>
              <p className="text-xs text-slate-500">
                {p.phone} · <span className="capitalize">{p.status}</span>
                {p.dewel_id ? ` · ${p.dewel_id}` : ""}
                {p.archived_at ? " · archived" : ""}
              </p>
            </div>
            {p.user_id && (
              <Link className="btn-ghost text-xs" href={`/admin/identity?u=${p.user_id}`}>
                Files
              </Link>
            )}
            <input
              name="note"
              aria-label="Correction note"
              placeholder="Correction note"
              maxLength={500}
              className="field !mt-0 !w-auto min-w-[10rem]"
            />
            {[
              ["correction_requested", "Request correction"],
              ["approved", "Approve"],
              ["rejected", "Reject"],
              ["suspended", "Suspend"],
            ].map(([v, l]) => (
              <button key={v} name="status" value={v} type="submit" className="btn-outline !px-3 !py-1.5 text-xs">
                {l}
              </button>
            ))}
            <input type="hidden" name="archive" value={p.archived_at ? "no" : "yes"} />
            <button formAction={setArchived} type="submit" className="btn-ghost text-xs">
              {p.archived_at ? "Restore" : "Archive"}
            </button>
          </form>
        ))}
      </div>

      <p className="my-4 flex gap-4 text-sm">
        {n > 1 && (
          <a className="font-medium text-teal-700 hover:underline" href={`?q=${encodeURIComponent(q)}&page=${n - 1}`}>
            Previous
          </a>
        )}
        {data.length === 20 && (
          <a className="font-medium text-teal-700 hover:underline" href={`?q=${encodeURIComponent(q)}&page=${n + 1}`}>
            Next
          </a>
        )}
      </p>

      <div className="card flex flex-wrap gap-3 text-sm">
        <Link href="/account" className="nav-link">Account settings</Link>
        <Link href="/admin/inbox" className="nav-link">Announcements and messages</Link>
        <Link href="/report" className="nav-link">Programme report</Link>
        <Link href="/messages" className="nav-link">Staff messages</Link>
        <Link href="/admin/partners" className="nav-link">Healthcare partner applications</Link>
        <Link href="/admin/content" className="nav-link">Website content and facilities</Link>
      </div>

      <form action={logout} className="mt-6">
        <button type="submit" className="btn-ghost">
          Log out
        </button>
      </form>
    </div>
  );
}
