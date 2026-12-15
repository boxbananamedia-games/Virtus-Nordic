import { createFileRoute } from "@tanstack/react-router";
import { db as getDb } from "../../lib/db.server";
import { NOTIFY_TO, canMailVisitors, sendMail } from "../../lib/mail.server";

/**
 * POST /api/contact — the contact form on /kontakt.
 *
 * 1. Validate (required fields, honeypot).
 * 2. Store the message in Supabase `contact_messages`.
 * 3. Email it to the studio, with the visitor as reply-to.
 * 4. If a sending domain is configured, confirm to the visitor.
 *
 * The request succeeds when the message reached the studio by EITHER route:
 * stored, or emailed. Only when both fail does it answer with an error, and
 * the page then offers the visitor's own mail program instead, so a message
 * is never silently dropped. (The table is new: until its migration has been
 * run the insert fails, and the email alone carries the message.)
 */

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export const Route = createFileRoute("/api/contact")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let raw: Record<string, unknown>;
        try {
          raw = (await request.json()) as Record<string, unknown>;
        } catch {
          return Response.json({ ok: false, code: "bad_json" }, { status: 400 });
        }

        // Honeypot: pretend success so bots learn nothing.
        if (str(raw.website, 200)) return Response.json({ ok: true });

        const name = str(raw.name, 120);
        const email = str(raw.email, 200);
        const phone = str(raw.phone, 60);
        const company = str(raw.company, 160);
        const message = str(raw.message, 4000);
        const lang = str(raw.lang, 2) === "en" ? "en" : "da";

        if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return Response.json({ ok: false, code: "invalid" }, { status: 400 });
        }

        const id = crypto.randomUUID();
        const db = getDb();
        let stored = false;
        if (db) {
          try {
            await db.insert("contact_messages", {
              id,
              name,
              email,
              phone: phone || null,
              company: company || null,
              message,
              lang,
            });
            stored = true;
          } catch (error) {
            console.error(error);
          }
        }

        const emailed = await sendMail({
          to: NOTIFY_TO,
          replyTo: email,
          subject: `Ny besked — ${name}${company ? ` (${company})` : ""}`,
          text: [
            `Navn: ${name}`,
            `E-mail: ${email}`,
            phone ? `Telefon: ${phone}` : null,
            company ? `Virksomhed: ${company}` : null,
            `\nBesked:\n${message}`,
            `\nSprog: ${lang.toUpperCase()} · Besked-id: ${id}`,
          ]
            .filter(Boolean)
            .join("\n"),
        });

        if (!stored && !emailed) {
          return Response.json({ ok: false, code: "unavailable" }, { status: 502 });
        }
        if (stored && emailed && db) {
          await db.update("contact_messages", { id }, { emailed: true }).catch(console.error);
        }

        if (canMailVisitors()) {
          await sendMail({
            to: email,
            replyTo: NOTIFY_TO,
            subject:
              lang === "en" ? "Your message to Virtus Nordic" : "Din besked til Virtus Nordic",
            text:
              lang === "en"
                ? `Hi ${name},\n\nThank you for your message. I have received it and will reply personally.\n\nYour message:\n${message}\n\nBest regards,\nAlexander Estrada Magnussen\nVirtus Nordic`
                : `Hej ${name},\n\nTak for din besked. Jeg har modtaget den og svarer personligt.\n\nDin besked:\n${message}\n\nVenlig hilsen\nAlexander Estrada Magnussen\nVirtus Nordic`,
          });
        }

        return Response.json({ ok: true });
      },
    },
  },
});
