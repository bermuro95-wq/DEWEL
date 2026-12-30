const options = [["A (current)", "#14466b", "#0e7c74"], ["B", "#4a2c6d", "#a83e6c"], ["C", "#22503a", "#8a6d1d"]];
export default function DesignOptions() {
  return <div className="wrap space-y-4 py-10"><h1 className="text-2xl font-bold">Design options</h1><p>Proposals for DEWEL to review. None is approved branding.</p>
    {options.map(([n, brand, accent]) => <section key={n} className="rounded-lg p-6 text-white" style={{ background: brand }}><h2 className="text-xl font-semibold">Option {n}</h2>
      <p className="my-2">Health follow-up that stays with you</p><span className="inline-block rounded-md px-4 py-2" style={{ background: accent }}>Register</span><p className="mt-2 text-sm">{brand} and {accent}</p></section>)}</div>;
}
