import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";

// Hash format:  scrypt.N.r.p.salt.key  (salt and key in base64url; made by scripts/hash-password.mjs).
// Dots, not dollar signs, so that .env files and shells never treat parts of it as variables.
const KEYLEN = 64;

const derive = (password: string, salt: Buffer, N: number, r: number, p: number) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, KEYLEN, { N, r, p, maxmem: 128 * N * r * 2 }, (err, key) => (err ? reject(err) : resolve(key))));

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const N = 16384, r = 8, p = 1;
  const key = await derive(password, salt, N, r, p);
  return ["scrypt", N, r, p, salt.toString("base64url"), key.toString("base64url")].join(".");
}

export async function verifyPassword(password: string, stored: string | undefined): Promise<boolean> {
  const parts = (stored ?? "").split(".");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [N, r, p] = parts.slice(1, 4).map(Number);
  if (![N, r, p].every(Number.isInteger) || N < 1024 || N > 1 << 20 || r < 1 || r > 16 || p < 1 || p > 4) return false;
  try {
    const expected = Buffer.from(parts[5], "base64url");
    const actual = await derive(password, Buffer.from(parts[4], "base64url"), N, r, p);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

/** Compares two strings without leaking where they differ. */
export function sameText(a: string, b: string): boolean {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
}
