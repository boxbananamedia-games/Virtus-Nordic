import { bindings } from "./bindings.server";

/**
 * Outgoing email, through Resend. Used by the booking and contact endpoints.
 *
 * Two settings, both environment variables on the host:
 *
 *   RESEND_API_KEY  Without it nothing is sent and every call returns false.
 *                   Callers store the submission first, so nothing is lost.
 *   MAIL_FROM       The sender, e.g. "Virtus Nordic <hej@virtusnordic.com>",
 *                   on a domain verified in Resend. Without it mail goes out
 *                   from Resend's shared test sender, which can only deliver
 *                   to the account owner. That is enough for the notification
 *                   to the studio, and it is why visitor confirmations are
 *                   sent only once MAIL_FROM is set (see canMailVisitors).
 */

export const NOTIFY_TO = "alex@virtusnordic.com";
const TEST_SENDER = "Virtus Nordic <onboarding@resend.dev>";

/** True when confirmations to visitors can actually be delivered. */
export function canMailVisitors(): boolean {
  const env = bindings();
  return Boolean(env.RESEND_API_KEY && env.MAIL_FROM);
}

export async function sendMail(mail: {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
}): Promise<boolean> {
  const env = bindings();
  if (!env.RESEND_API_KEY) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.MAIL_FROM || TEST_SENDER,
        to: [mail.to],
        ...(mail.replyTo ? { reply_to: mail.replyTo } : {}),
        subject: mail.subject,
        text: mail.text,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
