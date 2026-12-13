"use client";
export function PrintButton(){return <button onClick={()=>window.print()} className="rounded-lg bg-dewel-primary px-4 py-2 text-sm font-semibold text-white print:hidden">Print / Save PDF</button>}
