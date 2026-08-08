import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import type { L10n } from "../../lib/applications";
import { pick } from "../../lib/applications";
import { DemoShell, Stat, demoLang } from "../../components/vn/demos/shell";

/**
 * /demo/vaekst — what the ongoing engagement actually is.
 *
 * "Growth and optimisation" is the vaguest of the four services and the
 * easiest to fake, so this demo commits to a specific, checkable claim: find
 * the one screen where people give up, fix that and only that, and measure
 * whether it moved.
 *
 * The funnel is drawn by hand rather than with the charting library already in
 * the project. A funnel is five rectangles and a highlight — reaching for
 * Recharts would have meant shipping a chart runtime to the client for
 * something CSS does exactly, and this site had just been through a
 * performance pass. It also animates the way this needs: each step counts to
 * its new value independently.
 */

export const Route = createFileRoute("/demo/vaekst")({
  validateSearch: (s: Record<string, unknown>): { lang?: string } =>
    s.lang === "en" ? { lang: "en" } : {},
  head: () => ({
    meta: [
      { title: "Efter lancering · Live demo · Virtus Nordic" },
      {
        name: "description",
        content:
          "Interaktiv demo: find det sted i appen hvor kunderne giver op, ret det, og se om det flyttede sig.",
      },
    ],
  }),
  component: GrowthDemo,
});

type Step = { key: string; label: L10n; before: number; after: number };

/** A checkout funnel. The collapse is at delivery selection — the classic
 *  place a B2B app loses people, because it asks for a decision it could
 *  have made itself. */
const FUNNEL: Step[] = [
  { key: "open", label: { da: "Åbner appen", en: "Opens the app" }, before: 1000, after: 1000 },
  { key: "browse", label: { da: "Finder varen", en: "Finds the item" }, before: 812, after: 818 },
  { key: "cart", label: { da: "Lægger i kurv", en: "Adds to basket" }, before: 604, after: 611 },
  { key: "delivery", label: { da: "Vælger levering", en: "Chooses delivery" }, before: 214, after: 486 },
  { key: "done", label: { da: "Gennemfører ordre", en: "Completes order" }, before: 188, after: 442 },
];

const T = {
  eyebrow: { da: "Live demo · Vækst & optimering", en: "Live demo · Growth & optimisation" },
  title: { da: "Et halvt år efter lancering", en: "Six months after launch" },
  sub: {
    da: "Appen er live og virker. Men hvor giver kunderne op? Her er den faktiske brug, ét sted der koster mest — og hvad der sker, når man retter præcis dét og ikke andet.",
    en: "The app is live and works. But where do customers give up? Here is the real usage, the one place that costs most — and what happens when you fix precisely that and nothing else.",
  },
  funnel: { da: "Kunderejse · sidste 30 dage", en: "Customer journey · last 30 days" },
  finding: { da: "Fundet", en: "Finding" },
  ship: { da: "Ship rettelsen", en: "Ship the fix" },
  shipping: { da: "Ruller ud…", en: "Rolling out…" },
  measuring: { da: "Måler i 14 dage…", en: "Measuring for 14 days…" },
  again: { da: "Kør forfra", en: "Run again" },
  before: { da: "Før", en: "Before" },
  after: { da: "Efter", en: "After" },
  drop: { da: "største frafald", en: "biggest drop-off" },
  conv: { da: "Gennemførte ordrer", en: "Completed orders" },
  lost: { da: "Tabt her", en: "Lost here" },
  rev: { da: "Ordrer pr. måned", en: "Orders per month" },
  hours: { da: "Rapportering", en: "Reporting" },
  diagnosisTitle: { da: "Hvad der er galt", en: "What is wrong" },
  diagnosis: {
    da: "64% falder fra på leveringsskærmen. De skal vælge mellem seks fragtmuligheder, hvoraf de fem aldrig bliver valgt. Appen beder om en beslutning, den selv kunne have taget.",
    en: "64% drop off on the delivery screen. They must choose between six shipping options, five of which are never picked. The app asks for a decision it could have made itself.",
  },
  fixTitle: { da: "Rettelsen", en: "The fix" },
  fix: {
    da: "Vis den fragtmulighed kunden altid vælger, som standard. De øvrige flyttes bag “andre muligheder”. Ingen ny funktionalitet — én skærm færre at tage stilling til.",
    en: "Show the shipping option the customer always picks, as the default. The rest move behind “other options”. No new functionality — one fewer screen to decide on.",
  },
  resultTitle: { da: "Efter 14 dage", en: "After 14 days" },
  monthly: { da: "Månedsopsummering", en: "Monthly summary" },
  monthlyBody: {
    da: "Én ændring rullet ud. Frafald på levering: 64% → 21%. Gennemførte ordrer: 188 → 442 pr. måned. Ingen andre ændringer i perioden, så tallet kan tilskrives rettelsen.",
    en: "One change shipped. Delivery drop-off: 64% → 21%. Completed orders: 188 → 442 a month. No other changes in the period, so the number can be attributed to the fix.",
  },
  note: {
    da: "Kun én ting ændres ad gangen. Det er hele pointen — ellers kan man ikke vide hvad der virkede.",
    en: "Only one thing changes at a time. That is the whole point — otherwise you cannot know what worked.",
  },
} satisfies Record<string, L10n>;

