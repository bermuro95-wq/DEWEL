import { requireRole } from "@/lib/auth/require-role";
import Link from "next/link";
import { requestWithdrawal } from "@/lib/operations/actions";

export const metadata = { title: "Withdrawal request" };

export default async function WithdrawalPage() {
  await requireRole("participant");
  return (
    <div className="space-y-6 max-w-lg">
      <div>
        <Link href="/participant" className="text-sm text-dewel-primary hover:underline">← Dashboard</Link>
        <h1 className="mt-2 text-2xl font-bold">Request withdrawal</h1>
        <p className="mt-2 text-sm text-dewel-neutral-600">
          Submitting a withdrawal request does not automatically delete medical records.
          DEWEL will process the request according to approved programme procedures.
        </p>
      </div>
      <form action={requestWithdrawal} className="rounded-xl border bg-white p-6 shadow-sm space-y-3">
        <label className="block text-sm font-medium">Reason (optional)</label>
        <textarea name="reason" rows={4} className="w-full rounded-lg border px-3 py-2 text-sm" />
        <button type="submit" className="rounded-lg bg-red-600 px-4 py-2 text-sm text-white">
          Submit withdrawal request
        </button>
      </form>
    </div>
  );
}
