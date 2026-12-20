import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import BackIcon from "@material-symbols/svg-400/outlined/arrow_back_ios_new.svg?react";
import CheckIcon from "@material-symbols/svg-400/outlined/check.svg?react";
import FingerIcon from "@material-symbols/svg-400/outlined/fingerprint.svg?react";
import StarIcon from "@material-symbols/svg-400/outlined/star-fill.svg?react";
import SwapIcon from "@material-symbols/svg-400/outlined/unfold_more.svg?react";
import { Pressable, useDemo, useTourValue } from "../../kit";

const A = "/apps/el-service";
export const IMG = {
  before: `${A}/before.webp`,
  after: `${A}/after.webp`,
  jonas: `${A}/jonas.webp`,
  van: `${A}/van.webp`,
};

/* ───────────────────────────── navigation bar ──────────────────────────── */

export function Bar({
  title,
  back,
  onBack,
  trailing,
}: {
  title: string;
  back?: string;
  onBack?: () => void;
  trailing?: ReactNode;
}) {
  return (
    <header className="es-bar">
      {back ? (
        <Pressable tour="back" className="es-bar__back" feedback="dim" onPress={onBack}>
          <BackIcon />
          {back}
        </Pressable>
      ) : (
        <span />
      )}
      <b className="es-bar__title">{title}</b>
      <span className="es-bar__trail">{trailing}</span>
    </header>
  );
}

/* ─────────────────────────── a value that moves ────────────────────────── */

/**
 * Calls `paint` with 0..1 every frame while something that started at
 * `startedAt` (performance.now) runs for `duration` ms. Decorative only: the
 * state change itself is a kit timer in the store. `startedAt < 0` means the
 * thing never ran live (the tour fast-forwarded past it), so it is complete.
 */
