import { Link } from "@tanstack/react-router";
import { useLang } from "../../lib/language";
import { extra } from "../../lib/extra-content";
import { COMPANY } from "../../lib/company";
import { Reveal } from "./visuals";

/**
 * Unruled — the one product on this page that is not a concept.
 *
 * It sits above the five concept studies because it answers the question they
 * cannot: has this studio actually shipped something hard? Every claim in the
 * fact list is taken from the app's own privacy policy (lib/legal-content.ts),
 * so nothing here says more than the app does.
 *
 * There are no screenshots yet, so the card is typographic. The App Store
 * button appears once COMPANY.UNRULED_APP_STORE is filled in.
 */
export function UnruledCase({ first = false }: { first?: boolean }) {
  const { lang } = useLang();
  const u = extra[lang].unruled;
  return (
    <section
      className={`mx-auto max-w-6xl px-5 md:px-8 ${first ? "pb-6 pt-32 md:pt-36" : "pb-20 pt-4"}`}
    >
      <Reveal>
        <div className="case-card">
          <div className="grid gap-10 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-14">
            <div>
              <span className="case-label">{u.label}</span>
              <h2 className="mt-4 font-display text-5xl font-semibold leading-none md:text-7xl">
                {u.title}
              </h2>
              <p className="mt-5 font-display text-xl font-medium italic leading-snug md:text-2xl">
                {u.lead}
              </p>
              <p className="case-dim mt-5 leading-relaxed">{u.body}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                {COMPANY.UNRULED_APP_STORE && (
                  <a
                    href={COMPANY.UNRULED_APP_STORE}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="case-btn"
                    data-primary="true"
                  >
                    {u.appStore}
                  </a>
                )}
                <Link to="/unruled" className="case-btn">
                  {u.support}
                </Link>
              </div>
            </div>
            <div>
              <span className="case-label">{u.factsLabel}</span>
              <dl className="case-facts mt-4">
                {u.facts.map((f) => (
                  <div key={f.k}>
                    <dt>{f.k}</dt>
                    <dd>{f.v}</dd>
                  </div>
                ))}
              </dl>
              <p className="case-faint mt-5 text-xs">{u.note}</p>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
