// Makes the value for the AUTH_PASSWORD_HASH environment variable (and a fresh AUTH_SESSION_SECRET).
//   node scripts/hash-password.mjs            (asks for the password; nothing is shown or saved)
//   node scripts/hash-password.mjs "my pass"  (works too, but the password then stays in your shell history)
import { randomBytes, scryptSync } from "node:crypto";
import readline from "node:readline";

async function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  rl._writeToOutput = (s) => { if (s.includes(question)) process.stdout.write(s); };
  const answer = await new Promise((resolve) => rl.question(question, resolve));
  rl.close();
  process.stdout.write("\n");
  return answer;
}

const password = process.argv[2] ?? (await ask("Password: "));
if (!password || password.length < 8) { console.error("Use a password of at least 8 characters."); process.exit(1); }
const N = 16384, r = 8, p = 1;
const salt = randomBytes(16);
const key = scryptSync(password, salt, 64, { N, r, p, maxmem: 128 * N * r * 2 });
console.log("\nAdd these on Vercel (Settings > Environment Variables). Keep them private:\n");
console.log("AUTH_PASSWORD_HASH=" + ["scrypt", N, r, p, salt.toString("base64url"), key.toString("base64url")].join("."));
console.log("AUTH_SESSION_SECRET=" + randomBytes(48).toString("base64url"));
