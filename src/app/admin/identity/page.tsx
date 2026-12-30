export const dynamic = "force-dynamic";
import IdentityFiles from "@/components/identity-files";
import { requireRole } from "@/lib/auth";
export default async function Identity({ searchParams }: { searchParams: Promise<{ u?: string }> }) {
  await requireRole("dewel_admin");
  const { u = "" } = await searchParams;
  return <div className="wrap py-10"><a href="/admin" className="underline">Back</a><h1 className="text-2xl font-bold">Identity files</h1>{/^[0-9a-f-]{36}$/.test(u) && <IdentityFiles folder={u} />}</div>;
}
