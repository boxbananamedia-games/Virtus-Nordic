import { createFileRoute } from "@tanstack/react-router";
import { db as getDb } from "../../lib/db.server";
import { NOTIFY_TO, canMailVisitors, sendMail } from "../../lib/mail.server";

/**
 * POST /api/book — the booking pipeline.
 *
 * 1. Validate (types, required fields, honeypot).
 * 2. Insert into Supabase `bookings` — capture is guaranteed even if email fails.
 * 3. Email a notification to the studio and mark the row emailed. Booking
 *    succeeds either way.
 * 4. If a sending domain is configured, confirm receipt to the visitor.
 */

const TIMESLOTS = new Set(["morning", "afternoon"]);

type BookingInput = {
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  company?: unknown;
  preferredDate?: unknown;
  timeslot?: unknown;
  message?: unknown;
  lang?: unknown;
  website?: unknown; // honeypot — humans never fill this
};

const str = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

export const Route = createFileRoute("/api/book")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let raw: BookingInput;
        try {
          raw = (await request.json()) as BookingInput;
        } catch {
          return Response.json({ ok: false, code: "bad_json" }, { status: 400 });
        }

        // Honeypot: pretend success so bots learn nothing.
        if (str(raw.website, 200)) return Response.json({ ok: true, emailed: false });

        const name = str(raw.name, 120);
        const email = str(raw.email, 200);
        const phone = str(raw.phone, 60);
        const company = str(raw.company, 160);
        const preferredDate = str(raw.preferredDate, 10);
        const timeslot = str(raw.timeslot, 20);
        const message = str(raw.message, 2000);
        const lang = str(raw.lang, 2) === "en" ? "en" : "da";

        if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return Response.json({ ok: false, code: "invalid_contact" }, { status: 400 });
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate) || !TIMESLOTS.has(timeslot)) {
          return Response.json({ ok: false, code: "invalid_slot" }, { status: 400 });
        }

        const db = getDb();
        if (!db) {
          return Response.json({ ok: false, code: "db_unavailable" }, { status: 500 });
        }

        const id = crypto.randomUUID();
        try {
          await db.insert("bookings", {
            id,
            name,
            email,
            phone: phone || null,
            company: company || null,
            preferred_date: preferredDate,
            timeslot,
            message: message || null,
            lang,
          });
        } catch (error) {
          console.error(error);
          return Response.json({ ok: false, code: "db_unavailable" }, { status: 500 });
        }

        const slotDa = timeslot === "morning" ? "Formiddag (9–12)" : "Eftermiddag (12–16)";
        const emailed = await sendMail({
          to: NOTIFY_TO,
          replyTo: email,
          subject: `Ny mødebooking — ${name} (${preferredDate})`,
          text: [
            `Navn: ${name}`,
            `E-mail: ${email}`,
            phone ? `Telefon: ${phone}` : null,
            company ? `Virksomhed: ${company}` : null,
            `Ønsket dato: ${preferredDate}`,
            `Tidsrum: ${slotDa}`,
            message ? `\nBesked:\n${message}` : null,
            `\nSprog: ${lang.toUpperCase()} · Booking-id: ${id}`,
          ]
            .filter(Boolean)
            .join("\n"),
        });
        if (emailed) {
          await db.update("bookings", { id }, { emailed: true }).catch(console.error);
        }

        // Tell the visitor their request arrived. Only possible from a verified
        // sending domain (see lib/mail.server.ts); skipped silently otherwise.
        if (canMailVisitors()) {
          const slotEn = timeslot === "morning" ? "Morning (9–12)" : "Afternoon (12–16)";
          await sendMail({
            to: email,
            replyTo: NOTIFY_TO,
            subject:
              lang === "en"
                ? "Your meeting request to Virtus Nordic"
                : "Din mødeforespørgsel til Virtus Nordic",
            text:
              lang === "en"
                ? `Hi ${name},\n\nThank you. I have received your meeting request for ${preferredDate}, ${slotEn}.\n\nThis is not yet a confirmed time. I will get back to you personally to confirm it.\n\nBest regards,\nAlexander Estrada Magnussen\nVirtus Nordic`
                : `Hej ${name},\n\nTak. Jeg har modtaget din mødeforespørgsel til ${preferredDate}, ${slotDa}.\n\nTidspunktet er ikke bekræftet endnu. Jeg vender personligt tilbage og bekræfter det.\n\nVenlig hilsen\nAlexander Estrada Magnussen\nVirtus Nordic`,
          });
        }

        return Response.json({ ok: true, emailed });
      },
    },
  },
});
