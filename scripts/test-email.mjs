// Sends one real test email using the settings in .env.local and says what Resend answered.
// Run from the project folder:  npm run test-email
// The API key is never printed.
import { readFileSync } from "node:fs";

let file = "";
try { file = readFileSync(".env.local", "utf8"); } catch {
  console.log("No .env.local in this folder. On Windows, check that it is not really named .env.local.txt");
  process.exit(1);
}
const env = Object.fromEntries(file.split(/\r?\n/).map((l) => l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/)).filter(Boolean)
  .map(([, k, v]) => [k, v.replace(/^(["'])(.*)\1$/, "$2")]));
const key = env.RESEND_API_KEY, to = env.FEEDBACK_TO_EMAIL, from = env.FEEDBACK_FROM_EMAIL || "onboarding@resend.dev";
if (!key || key === "your_resend_api_key" || !to) {
  console.log("Set RESEND_API_KEY (your real key) and FEEDBACK_TO_EMAIL in .env.local first.");
  process.exit(1);
}
console.log(`Sending a test email from ${from} to ${to} ...`);
try {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject: "Test: birthday website email", text: "If you can read this, birthday wishes can reach you." }),
    signal: AbortSignal.timeout(15_000),
  });
  const data = await res.json().catch(() => ({}));
  if (res.ok && data.id) console.log(`ACCEPTED by Resend (id ${data.id}). Now check the inbox and spam folder: only that proves delivery.`);
  else { console.log(`REFUSED: HTTP ${res.status} ${data.name ?? ""} ${data.message ?? ""}`); process.exitCode = 1; }
} catch (e) { console.log(`Could not reach Resend: ${e.message}`); process.exitCode = 1; }
