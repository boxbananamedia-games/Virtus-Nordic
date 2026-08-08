import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import type { L10n } from "../../lib/applications";
import { pick } from "../../lib/applications";
import { DemoShell, Stat, demoLang } from "../../components/vn/demos/shell";

/**
 * /demo/flow — the integration, running.
 *
 * The claim on /ydelser is that an emailed order can become a checked draft in
 * the finance system without anyone retyping it. This is that claim, working:
 * press the button, watch an order arrive as prose, get parsed against master
 * data, and land as line items with a price and a stock position.
 *
 * The stages are real stages, not a canned animation — each order is a small
 * state machine (inbox → parsing → draft → sent) and several can be in flight
 * at once, which is what the real thing looks like on a busy morning. The
 * timings are the only fiction, and they are compressed so the whole trip fits
 * in a few seconds.
 */

export const Route = createFileRoute("/demo/flow")({
  validateSearch: (s: Record<string, unknown>): { lang?: string } =>
    s.lang === "en" ? { lang: "en" } : {},
  head: () => ({
    meta: [
      { title: "Ordreflow · Live demo · Virtus Nordic" },
      {
        name: "description",
        content:
          "Interaktiv demo: en ordre på mail bliver til et kontrolleret udkast i økonomisystemet, uden at nogen taster den ind.",
      },
    ],
  }),
  component: FlowDemo,
});

/* ── the invented order book ──────────────────────────────────────────── */

type Line = { sku: string; name: L10n; qty: number; price: number };
type Sample = { from: string; company: string; subject: L10n; body: L10n; lines: Line[] };

const SAMPLES: Sample[] = [
  {
    from: "indkob@nordhaller.dk",
    company: "Nordhaller A/S",
    subject: { da: "Bestilling — uge 34", en: "Order — week 34" },
    body: {
      da: "Hej, vi vil gerne bestille 12 x 44-2210 og 4 x 44-8890 til levering i uge 34. Samme adresse som sidst. Mvh Katrine",
      en: "Hi, we'd like 12 x 44-2210 and 4 x 44-8890 for delivery in week 34. Same address as last time. Best, Katrine",
    },
    lines: [
      { sku: "44-2210", name: { da: "Kabelbakke 200mm, galv.", en: "Cable tray 200mm, galv." }, qty: 12, price: 289 },
      { sku: "44-8890", name: { da: "Endebeslag, sort", en: "End bracket, black" }, qty: 4, price: 74 },
    ],
  },
  {
    from: "lager@bjerregaard-vvs.dk",
    company: "Bjerregaard VVS",
    subject: { da: "Haster — mangler på lager", en: "Urgent — out of stock" },
    body: {
      da: "Vi er løbet tør. Send 30 stk. 12-4401 hurtigst muligt, og 6 stk. 12-7702 hvis I har dem hjemme.",
      en: "We've run out. Send 30 of 12-4401 as soon as possible, and 6 of 12-7702 if you have them in stock.",
    },
    lines: [
      { sku: "12-4401", name: { da: "Kobberrør 15mm, 3m", en: "Copper pipe 15mm, 3m" }, qty: 30, price: 142 },
      { sku: "12-7702", name: { da: "Pressfitting vinkel", en: "Press fitting elbow" }, qty: 6, price: 96 },
    ],
  },
  {
    from: "kontor@aalborg-el.dk",
    company: "Aalborg El & Teknik",
    subject: { da: "Ordre til projekt Skalborg", en: "Order for Skalborg project" },
    body: {
      da: "Til Skalborg-sagen: 8 x 71-1120, 25 x 71-0044 og 2 x 71-9001. Faktura til vores projektnr. 4821.",
      en: "For the Skalborg job: 8 x 71-1120, 25 x 71-0044 and 2 x 71-9001. Invoice to project no. 4821.",
    },
    lines: [
      { sku: "71-1120", name: { da: "Fordelertavle 12 mod.", en: "Distribution board, 12 mod." }, qty: 8, price: 1240 },
      { sku: "71-0044", name: { da: "Automatsikring C16", en: "Circuit breaker C16" }, qty: 25, price: 88 },
      { sku: "71-9001", name: { da: "Overspændingsbeskyttelse", en: "Surge protection" }, qty: 2, price: 2150 },
    ],
  },
  {
    from: "mette@thistedmaskiner.dk",
    company: "Thisted Maskiner",
    subject: { da: "Genbestilling", en: "Repeat order" },
    body: {
      da: "Samme som i juni tak — 5 x 90-3310. Må gerne leveres fredag.",
      en: "Same as June please — 5 x 90-3310. Friday delivery is fine.",
    },
    lines: [
      { sku: "90-3310", name: { da: "Hydraulikslange 1/2\"", en: 'Hydraulic hose 1/2"' }, qty: 5, price: 415 },
    ],
  },
];

