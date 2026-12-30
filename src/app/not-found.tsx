import Link from "next/link";
export default function NotFound() {
  return <div className="wrap py-12"><h1 className="text-2xl font-bold">Page not found</h1><Link href="/" className="underline">Go to the homepage</Link></div>;
}