export function useRun(
  running: boolean,
  over: boolean,
  startedAt: number,
  duration: number,
  paint: (p: number) => void,
) {
  const saved = useRef(paint);
  saved.current = paint;
  useEffect(() => {
    if (over) return saved.current(1);
    if (!running) return saved.current(0);
    if (startedAt < 0) return saved.current(1);
    let id = 0;
    const loop = () => {
      const p = Math.min(1, (performance.now() - startedAt) / duration);
      saved.current(p);
      if (p < 1) id = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(id);
  }, [running, over, startedAt, duration]);
}

/* ───────────────────────────── hold to approve ─────────────────────────── */

const HOLD_MS = 1250;

/**
 * The deliberate gesture. A finger holds it down until the bar is full; the
 * tour holds it the same way (the kit marks the button `data-pressed` for the
 * length of its `hold`). A keyboard press approves at once.
 */
export function HoldButton({
  tour,
  done,
  onDone,
}: {
  tour: string;
  done: boolean;
  onDone: () => void;
}) {
  const { play } = useDemo();
  const el = useRef<HTMLButtonElement | null>(null);
  const raf = useRef(0);
  const p = useRef(0);
  const fired = useRef(done);
  const [holding, setHolding] = useState(false);

  const paint = (v: number) => {
    p.current = v;
    el.current?.style.setProperty("--p", v.toFixed(4));
  };

  const finish = useCallback(() => {
    if (fired.current) return;
    fired.current = true;
    cancelAnimationFrame(raf.current);
    paint(1);
    setHolding(false);
    play("clack");
    onDone();
  }, [onDone, play]);

  const start = useCallback(() => {
    if (fired.current) return;
    cancelAnimationFrame(raf.current);
    setHolding(true);
    const t0 = performance.now() - p.current * HOLD_MS;
    let ticks = Math.floor(p.current * 5);
    const loop = () => {
      const v = Math.min(1, (performance.now() - t0) / HOLD_MS);
      paint(v);
      const n = Math.floor(v * 5);
      if (n > ticks && n < 5) {
        ticks = n;
        play("tick", { volume: 0.5 + n * 0.1 });
      }
      if (v >= 1) finish();
      else raf.current = requestAnimationFrame(loop);
    };
    loop();
  }, [finish, play]);

  const release = useCallback(() => {
    if (fired.current) return;
    cancelAnimationFrame(raf.current);
    setHolding(false);
    paint(0);
  }, []);

  useEffect(() => {
    const node = el.current;
    if (!node) return;
    const mo = new MutationObserver(() => {
      if (node.dataset.pressed === "true") start();
    });
    mo.observe(node, { attributes: true, attributeFilter: ["data-pressed"] });
    return () => {
      mo.disconnect();
      cancelAnimationFrame(raf.current);
    };
  }, [start]);

  return (
    <button
      ref={el}
      type="button"
      data-tour={tour}
      className="es-hold"
      data-holding={holding ? "true" : "false"}
      data-done={done ? "true" : "false"}
      onPointerDown={(e) => {
        if (!e.isTrusted) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        start();
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        // The tour's click, or a keyboard press: no hold to wait for.
        if (!e.isTrusted || e.detail === 0) finish();
      }}
    >
      <span className="es-hold__fill" aria-hidden="true" />
      <span className="es-hold__label" data-show={done ? "false" : "true"}>
        <FingerIcon />
        Hold for at godkende
      </span>
      <span className="es-hold__label" data-show={done ? "true" : "false"}>
        <CheckIcon />
        Godkendt
      </span>
    </button>
  );
}

/* ───────────────────────────── before / after ──────────────────────────── */

export function Compare({ tour }: { tour: string }) {
  const set = (v: number) => {
    const c = Math.min(0.94, Math.max(0.06, v));
    ref.current?.style.setProperty("--x", `${(c * 100).toFixed(2)}%`);
  };
  const ref = useTourValue<HTMLDivElement>(set);
  const drag = useRef(false);

  const at = (clientX: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (r) set((clientX - r.left) / r.width);
  };

  return (
    <div
      ref={ref}
      data-tour={tour}
      className="es-cmp"
      onPointerDown={(e) => {
        drag.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        at(e.clientX);
      }}
      onPointerMove={(e) => drag.current && at(e.clientX)}
      onPointerUp={() => (drag.current = false)}
      onPointerCancel={() => (drag.current = false)}
    >
      <img src={IMG.after} alt="" draggable={false} />
      <img className="es-cmp__before" src={IMG.before} alt="" draggable={false} />
      <span className="es-cmp__tag es-cmp__tag--l">Før</span>
      <span className="es-cmp__tag es-cmp__tag--r">Efter</span>
      <span className="es-cmp__bar" aria-hidden="true">
        <i>
          <SwapIcon />
        </i>
      </span>
    </div>
  );
}

/* ──────────────────────────────── small bits ───────────────────────────── */

export function Stars({ value, onRate }: { value: number; onRate: (n: number) => void }) {
  return (
    <div className="es-stars" data-rated={value > 0 ? "true" : "false"}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable
          key={n}
          tour={`star-${n}`}
          className="es-star"
          sound="pop"
          data-on={n <= value ? "true" : "false"}
          style={{ transitionDelay: `${(n - 1) * 45}ms` }}
          aria-label={`${n} stjerner`}
          onPress={() => onRate(n)}
        >
          <StarIcon />
        </Pressable>
      ))}
    </div>
  );
}

export function Switch({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
  label: string;
}) {
  return (
    <Pressable
      className="es-switch"
      feedback="none"
      sound="tick"
      role="switch"
      aria-checked={on}
      aria-label={label}
      data-on={on ? "true" : "false"}
      onPress={() => onChange(!on)}
    >
      <i />
    </Pressable>
  );
}

/** The brand tile: a bolt on cobalt. Drawn, so it is crisp at every scale. */
export const Mark = ({ size = 28 }: { size?: number }) => (
  <svg className="es-mark" width={size} height={size} viewBox="0 0 76 76" aria-hidden="true">
    <rect width="76" height="76" rx="18" fill="var(--app-accent)" />
    <path d="M42.5 12 20 42h14.5L31 64l25-31H41.2L42.5 12Z" fill="#fff" />
  </svg>
);

/* ─────────────────────────────── route strip ───────────────────────────── */

const ROUTE = "M52 22 C 60 44, 96 40, 118 58 S 170 96, 214 92 S 286 100, 312 118";

