import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const SITE_SESSION_COOKIE = "navya_site_session";
export const SITE_SESSION_MAX_AGE = 12 * 60 * 60;

function sessionSecret() {
  const secret = process.env.SITE_SESSION_SECRET;
  if (!secret) throw new Error("SITE_SESSION_SECRET is not configured.");
  return secret;
}

export function verifySitePassword(candidate: string): boolean {
  const configured = process.env.SITE_PASSWORD;
  if (!configured) throw new Error("SITE_PASSWORD is not configured.");

  const suppliedHash = createHash("sha256").update(candidate).digest();
  const configuredHash = createHash("sha256").update(configured).digest();

  return timingSafeEqual(suppliedHash, configuredHash);
}

export function createSiteSession(): string {
  const expiresAt = Date.now() + SITE_SESSION_MAX_AGE * 1000;
  const payload = `${expiresAt}.${randomBytes(16).toString("hex")}`;
  const signature = createHmac("sha256", sessionSecret())
    .update(payload)
    .digest("hex");

  return `${payload}.${signature}`;
}

export function isValidSiteSession(token?: string): boolean {
  if (!token) return false;

  const parts = token.split(".");
  if (parts.length !== 3) return false;

  const [expiry, nonce, signature] = parts;
  if (!/^\d+$/.test(expiry) || !/^[a-f0-9]{32}$/.test(nonce)) return false;
  if (!/^[a-f0-9]{64}$/.test(signature)) return false;
  if (Number(expiry) <= Date.now()) return false;

  const payload = `${expiry}.${nonce}`;
  const expected = createHmac("sha256", sessionSecret())
    .update(payload)
    .digest();

  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}
