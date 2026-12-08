"use client";

import { useState, type FormEvent } from "react";
import { LockKeyhole, Sparkles } from "lucide-react";

export default function PasswordGate() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/site-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.error || "Incorrect password. Please try again.");
        setPassword("");
        return;
      }

      window.location.reload();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0d0710] px-5 py-12 text-[#fff6ea]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_20%,rgba(120,20,50,.35),transparent_55%),radial-gradient(ellipse_at_80%_80%,rgba(150,100,30,.2),transparent_55%)]" />

      <section className="relative w-full max-w-md rounded-[2rem] border border-[#e8c37a]/30 bg-[#170d19]/80 p-8 text-center shadow-2xl shadow-black/50 backdrop-blur-xl sm:p-11">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-[#e8c37a]/50 bg-[#e8c37a]/10 text-[#fbe7b8]">
          <LockKeyhole size={27} strokeWidth={1.4} />
        </div>

        <p className="mb-3 flex items-center justify-center gap-2 text-xs uppercase tracking-[.3em] text-[#e8c37a]">
          <Sparkles size={13} /> A special celebration
        </p>

        <h1 className="font-[var(--font-display)] text-5xl text-[#fbe7b8]">
          Navyasree
        </h1>

        <p className="mt-3 font-[var(--font-script)] text-3xl text-[#e8c37a]">
          A day made just for you
        </p>

        <p className="mx-auto mt-6 max-w-xs text-sm leading-6 text-[#e9dce2]/75">
          This little world holds special memories. Enter the password to step inside.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <label htmlFor="site-password" className="sr-only">
            Website password
          </label>

          <input
            id="site-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
            autoComplete="current-password"
            required
            maxLength={256}
            className="h-12 w-full rounded-full border border-[#e8c37a]/35 bg-black/30 px-5 text-center text-[#fff6ea] outline-none placeholder:text-[#fff6ea]/35 focus:border-[#fbe7b8]"
          />

          {error && (
            <p role="alert" className="text-sm text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !password}
            className="btn-gold w-full justify-center disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Opening your celebration..." : "Enter celebration"}
          </button>
        </form>

        <p className="mt-7 text-[11px] tracking-widest text-[#fff6ea]/35">
          MADE WITH LOVE · JUST FOR NAVYASREE
        </p>
      </section>
    </main>
  );
}
