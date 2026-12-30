"use client";
export default function Error({ reset }: { reset: () => void }) {
  return <div className="wrap py-12"><p role="alert" className="mb-4">That did not work. Check your entries and try again.</p><button className="btn" onClick={reset}>Try again</button></div>;
}
