import { NextResponse } from "next/server";
import { SESSION_COOKIE, SESSION_SECONDS, cookieOptions, createSession, safeNext, sameOrigin, sessionSecret } from "@/lib/auth";
import { sameText, verifyPassword } from "@/lib/password";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Slows down guessing. Each server instance keeps its own count, so this is a brake, not a lock.
const failures = new Map<string, { count: number; since: number }>();
const WINDOW = 15 * 60 * 1000;
const LIMIT = 8;
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const noStore = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const username = process.env.AUTH_USERNAME;
  const hash = process.env.AUTH_PASSWORD_HASH;
  if (!username || !hash || !sessionSecret()) {
    return NextResponse.json({ error: "Sign-in is not set up yet." }, { status: 503, headers: noStore });
  }
  if (!sameOrigin(request) || !(request.headers.get("content-type") ?? "").includes("application/json")) {
    return NextResponse.json({ error: "Request not allowed." }, { status: 400, headers: noStore });
  }

  const ip = (request.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  const now = Date.now();
  const past = failures.get(ip);
  if (past && now - past.since > WINDOW) failures.delete(ip);
  const recent = failures.get(ip);
  if (recent && recent.count >= LIMIT) {
    return NextResponse.json({ error: "Too many attempts. Please wait a few minutes and try again." }, { status: 429, headers: noStore });
  }

  let body: { username?: unknown; password?: unknown; next?: unknown } = {};
  try { body = await request.json(); } catch { /* handled below */ }
  const givenUser = typeof body.username === "string" ? body.username.slice(0, 200) : "";
  const givenPass = typeof body.password === "string" ? body.password.slice(0, 200) : "";

  // both checks always run, so the answer does not reveal which one was wrong
  const userOk = sameText(givenUser, username);
  const passOk = await verifyPassword(givenPass, hash);
  if (!userOk || !passOk) {
    failures.set(ip, { count: (recent?.count ?? 0) + 1, since: recent?.since ?? now });
    await pause(600);
    return NextResponse.json({ error: "That username or password is not right." }, { status: 401, headers: noStore });
  }

  failures.delete(ip);
  const response = NextResponse.json({ ok: true, next: safeNext(body.next) }, { headers: noStore });
  response.cookies.set(SESSION_COOKIE, await createSession(), cookieOptions(SESSION_SECONDS));
  return response;
}
