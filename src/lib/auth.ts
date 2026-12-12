/**
 * Site-wide sign-in. A session is a signed token in an HTTP-only cookie; the browser's JavaScript never sees it.
 * This file only uses Web Crypto, so it runs both in the middleware (Edge) and in route handlers (Node).
 *
 * Environment variables (server side only, set in Vercel; never NEXT_PUBLIC_):
 *   AUTH_USERNAME        the user name
 *   AUTH_PASSWORD_HASH   scrypt hash made by `npm run hash-password`
 *   AUTH_SESSION_SECRET  at least 32 random characters; changing it signs everyone out
 */
export const SESSION_COOKIE = "nb_session";
export const SESSION_SECONDS = 7 * 24 * 60 * 60;

const encoder = new TextEncoder();

const toBase64Url = (bytes: Uint8Array) => {
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const fromBase64Url = (text: string) => {
  const s = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
};

/** The signing secret, or null when it is missing or too short (the site then stays locked). */
export function sessionSecret(): string | null {
  const secret = process.env.AUTH_SESSION_SECRET;
  return secret && secret.length >= 32 ? secret : null;
}

const hmacKey = (secret: string, usage: "sign" | "verify") =>
  crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [usage]);

export async function createSession(now = Date.now()): Promise<string> {
  const secret = sessionSecret();
  if (!secret) throw new Error("AUTH_SESSION_SECRET is missing or shorter than 32 characters.");
  const payload = toBase64Url(encoder.encode(JSON.stringify({ exp: Math.floor(now / 1000) + SESSION_SECONDS })));
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(secret, "sign"), encoder.encode(payload));
  return `${payload}.${toBase64Url(new Uint8Array(signature))}`;
}

export async function isValidSession(token: string | undefined | null, now = Date.now()): Promise<boolean> {
  const secret = sessionSecret();
  if (!secret || !token || token.length > 512) return false;
  const parts = token.split(".");
  if (parts.length !== 2 || !/^[A-Za-z0-9_-]+$/.test(parts[0]) || !/^[A-Za-z0-9_-]+$/.test(parts[1])) return false;
  try {
    // crypto.subtle.verify compares in constant time
    const ok = await crypto.subtle.verify("HMAC", await hmacKey(secret, "verify"), fromBase64Url(parts[1]), encoder.encode(parts[0]));
    if (!ok) return false;
    const { exp } = JSON.parse(new TextDecoder().decode(fromBase64Url(parts[0]))) as { exp?: unknown };
    return typeof exp === "number" && exp * 1000 > now;
  } catch {
    return false;
  }
}

/** Reads the session cookie from a Cookie header (for route handlers that get a plain Request). */
export function sessionFromCookieHeader(header: string | null): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === SESSION_COOKIE) return part.slice(i + 1).trim();
  }
  return undefined;
}

export const requestIsSignedIn = (request: Request) => isValidSession(sessionFromCookieHeader(request.headers.get("cookie")));

export const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const, // lax so that opening the link from a chat app still finds the session
  path: "/",
  maxAge,
});

/** Only same-site paths may be returned to after signing in. */
export function safeNext(value: unknown): string {
  if (typeof value !== "string" || value.length > 300) return "/";
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\") || /[\u0000-\u001f]/.test(value)) return "/";
  if (value.startsWith("/login") || value.startsWith("/api/")) return "/";
  return value;
}

/** Rejects requests that came from another site. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // not sent by every client; the JSON content type is checked as well
  try { return new URL(origin).host === (request.headers.get("host") ?? new URL(request.url).host); } catch { return false; }
}