/**
 * A drawn map of the drive: from the workshop north of the fjord, over the
 * bridge and down Vesterbro. `paint` moves the van; the component never
 * re-renders while it drives.
 */
export function RouteMap({ bind }: { bind: (paint: (p: number) => void) => void }) {
  const line = useRef<SVGPathElement | null>(null);
  const van = useRef<SVGGElement | null>(null);

  useEffect(() => {
    const path = line.current;
    if (!path) return;
    const len = path.getTotalLength();
    path.style.strokeDasharray = `${len}`;
    bind((p) => {
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      path.style.strokeDashoffset = `${len * (1 - e)}`;
      const pt = path.getPointAtLength(len * e);
      van.current?.setAttribute("transform", `translate(${pt.x} ${pt.y})`);
    });
  }, [bind]);

  return (
    <svg className="es-map" viewBox="0 0 358 140" aria-hidden="true">
      <rect width="358" height="140" fill="#eef2f7" />
      {/* blocks */}
      <g fill="#e3e9f1">
        <rect x="-6" y="-8" width="40" height="30" rx="5" />
        <rect x="74" y="-10" width="64" height="24" rx="5" />
        <rect x="150" y="-8" width="90" height="20" rx="5" />
        <rect x="256" y="-6" width="110" height="26" rx="5" />
        <rect x="-8" y="86" width="60" height="26" rx="5" />
        <rect x="-8" y="120" width="92" height="30" rx="5" />
        <rect x="66" y="92" width="62" height="40" rx="5" />
        <rect x="140" y="112" width="70" height="36" rx="5" />
        <rect x="224" y="62" width="62" height="20" rx="5" />
        <rect x="226" y="110" width="60" height="38" rx="5" />
        <rect x="300" y="60" width="66" height="34" rx="5" />
        <rect x="330" y="104" width="40" height="44" rx="5" />
      </g>
      {/* the fjord */}
      <path
        d="M-10 30 C 80 22, 150 52, 230 40 S 330 30, 370 44 L370 62 C 320 50, 250 62, 190 68 S 70 50, -10 62 Z"
        fill="#cfe0fb"
      />
      {/* the bridge */}
      <path d="M104 36 L132 74" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
      <path d="M104 36 L132 74" stroke="#dfe6ef" strokeWidth="1" strokeDasharray="2 4" />
      {/* the route */}
      <path d={ROUTE} fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" />
      <path d={ROUTE} fill="none" stroke="#c9d6ee" strokeWidth="3.5" strokeLinecap="round" />
      <path
        ref={line}
        d={ROUTE}
        fill="none"
        stroke="var(--app-accent)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle cx="52" cy="22" r="4.5" fill="#fff" stroke="var(--app-accent)" strokeWidth="2.5" />
      {/* destination */}
      <g transform="translate(312 118)">
        <circle r="13" fill="var(--app-accent)" opacity="0.14" />
        <circle r="6.5" fill="var(--app-ink)" stroke="#fff" strokeWidth="2.5" />
      </g>
      <text x="64" y="18" className="es-map__t">
        Nørresundby
      </text>
      <text x="248" y="52" className="es-map__t es-map__t--water">
        Limfjorden
      </text>
      <text x="304" y="100" className="es-map__t" textAnchor="end">
        Vesterbro 44
      </text>
      {/* the van */}
      <g ref={van} transform="translate(52 22)">
        <circle r="12" fill="#fff" filter="url(#es-shadow)" />
        <circle r="12" fill="#fff" />
        <path
          d="M-6.5 -3.6h7.6v6.4h-7.6z M1.1 -1.6h2.9l2.5 2.7v1.7H1.1z"
          fill="var(--app-accent)"
        />
        <circle cx="-3.6" cy="3.4" r="1.7" fill="var(--app-ink)" stroke="#fff" strokeWidth="0.8" />
        <circle cx="3.6" cy="3.4" r="1.7" fill="var(--app-ink)" stroke="#fff" strokeWidth="0.8" />
      </g>
      <defs>
        <filter id="es-shadow" x="-60%" y="-60%" width="220%" height="220%">
          <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#0f172a" floodOpacity="0.28" />
        </filter>
      </defs>
    </svg>
  );
}