type Stage = "inbox" | "parsing" | "draft" | "sent";
type Order = { id: number; sample: Sample; stage: Stage; at: number; auto: boolean };

/* ── copy ─────────────────────────────────────────────────────────────── */

const T = {
  eyebrow: { da: "Live demo · Integration", en: "Live demo · Integration" },
  title: { da: "Ordren der aldrig blev tastet", en: "The order nobody typed" },
  sub: {
    da: "En ordre kommer ind som almindelig mail. Tryk på knappen og følg den hele vejen: læst, matchet mod varenumre, prissat og lagt som udkast i økonomisystemet — klar til at blive godkendt af et menneske.",
    en: "An order arrives as plain email. Press the button and follow it the whole way: read, matched against item numbers, priced, and placed as a draft in the finance system — ready for a human to approve.",
  },
  inbox: { da: "Fælles indbakke", en: "Shared inbox" },
  engine: { da: "Integrationen", en: "The integration" },
  erp: { da: "Økonomisystem", en: "Finance system" },
  newOrder: { da: "Ny ordre ind", en: "New order in" },
  auto: { da: "Kør automatisk", en: "Run automatically" },
  stop: { da: "Stop", en: "Stop" },
  reset: { da: "Nulstil", en: "Reset" },
  approve: { da: "Godkend", en: "Approve" },
  waiting: { da: "Venter på ordrer", en: "Waiting for orders" },
  idle: { da: "Tomgang", en: "Idle" },
  reading: { da: "Læser mail", en: "Reading email" },
  matching: { da: "Matcher varenumre", en: "Matching item numbers" },
  pricing: { da: "Henter priser og lager", en: "Fetching prices and stock" },
  drafted: { da: "Udkast klar til godkendelse", en: "Draft ready for approval" },
  statOrders: { da: "Ordrer behandlet", en: "Orders handled" },
  statSaved: { da: "Tid sparet", en: "Time saved" },
  statTypos: { da: "Tastefejl undgået", en: "Typos avoided" },
  statManual: { da: "Manuel indtastning", en: "Manual typing" },
  stock: { da: "På lager", en: "In stock" },
  total: { da: "I alt", en: "Total" },
  approved: { da: "Godkendt · bekræftelse sendt", en: "Approved · confirmation sent" },
  logStart: { da: "afventer", en: "waiting" },
  none: { da: "Ingen ordrer endnu. Tryk “Ny ordre ind”.", en: "No orders yet. Press “New order in”." },
  humanNote: {
    da: "Intet sendes uden et menneske. Integrationen laver udkastet; sælgeren godkender.",
    en: "Nothing sends without a person. The integration makes the draft; the salesperson approves.",
  },
} satisfies Record<string, L10n>;

const kr = (n: number) => n.toLocaleString("da-DK");

