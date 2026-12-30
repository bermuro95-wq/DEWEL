// Start the app first (npm run dev), then: node tests/smoke.mjs
const base = process.env.BASE_URL || "http://localhost:3000";
let failed = 0;
for (const p of ["/", "/about", "/services", "/privacy", "/contact", "/login", "/register", "/content/news", "/staff-apply"]) {
  const r = await fetch(base + p);
  console.log(r.status, p);
  if (!r.ok) failed++;
}
process.exit(failed ? 1 : 0);
