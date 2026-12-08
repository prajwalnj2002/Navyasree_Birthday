"use client";
import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { LIMITS } from "@/lib/feedback";
import type { FeedbackState } from "./useFeedback";

/** Always open on the final screen: nothing has to be clicked to reveal it. */
export default function FeedbackForm({ form: f }: { form: FeedbackState }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { f.shown(); }, []);
  const sending = f.status === "sending";
  const sent = f.status === "sent";
  return (
    <motion.section className="feedback-card" aria-labelledby="feedback-title" data-testid="feedback"
      initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.4, duration: 0.8 }}>
      <AnimatePresence mode="wait" initial={false}>
        {sent ? (
          <motion.div key="thanks" className="flex flex-col items-center px-1 py-6 text-center sm:py-8" role="status" aria-live="polite" data-testid="feedback-success"
            initial={{ opacity: 0, scale: 0.92, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.7, ease: "easeOut" }}>
            <motion.span className="text-5xl sm:text-6xl" aria-hidden style={{ filter: "drop-shadow(0 0 18px rgba(232,195,122,.55))" }}
              animate={{ scale: [1, 1.18, 1] }} transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}>❤️</motion.span>
            <h3 id="feedback-title" className="gold-text mt-4 font-display text-2xl font-semibold leading-tight sm:text-3xl">Thank you for your beautiful wishes! ❤️</h3>
            <span className="mx-auto mt-3 h-px w-24 bg-gradient-to-r from-transparent via-gold to-transparent" aria-hidden />
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-cream/80 sm:max-w-sm sm:text-base">Your message has been successfully sent.</p>
          </motion.div>
        ) : (
          <motion.div key="form" exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }}>
            <h3 id="feedback-title" className="gold-text font-display text-2xl font-semibold md:text-3xl">Your Thoughts Matter</h3>
            <p className="feedback-intro">Did you enjoy this little celebration? Share your thoughts, or send your birthday wishes for Navya.</p>
            <form className="feedback-form" noValidate aria-busy={sending} onSubmit={(e) => { e.preventDefault(); void f.submit(); }}>
              <label className="block">
                <span className="field-label">Name <em>(optional)</em></span>
                <input ref={f.nameInput} className="field" value={f.name} maxLength={LIMITS.name} autoComplete="name" disabled={sending} onChange={(e) => f.setName(e.target.value)} placeholder="Your name" />
              </label>
              <label className="block">
                <span className="field-label">Write your birthday wishes</span>
                <textarea className="field feedback-message" value={f.message} maxLength={LIMITS.message} required rows={3} disabled={sending} aria-invalid={!!f.error && !f.message.trim()} onChange={(e) => f.setMessage(e.target.value)} placeholder="Write your thoughts here..." />
              </label>
              {f.error && <p className="rounded-xl border border-rose-soft/60 bg-black/50 px-4 py-2 text-sm text-rose-soft" role="alert" data-testid="feedback-error">{f.error}</p>}
              <button type="submit" className="btn-gold w-full justify-center uppercase tracking-[0.18em] disabled:opacity-60" disabled={sending}>
                {sending ? <><Loader2 size={17} className="animate-spin" />Sending…</> : <>Send Wishes <span aria-hidden>❤️</span></>}
              </button>
              <p className="text-center text-[0.68rem] leading-snug text-cream/45">Sent by private email. This website doesn’t publish your words.</p>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}