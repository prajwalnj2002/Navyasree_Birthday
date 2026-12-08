import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { clean, LIMITS } from "@/lib/feedback";

/**
 * Emails a visitor's message through Resend. Everything secret stays on the server, nothing is stored,
 * and message contents are never logged.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WINDOW = 10 * 60 * 1000;
const PER_VISITOR = 4; // messages per visitor per window
const OVERALL = 40; // safety net for the whole site per window (per server instance)
const attempts = new Map<string, number[]>();
const recent = new Map<string, { at: number; sent: boolean }>();

const MIN_AGE = 2000; // a form token must be at least this old (by the server's clock) before a message is accepted
const MAX_AGE = 4 * 60 * 60 * 1000;
const used = new Map<string, number>(); // tokens that already carried a delivered message

const reply = (status: number, error?: string, extra?: Record<string, unknown>) =>
  NextResponse.json(error ? { ok: false, error, ...extra } : { ok: true }, { status, headers: { "Cache-Control": "no-store" } });

/**
 * The "how long has the form been open" check lives on the server. A signed token is issued when the form appears;
 * the server compares its own clock to the token, so a visitor's clock, a replayed page or a forged number can't fake it.
 */
const fallbackSecret = randomBytes(32).toString("hex");
const secret = () => process.env.FEEDBACK_SECRET?.trim() || process.env.RESEND_API_KEY?.trim() || fallbackSecret;
const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");
function issueToken(now: number) {
  const payload = `${now}.${randomBytes(9).toString("base64url")}`;
  return `${payload}.${sign(payload)}`;
}
function checkToken(token: unknown, now: number): { ok: true; age: number } | { ok: false } {
  if (typeof token !== "string" || token.length > 120) return { ok: false };
  const [issued, nonce, sig, extra] = token.split(".");
  if (!issued || !nonce || !sig || extra !== undefined) return { ok: false };
  const expected = Buffer.from(sign(`${issued}.${nonce}`));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return { ok: false };
  const age = now - Number(issued);
  return Number.isFinite(age) && age >= -1000 && age <= MAX_AGE ? { ok: true, age } : { ok: false };
}

/** Called by the form when it appears. */
export async function GET() {
  return NextResponse.json({ token: issueToken(Date.now()) }, { headers: { "Cache-Control": "no-store" } });
}

function allow(key: string, limit: number, now: number) {
  const list = (attempts.get(key) ?? []).filter((t) => now - t < WINDOW);
  if (list.length >= limit) { attempts.set(key, list); return false; }
  attempts.set(key, [...list, now]);
  return true;
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) {
    let host = "";
    try { host = new URL(origin).host; } catch { /* malformed */ }
    if (host !== (request.headers.get("x-forwarded-host") ?? request.headers.get("host"))) return reply(403, "This message came from an unexpected website.");
  }
  if (!request.headers.get("content-type")?.includes("application/json")) return reply(415, "Unsupported request.");

  const raw = await request.text();
  if (raw.length > 12_000) return reply(413, "That message is too long.");
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
    if (!body || typeof body !== "object") throw new Error();
  } catch { return reply(400, "Unsupported request."); }

  // spam protection: a form that is missing, forged, expired, or submitted faster than anyone can write a message
  const now0 = Date.now();
  const proof = checkToken(body.token, now0);
  if (!proof.ok) return reply(400, "Your session expired. Please try sending again.", { code: "token" });
  if (proof.age < MIN_AGE) return reply(400, "Please wait a moment, then send your message again.", { code: "too_fast", retryAfter: MIN_AGE - proof.age + 250 });
  for (const [t, at] of used) if (now0 - at > MAX_AGE) used.delete(t);
  if (used.has(String(body.token))) return reply(400, "Your session expired. Please try sending again.", { code: "token" });

  const name = clean(body.name, false);
  const message = clean(body.message, true);
  if (name.length > LIMITS.name) return reply(400, `Please keep the name under ${LIMITS.name} characters.`);
  if (message.length < LIMITS.minMessage) return reply(400, "Please write your wishes before sending.");
  if (message.length > LIMITS.message) return reply(400, `Please keep the message under ${LIMITS.message} characters.`);
  const rating = body.rating == null || body.rating === 0 ? null : Number(body.rating);
  if (rating !== null && !(Number.isInteger(rating) && rating >= 1 && rating <= 5)) return reply(400, "The rating should be from 1 to 5 stars.");

  const key = process.env.RESEND_API_KEY?.trim();
  const to = process.env.FEEDBACK_TO_EMAIL?.trim();
  const from = process.env.FEEDBACK_FROM_EMAIL?.trim() || "Navyasree Birthday <onboarding@resend.dev>";
  if (!key || !to || key === "your_resend_api_key") {
    console.error("[feedback] Email delivery is not configured: set RESEND_API_KEY and FEEDBACK_TO_EMAIL.");
    return reply(503, "Messages can’t be delivered yet because email isn’t set up on this website. Your message has not been sent.");
  }

  const now = Date.now();
  for (const [k, v] of recent) if (now - v.at > WINDOW) recent.delete(k);
  if (attempts.size > 5000) attempts.clear();
  const visitor = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const fingerprint = createHash("sha256").update(`${name}\n${message}\n${rating}`).digest("hex");
  const earlier = recent.get(fingerprint);
  if (earlier) return earlier.sent ? reply(200) : reply(409, "This message is already on its way.");
  if (!allow(visitor, PER_VISITOR, now) || !allow("*", OVERALL, now)) return reply(429, "That’s a lot of messages in a short time. Please try again in a few minutes.");
  recent.set(fingerprint, { at: now, sent: false });

  const when = new Date(now);
  const text = [
    "New birthday wishes from the birthday website.",
    "",
    `Name: ${name || "Anonymous Visitor"}`,
    ...(rating ? [`Rating: ${rating} of 5`] : []),
    `Sent: ${when.toLocaleString("en-IN", { dateStyle: "full", timeStyle: "medium", timeZone: "Asia/Kolkata" })} IST (${when.toISOString()})`,
    "",
    "Message:",
    message,
  ].join("\n");

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": `feedback-${fingerprint.slice(0, 40)}-${Math.floor(now / WINDOW)}` },
      body: JSON.stringify({ from, to: [to], subject: "A Birthday Wish for Navyasree", text }),
      signal: AbortSignal.timeout(12_000),
    });
    const data = (await res.json().catch(() => null)) as { id?: string; name?: string } | null;
    if (!res.ok || !data?.id) {
      console.error(`[feedback] Resend refused the message: HTTP ${res.status} ${data?.name ?? ""}`);
      recent.delete(fingerprint);
      return reply(502, "The email service couldn’t send your message. Please try again.");
    }
  } catch {
    console.error("[feedback] Could not reach Resend.");
    recent.delete(fingerprint);
    return reply(502, "The email service couldn’t be reached. Please try again.");
  }
  recent.set(fingerprint, { at: now, sent: true });
  used.set(String(body.token), now);
  return reply(200);
}
