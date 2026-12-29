import Link from "next/link";
import { ShieldX } from "lucide-react";

export const metadata = {
  title: "Unauthorized",
};

export default async function UnauthorizedPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const params = await searchParams;
  const reason = params?.reason;

  const message =
    reason === "role-not-configured"
      ? "You are signed in, but no DEWEL role is assigned to this account yet. Ask a DEWEL administrator to assign super_admin, dewel_admin, or participant in the database (user_roles table), then sign out and sign in again."
      : "You do not have permission to view this area. If you believe this is an error, contact a DEWEL administrator.";

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-dewel-neutral-50 px-4">
      <div className="text-center max-w-lg">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-600">
          <ShieldX className="h-8 w-8" />
        </div>
        <h1 className="mt-6 text-2xl font-bold text-dewel-neutral-900">
          Access not permitted
        </h1>
        <p className="mt-3 text-dewel-neutral-600">{message}</p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            className="rounded-md bg-dewel-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-dewel-primary-800"
          >
            Go to homepage
          </Link>
          <Link
            href="/login"
            className="rounded-md border border-dewel-neutral-300 px-5 py-2.5 text-sm font-semibold text-dewel-neutral-700 hover:bg-dewel-neutral-50"
          >
            Sign in with a different account
          </Link>
        </div>
      </div>
    </div>
  );
}
