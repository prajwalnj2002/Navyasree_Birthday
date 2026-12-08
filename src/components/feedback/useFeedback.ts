"use client";
import { useRef, useState } from "react";
import { clean, LIMITS } from "@/lib/feedback";

export type FeedbackState = ReturnType<typeof useFeedback>;

const REQUEST_TIMEOUT = 20_000;
const ENDPOINT = "https://api.web3forms.com/submit";

/** Kept above the cinema screens, so replaying the video never loses what the visitor was writing. */
export function useFeedback() {
  const [name, setName] = useState("");
  const [message, setText] = useState("");
  const [status, setStatus] = useState<"editing" | "sending" | "sent">("editing");
  const [error, setError] = useState("");
  /** The visible name input is read straight from the DOM when sending, so a browser autofill that React hasn't heard about is still included. */
  const nameInput = useRef<HTMLInputElement>(null);
  const busy = useRef(false);

  /** Called when the form appears on screen. Nothing to prepare any more; kept so FeedbackForm works unchanged. */
  const shown = () => {};

  const submit = async () => {
    if (busy.current || status === "sent") return;

    const text = clean(message, true);
    if (text.length < LIMITS.minMessage) return setError("Please write your wishes before sending.");
    if (text.length > LIMITS.message) return setError(`Please keep the message under ${LIMITS.message} characters.`);

    const senderName = clean(nameInput.current?.value ?? name, false);
    if (senderName.length > LIMITS.name) return setError(`Please keep the name under ${LIMITS.name} characters.`);

    const accessKey = process.env.NEXT_PUBLIC_WEB3FORMS_KEY?.trim();
    if (!accessKey) return setError("Messages can’t be delivered yet because email isn’t set up on this website.");

    busy.current = true;
    setStatus("sending");
    setError("");
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: accessKey,
          subject: "A Birthday Wish for Navyasree",
          from_name: "Navyasree Birthday Website",
          name: senderName || "Anonymous Visitor",
          message: text,
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT),
      });
      const data = (await res.json().catch(() => null)) as { success?: boolean; message?: string } | null;
      if (!res.ok || data?.success !== true) {
        throw new Error(data?.message || "Your message couldn’t be sent. Please try again.");
      }
      setStatus("sent");
      setText("");
      setName("");
    } catch (e) {
      const offline = e instanceof TypeError || (e as Error).name === "TimeoutError";
      setError(offline ? "We couldn’t reach the website. Check your connection and try again." : (e as Error).message);
      setStatus("editing"); // the form stays open and nothing the visitor typed is lost
    } finally {
      busy.current = false;
    }
  };

  return { name, setName, nameInput, message, setMessage: setText, status, error, shown, submit };
}