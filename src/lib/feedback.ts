/** Limits and clean-up shared by the form and the server. */
export const LIMITS = { name: 80, message: 2000, minMessage: 2 };

/** Plain text only: removes control and direction-override characters; single-line fields lose line breaks. */
export function clean(value: unknown, multiline: boolean) {
  if (typeof value !== "string") return "";
  let text = value.normalize("NFC").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000B-\u001F\u007F-\u009F‪-‮⁦-⁩]/g, "");
  text = multiline ? text.replace(/\n{4,}/g, "\n\n\n") : text.replace(/\s+/g, " ");
  return text.trim();
}
