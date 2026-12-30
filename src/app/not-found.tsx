import Link from "next/link";
import Logo from "@/components/logo";

export default function NotFound() {
  return (
    <div className="auth-shell">
      <div className="auth-card text-center">
        <Logo href="/" size="md" />
        <h1 className="mt-4 text-xl font-bold text-slate-900">Page not found</h1>
        <p className="mt-2 text-sm text-slate-600">This page does not exist or was moved.</p>
        <Link href="/" className="btn mt-6 inline-flex">
          Go home
        </Link>
      </div>
    </div>
  );
}
