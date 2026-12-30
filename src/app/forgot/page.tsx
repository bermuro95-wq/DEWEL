import { requestReset } from "../staff-actions";
export default async function Forgot({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { m } = await searchParams;
  return <div className="wrap max-w-md py-12"><h1 className="text-2xl font-bold">Reset password</h1>
    <p role="status" className="my-3">{m === "sent" ? "If the account exists, a reset link has been sent. Open it in this browser." : ""}</p>
    <form action={requestReset} className="space-y-3"><label className="block">Email<input name="email" type="email" required className="field" /></label><button className="btn">Send reset link</button></form></div>;
}
