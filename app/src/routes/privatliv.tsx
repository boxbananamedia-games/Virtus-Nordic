import { createFileRoute } from "@tanstack/react-router";
import { useLang } from "../lib/language";
import { extra } from "../lib/extra-content";
import { COMPANY } from "../lib/company";
import { Reveal } from "../components/vn/visuals";

/**
 * /privatliv — what this website does with personal information.
 *
 * Written to describe what the code actually does (the booking and contact
 * endpoints, /api/hit, the agent demo), not as a generic template. If one of
 * those changes, this page has to change with it. The text lives in
 * lib/extra-content.ts under `privacy`.
 */
export const Route = createFileRoute("/privatliv")({
  head: () => ({
    meta: [
      { title: extra.da.privacy.metaTitle },
      { name: "description", content: extra.da.privacy.metaDescription },
    ],
  }),
  component: Privacy,
});

export function Privacy() {
  const { lang } = useLang();
  const p = extra[lang].privacy;
  return (
    <div className="mx-auto max-w-3xl px-5 pb-24 pt-36 md:px-8 md:pt-44">
      <Reveal>
        <h1 className="font-display text-4xl font-semibold leading-tight text-navy md:text-6xl">
          {p.title}
        </h1>
        <p className="mt-4 text-xs uppercase tracking-[0.2em] text-navy/50">{p.updated}</p>
        <p className="mt-8 text-lg leading-relaxed text-navy/80">{p.intro}</p>
      </Reveal>
      {p.sections.map((s, i) => (
        <Reveal key={s.h} delay={0.05 * i} className="mt-12">
          <h2 className="font-display text-2xl font-semibold text-navy md:text-3xl">{s.h}</h2>
          {s.p.map((para) => (
            <p key={para} className="mt-4 leading-relaxed text-navy/80">
              {para}
            </p>
          ))}
          {i === 0 && COMPANY.CVR && (
            <p className="mt-4 leading-relaxed text-navy/80">
              {extra[lang].footer.cvr} {COMPANY.CVR}
            </p>
          )}
        </Reveal>
      ))}
    </div>
  );
}