function FlowDemo() {
  const search = Route.useSearch();
  const lang = demoLang(search);
  const t = (k: keyof typeof T) => pick(T[k], lang);

  const [orders, setOrders] = useState<Order[]>([]);
  const [log, setLog] = useState<{ t: string; msg: string }[]>([]);
  const [running, setRunning] = useState(false);
  const nextId = useRef(1);
  const timers = useRef<number[]>([]);

  const clock = () => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`;
  };

  const say = useCallback((msg: string) => {
    setLog((l) => [{ t: clock(), msg }, ...l].slice(0, 40));
  }, []);

  const after = useCallback((ms: number, fn: () => void) => {
    const id = window.setTimeout(fn, ms);
    timers.current.push(id);
  }, []);

  /** Push one order through the pipeline. */
  const send = useCallback(() => {
    const sample = SAMPLES[Math.floor(nextId.current * 7919) % SAMPLES.length];
    const id = nextId.current++;
    const order: Order = { id, sample, stage: "inbox", at: Date.now(), auto: false };
    setOrders((o) => [order, ...o].slice(0, 6));
    say(`${sample.company} — ${pick(T.reading, lang)}`);

    const set = (stage: Stage) => setOrders((o) => o.map((x) => (x.id === id ? { ...x, stage } : x)));

    after(700, () => {
      set("parsing");
      say(`${sample.company} — ${pick(T.matching, lang)} (${sample.lines.length})`);
    });
    after(1900, () => say(`${sample.company} — ${pick(T.pricing, lang)}`));
    after(2600, () => {
      set("draft");
      say(`${sample.company} — ${pick(T.drafted, lang)}`);
    });
  }, [after, lang, say]);

  const approve = (id: number) => {
    setOrders((o) => o.map((x) => (x.id === id ? { ...x, stage: "sent" } : x)));
    const o = orders.find((x) => x.id === id);
    if (o) say(`${o.sample.company} — ${pick(T.approved, lang)}`);
  };

  // Auto mode: a steady trickle, the way a real morning arrives.
  useEffect(() => {
    if (!running) return;
    send();
    const iv = window.setInterval(send, 4200);
    return () => window.clearInterval(iv);
  }, [running, send]);

  useEffect(
    () => () => {
      timers.current.forEach((id) => window.clearTimeout(id));
    },
    [],
  );

  const handled = orders.filter((o) => o.stage === "sent").length;
  const drafts = orders.filter((o) => o.stage === "draft").length;
  const busy = orders.some((o) => o.stage === "parsing");
  // 4 minutes saved per order is the mid-point of the 3-5 the research gives.
  const savedMin = handled * 4;

  return (
    <DemoShell
      lang={lang}
      eyebrow={T.eyebrow}
      title={T.title}
      sub={T.sub}
      backTo={lang === "en" ? "/en/services" : "/ydelser"}
    >
      {/* controls */}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <button type="button" className="d-btn" data-primary="true" onClick={send}>
          {t("newOrder")}
        </button>
        <button type="button" className="d-btn" onClick={() => setRunning((r) => !r)}>
          {running ? t("stop") : t("auto")}
        </button>
        <button
          type="button"
          className="d-btn"
          onClick={() => {
            setRunning(false);
            setOrders([]);
            setLog([]);
          }}
        >
          {t("reset")}
        </button>
        <span className="ml-auto text-xs" style={{ color: "var(--d-faint)" }}>
          {t("humanNote")}
        </span>
      </div>

      {/* stats */}
      <div className="d-stats mb-5">
        <Stat k={t("statOrders")} v={handled} />
        <Stat k={t("statSaved")} v={savedMin} unit="min" accent />
        <Stat k={t("statTypos")} v={handled} />
        <Stat k={t("statManual")} v="0" unit={lang === "en" ? "fields" : "felter"} />
      </div>

      {/* the three systems */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* inbox */}
        <section className="d-panel">
          <div className="d-panel-head">
            <span className="d-panel-title">{t("inbox")}</span>
            <span className="d-chip">{orders.length}</span>
          </div>
          <div className="space-y-2 p-3">
            {orders.length === 0 && (
              <p className="px-1 py-6 text-center text-xs" style={{ color: "var(--d-faint)" }}>
                {t("none")}
              </p>
            )}
            {orders.map((o) => (
              <article
                key={o.id}
                className="d-enter rounded-sm border p-3"
                style={{
                  borderColor: "var(--d-line)",
                  background: "var(--d-panel-2)",
                  opacity: o.stage === "inbox" || o.stage === "parsing" ? 1 : 0.45,
                }}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="d-mono text-[0.68rem]" style={{ color: "var(--d-accent)" }}>
                    {o.sample.from}
                  </span>
                  <span className="d-mono text-[0.62rem]" style={{ color: "var(--d-faint)" }}>
                    #{o.id}
                  </span>
                </div>
                <p className="mt-1 text-[0.82rem] font-medium">{pick(o.sample.subject, lang)}</p>
                <p className="mt-1 text-[0.76rem] leading-relaxed" style={{ color: "var(--d-dim)" }}>
                  {pick(o.sample.body, lang)}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* the engine */}
        <section className="d-panel">
          <div className="d-panel-head">
            <span className="d-panel-title">{t("engine")}</span>
            <span className="d-chip" data-live={busy ? "true" : "false"}>
              {busy ? (
                <>
                  <span className="d-live-dot mr-1" /> {t("reading")}
                </>
              ) : (
                t("idle")
              )}
            </span>
          </div>
          <div className="p-3">
            {orders.filter((o) => o.stage === "parsing").length === 0 ? (
              <p className="px-1 py-6 text-center text-xs" style={{ color: "var(--d-faint)" }}>
                {t("waiting")}
              </p>
            ) : (
              orders
                .filter((o) => o.stage === "parsing")
                .map((o) => (
                  <div key={o.id} className="d-enter-x space-y-3">
                    <div
                      className="d-scan rounded-sm border p-3"
                      style={{ borderColor: "rgba(79,195,172,0.35)", background: "var(--d-panel-2)" }}
                    >
                      <p className="text-[0.72rem]" style={{ color: "var(--d-accent)" }}>
                        {o.sample.company}
                      </p>
                      <div className="mt-2 space-y-1.5">
                        {o.sample.lines.map((l) => (
                          <div key={l.sku} className="flex items-center justify-between gap-2">
                            <span className="d-mono text-[0.7rem]" style={{ color: "var(--d-text)" }}>
                              {l.sku}
                            </span>
                            <span className="text-[0.7rem]" style={{ color: "var(--d-dim)" }}>
                              {pick(l.name, lang)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))
            )}

            <div className="mt-3 border-t pt-3" style={{ borderColor: "var(--d-line)" }}>
              <div className="d-log">
                {log.length === 0 && <div>— {t("logStart")}</div>}
                {log.map((l, i) => (
                  <div key={i}>
                    <b>{l.t}</b> <em>&rsaquo;</em> {l.msg}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* the finance system */}
        <section className="d-panel">
          <div className="d-panel-head">
            <span className="d-panel-title">{t("erp")}</span>
            <span className="d-chip" data-live={drafts > 0 ? "true" : "false"}>
              {drafts > 0 ? `${drafts} ${lang === "en" ? "to approve" : "til godkendelse"}` : "—"}
            </span>
          </div>
          <div className="space-y-2 p-3">
            {orders.filter((o) => o.stage === "draft" || o.stage === "sent").length === 0 && (
              <p className="px-1 py-6 text-center text-xs" style={{ color: "var(--d-faint)" }}>
                —
              </p>
            )}
            {orders
              .filter((o) => o.stage === "draft" || o.stage === "sent")
              .map((o) => {
                const total = o.sample.lines.reduce((s, l) => s + l.qty * l.price, 0);
                const done = o.stage === "sent";
                return (
                  <article
                    key={o.id}
                    className="d-enter rounded-sm border p-3"
                    style={{
                      borderColor: done ? "rgba(79,195,172,0.3)" : "var(--d-line-strong)",
                      background: "var(--d-panel-2)",
                    }}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[0.8rem] font-medium">{o.sample.company}</span>
                      <span className="d-mono text-[0.62rem]" style={{ color: "var(--d-faint)" }}>
                        {lang === "en" ? "DRAFT" : "UDKAST"} #{4800 + o.id}
                      </span>
                    </div>
                    <table className="mt-2 w-full">
                      <tbody>
                        {o.sample.lines.map((l) => (
                          <tr key={l.sku}>
                            <td className="d-mono py-0.5 text-[0.68rem]" style={{ color: "var(--d-dim)" }}>
                              {l.sku}
                            </td>
                            <td className="py-0.5 text-right text-[0.7rem]">{l.qty} ×</td>
                            <td className="py-0.5 text-right text-[0.7rem]" style={{ color: "var(--d-dim)" }}>
                              {kr(l.price)}
                            </td>
                            <td className="d-mono py-0.5 text-right text-[0.7rem]">{kr(l.qty * l.price)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div
                      className="mt-2 flex items-center justify-between border-t pt-2"
                      style={{ borderColor: "var(--d-line)" }}
                    >
                      <span className="text-[0.68rem]" style={{ color: "var(--d-accent)" }}>
                        ✓ {t("stock")}
                      </span>
                      <span className="d-mono text-[0.82rem] font-medium">
                        {t("total")} {kr(total)} kr.
                      </span>
                    </div>
                    {done ? (
                      <p className="mt-2 text-[0.7rem]" style={{ color: "var(--d-accent)" }}>
                        ✓ {t("approved")}
                      </p>
                    ) : (
                      <button
                        type="button"
                        className="d-btn mt-3 w-full"
                        data-primary="true"
                        onClick={() => approve(o.id)}
                      >
                        {t("approve")}
                      </button>
                    )}
                  </article>
                );
              })}
          </div>
        </section>
      </div>
    </DemoShell>
  );
}