type Phase = "before" | "shipping" | "measuring" | "after";

function GrowthDemo() {
  const search = Route.useSearch();
  const lang = demoLang(search);
  const t = (k: keyof typeof T) => pick(T[k], lang);

  const [phase, setPhase] = useState<Phase>("before");
  const [p, setP] = useState(0); // 0..1 blend from before → after
  const raf = useRef(0);
  const timers = useRef<number[]>([]);

  const run = () => {
    setPhase("shipping");
    const t1 = window.setTimeout(() => setPhase("measuring"), 1300);
    const t2 = window.setTimeout(() => {
      setPhase("after");
      // Count the funnel up over ~1.4s so each bar visibly moves.
      const start = performance.now();
      const tick = (now: number) => {
        const k = Math.min(1, (now - start) / 1400);
        // ease-out cubic
        setP(1 - Math.pow(1 - k, 3));
        if (k < 1) raf.current = requestAnimationFrame(tick);
      };
      raf.current = requestAnimationFrame(tick);
    }, 3000);
    timers.current.push(t1, t2);
  };

  const reset = () => {
    cancelAnimationFrame(raf.current);
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    setPhase("before");
    setP(0);
  };

  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      timers.current.forEach((id) => window.clearTimeout(id));
    },
    [],
  );

  const val = (s: Step) => Math.round(s.before + (s.after - s.before) * p);
  const top = FUNNEL[0].before;
  const done = FUNNEL[FUNNEL.length - 1];
  const conv = ((val(done) / top) * 100).toFixed(1);
  const dropIdx = 3; // delivery
  const dropPct = Math.round((1 - val(FUNNEL[dropIdx]) / val(FUNNEL[dropIdx - 1])) * 100);

  return (
    <DemoShell
      lang={lang}
      eyebrow={T.eyebrow}
      title={T.title}
      sub={T.sub}
      backTo={lang === "en" ? "/en/services" : "/ydelser"}
    >
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="d-btn"
          data-primary="true"
          onClick={run}
          disabled={phase !== "before"}
        >
          {phase === "shipping" ? t("shipping") : phase === "measuring" ? t("measuring") : t("ship")}
        </button>
        <button type="button" className="d-btn" onClick={reset} disabled={phase === "before"}>
          {t("again")}
        </button>
        <span className="ml-auto max-w-md text-xs" style={{ color: "var(--d-faint)" }}>
          {t("note")}
        </span>
      </div>

      <div className="d-stats mb-5">
        <Stat k={t("conv")} v={conv} unit="%" accent />
        <Stat k={t("rev")} v={val(done)} />
        <Stat k={t("drop")} v={dropPct} unit="%" />
        <Stat k={t("hours")} v={phase === "after" ? "0" : "6"} unit={lang === "en" ? "h/mo" : "t/md"} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        {/* funnel */}
        <section className="d-panel">
          <div className="d-panel-head">
            <span className="d-panel-title">{t("funnel")}</span>
            <span className="d-chip" data-live={phase === "measuring" ? "true" : "false"}>
              {phase === "measuring" ? (
                <>
                  <span className="d-live-dot mr-1" />
                  {t("measuring")}
                </>
              ) : phase === "after" ? (
                t("after")
              ) : (
                t("before")
              )}
            </span>
          </div>
          <div className="space-y-3 p-4">
            {FUNNEL.map((s, i) => {
              const v = val(s);
              const w = (v / top) * 100;
              const isDrop = i === dropIdx;
              const lostHere = i > 0 ? val(FUNNEL[i - 1]) - v : 0;
              return (
                <div key={s.key}>
                  <div className="mb-1 flex items-baseline justify-between gap-3">
                    <span className="text-[0.8rem]" style={{ color: "var(--d-dim)" }}>
                      {pick(s.label, lang)}
                    </span>
                    <span className="d-mono text-[0.8rem]">{v.toLocaleString("da-DK")}</span>
                  </div>
                  <div
                    className="h-8 w-full overflow-hidden rounded-sm"
                    style={{ background: "rgba(255,255,255,0.04)" }}
                  >
                    <div
                      className="h-full rounded-sm"
                      style={{
                        width: `${w}%`,
                        background:
                          isDrop && phase !== "after"
                            ? "linear-gradient(90deg, rgba(224,164,88,.85), rgba(224,164,88,.45))"
                            : "linear-gradient(90deg, rgba(79,195,172,.9), rgba(79,195,172,.4))",
                        transition: "background 600ms ease",
                      }}
                    />
                  </div>
                  {i > 0 && (
                    <p
                      className="mt-1 text-[0.66rem]"
                      style={{
                        color: isDrop && phase !== "after" ? "var(--d-warn)" : "var(--d-faint)",
                      }}
                    >
                      − {lostHere.toLocaleString("da-DK")} {t("lost")}
                      {isDrop && phase !== "after" ? ` · ${t("drop")}` : ""}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* the working */}
        <div className="space-y-4">
          <section className="d-panel">
            <div className="d-panel-head">
              <span className="d-panel-title">{t("diagnosisTitle")}</span>
              <span className="d-chip" style={{ borderColor: "rgba(224,164,88,.4)", color: "var(--d-warn)" }}>
                {t("finding")}
              </span>
            </div>
            <p className="p-4 text-[0.84rem] leading-relaxed" style={{ color: "var(--d-dim)" }}>
              {pick(T.diagnosis, lang)}
            </p>
          </section>

          <section className="d-panel">
            <div className="d-panel-head">
              <span className="d-panel-title">{t("fixTitle")}</span>
            </div>
            <p className="p-4 text-[0.84rem] leading-relaxed" style={{ color: "var(--d-dim)" }}>
              {pick(T.fix, lang)}
            </p>
          </section>

          {phase === "after" && p > 0.98 && (
            <section className="d-panel d-enter" style={{ borderColor: "rgba(79,195,172,0.35)" }}>
              <div className="d-panel-head">
                <span className="d-panel-title">{t("monthly")}</span>
                <span className="d-chip" data-live="true">
                  {t("resultTitle")}
                </span>
              </div>
              <p className="p-4 text-[0.84rem] leading-relaxed" style={{ color: "var(--d-text)" }}>
                {pick(T.monthlyBody, lang)}
              </p>
            </section>
          )}
        </div>
      </div>
    </DemoShell>
  );
}
