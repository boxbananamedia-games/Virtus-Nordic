import { createFileRoute } from "@tanstack/react-router";
import { useLang } from "../lib/language";
import { content } from "../lib/content";
import { extra } from "../lib/extra-content";
import { COMPANY } from "../lib/company";
import { InkDivider, InkFlank, Reveal } from "../components/vn/visuals";

export const Route = createFileRoute("/om")({
  head: () => ({
    meta: [
      { title: content.da.meta.about.title },
      { name: "description", content: content.da.meta.about.description },
    ],
  }),
  component: About,
});

export function About() {
  const { t, lang } = useLang();
  const x = extra[lang].about;
  // Profile links appear only once their URLs are filled in (lib/company.ts).
  const links = [
    { label: "LinkedIn", href: COMPANY.LINKEDIN },
    { label: "GitHub", href: COMPANY.GITHUB },
  ].filter((l) => l.href);
  return (
    <div className="relative overflow-hidden">
      <InkFlank side="right"
        className="pointer-events-none absolute -right-4 top-40 hidden h-[70vh] w-14 opacity-70 lg:block"
      />

      {/* The opening is the person: the claim on one side, the one who makes
          it on the other. The portrait is staged (see .portrait in styles.css)
          rather than shown as the plain cut-out the contact page uses. */}
      <section className="mx-auto max-w-6xl px-5 pb-14 pt-36 md:px-8 md:pt-44">
        <div className="grid items-center gap-14 md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] md:gap-16">
          <div>
            <Reveal>
              <span className="label-eyebrow">{t.about.label}</span>
              <h1 className="mt-3 font-display text-4xl font-semibold leading-tight text-navy md:text-6xl">
                {t.about.headline}
              </h1>
            </Reveal>
            <Reveal delay={0.15}>
              <p className="mt-8 max-w-2xl text-lg leading-relaxed text-navy/80">{t.about.p1}</p>
            </Reveal>
            <Reveal delay={0.25}>
              <p className="mt-5 max-w-2xl leading-relaxed text-navy/75">{t.about.p2}</p>
            </Reveal>
          </div>
          <Reveal delay={0.2}>
            <figure className="portrait">
              <span className="portrait-wash" aria-hidden="true" />
              <span className="portrait-line" aria-hidden="true" />
              <div className="portrait-arch">
                <img
                  src="/alexander.webp"
                  alt={`${t.contact.founderName}, ${t.contact.founderRole} — Virtus Nordic`}
                  width={900}
                  height={1123}
                />
              </div>
              <figcaption className="portrait-plate">
                <span className="block font-display text-lg font-medium leading-tight text-navy">
                  {t.contact.founderName}
                </span>
                <span className="mt-1 block text-[0.68rem] uppercase tracking-[0.22em] text-navy/60">
                  {t.contact.founderRole} · {t.contact.based}
                </span>
              </figcaption>
            </figure>
          </Reveal>
        </div>
      </section>

      <InkDivider variant={0} />

      <section className="mx-auto max-w-4xl px-5 py-14 md:px-8 md:py-20">
        <Reveal>
          <span className="label-eyebrow">{t.about.philosophyLabel}</span>
          <blockquote className="mt-6 border-l-2 border-teal-1/60 pl-6 font-display text-2xl font-medium italic leading-snug text-navy md:text-3xl">
            {t.about.quote}
          </blockquote>
        </Reveal>
        <Reveal delay={0.15}>
          <p className="mt-8 max-w-2xl leading-relaxed text-navy/75">{t.about.p3}</p>
        </Reveal>
      </section>

      <InkDivider variant={3} />

      <section className="mx-auto max-w-4xl px-5 py-14 md:px-8 md:py-20">
        <Reveal>
          <span className="label-eyebrow">{t.about.localLabel}</span>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-navy/80">{t.about.p4}</p>
        </Reveal>
      </section>

      <InkDivider variant={1} />

      {/* What the work is made with. Each row points at something a visitor
          can go and look at, so the list is evidence rather than a logo wall. */}
      <section className="mx-auto max-w-4xl px-5 py-14 md:px-8 md:py-20">
        <Reveal>
          <span className="label-eyebrow">{x.toolsLabel}</span>
          <h2 className="mt-3 font-display text-3xl font-semibold leading-tight text-navy md:text-4xl">
            {x.toolsHeadline}
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <dl className="spec-rows mt-8">
            {x.tools.map((row) => (
              <div key={row.k}>
                <dt>{row.k}</dt>
                <dd>{row.v}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
        {links.length > 0 && (
          <Reveal delay={0.15} className="mt-10">
            <span className="label-eyebrow">{x.linksLabel}</span>
            <div className="mt-4 flex flex-wrap gap-3">
              {links.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline btn-sm"
                >
                  {l.label}
                </a>
              ))}
            </div>
          </Reveal>
        )}
      </section>

      <InkDivider variant={2} />

      {/* The site as a portfolio piece: the engineering a visitor cannot see. */}
      <section className="mx-auto max-w-4xl px-5 py-14 pb-24 md:px-8 md:py-20">
        <Reveal>
          <span className="label-eyebrow">{x.siteLabel}</span>
          <h2 className="mt-3 font-display text-3xl font-semibold leading-tight text-navy md:text-4xl">
            {x.siteHeadline}
          </h2>
          <p className="mt-5 max-w-2xl leading-relaxed text-navy/75">{x.siteIntro}</p>
        </Reveal>
        <Reveal delay={0.1}>
          <dl className="spec-rows mt-8">
            {x.site.map((row) => (
              <div key={row.k}>
                <dt>{row.k}</dt>
                <dd>{row.v}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </section>
    </div>
  );
}
