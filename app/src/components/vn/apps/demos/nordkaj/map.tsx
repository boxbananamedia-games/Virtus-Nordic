import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { E39, E45N, type Km } from "./data";

/**
 * The tracking map: a drawn map of Aalborg and Vendsyssel, a route on top of
 * it, and a camera that follows the van.
 *
 * Everything is authored in kilometres east and north of Aalborg city centre
 * and converted to world units once. The camera is one transform on one <g>,
 * written straight to the DOM every frame, so React never re-renders while
 * the van is moving.
 */

/* ─────────────────────────────── geometry ──────────────────────────────── */

const U = 18; // world units per kilometre
const WEST = -28;
const NORTH = 64.5;
const wx = (e: number) => (e - WEST) * U;
const wy = (n: number) => (NORTH - n) * U;
const r1 = (v: number) => Math.round(v * 10) / 10;

/** A smooth path through points (Catmull-Rom, written as cubic Béziers). */
function smooth(pts: Km[], closed = false): string {
  const P = pts.map(([e, n]) => [wx(e), wy(n)]);
  const n = P.length;
  const at = (i: number) => (closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${r1(P[0][0])} ${r1(P[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${r1(p1[0] + (p2[0] - p0[0]) / 6)} ${r1(p1[1] + (p2[1] - p0[1]) / 6)} ${r1(
      p2[0] - (p3[0] - p1[0]) / 6,
    )} ${r1(p2[1] - (p3[1] - p1[1]) / 6)} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return closed ? `${d}Z` : d;
}

/** An organic closed shape around a centre, for towns and woods. */
function blob(e: number, n: number, rx: number, ry: number, seed: number): string {
  const pts: Km[] = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const w = 0.82 + 0.3 * Math.abs(Math.sin(seed * 12.9898 + i * 78.233));
    pts.push([e + Math.cos(a) * rx * w, n + Math.sin(a) * ry * w]);
  }
  return smooth(pts, true);
}

/* The corners far outside the map keep the smoothing from rounding the sea
   off where it meets the edge of the world. */
const JAMMERBUGT = smooth(
  [
    [-60, 4],
    [-36, 9],
    [-28, 13],
    [-24, 18],
    [-20.6, 22.4],
    [-16.6, 29],
    [-12.9, 35.6],
    [-9.9, 42],
    [-7.4, 46.8],
    [-4.2, 53.2],
    [0.4, 58.6],
    [2.6, 60.4],
    [9, 60.7],
    [16, 61],
    [24, 62.6],
    [30, 65],
    [34, 80],
    [-60, 100],
  ],
  true,
);
const KATTEGAT = smooth(
  [
    [35, 80],
    [34.2, 64.5],
    [33.6, 60],
    [36.4, 51],
    [37.9, 45.6],
    [37.7, 42.6],
    [36.7, 36],
    [36.4, 31],
    [33.4, 20],
    [30.6, 11],
    [28.2, 2],
    [25.4, -4.8],
    [24.6, -6.4],
    [25.2, -8.6],
    [27, -14],
    [28.4, -22],
    [30, -40],
    [80, -40],
    [80, 80],
  ],
  true,
);
const BREDNING = smooth(
  [
    [-6.2, 0.2],
    [-8.6, 2.3],
    [-13.6, 3.6],
    [-19.5, 2.2],
    [-26, 3.2],
    [-40, 4],
    [-44, -8],
    [-30, -9.4],
    [-22, -10.2],
    [-17.2, -8.3],
    [-12.4, -5.8],
    [-8.6, -2.6],
    [-6.4, -0.9],
  ],
  true,
);
const FJORD = smooth([
  [25.4, -6.6],
  [21, -5.5],
  [16, -3.4],
  [11, -1],
  [6.5, 0.45],
  [3, 0.72],
  [0, 0.6],
  [-2.5, 0.45],
  [-5, 0.1],
  [-7, -0.4],
]);
const EGHOLM_WATER = blob(-3.7, 0.45, 2.3, 1.05, 3);
const EGHOLM = blob(-3.7, 0.5, 1.45, 0.42, 5);

const TOWNS = [
  blob(0.1, -1.7, 3.3, 1.75, 1), // Aalborg
  blob(3.4, -2.4, 1.6, 1.2, 9),
  blob(0.4, 2.2, 2.0, 1.1, 2), // Nørresundby
  blob(1.3, 24.5, 1.6, 1.3, 3), // Brønderslev
  blob(3.6, 45.7, 2.1, 1.7, 4), // Hjørring
  blob(36.6, 43.4, 1.5, 2.2, 5), // Frederikshavn
  blob(35.6, 31.2, 1.0, 1.3, 6), // Sæby
  blob(2.4, 59.4, 1.1, 0.8, 7), // Hirtshals
  blob(-11.5, 11, 1.0, 0.8, 8), // Aabybro
  blob(-12.5, 35.4, 0.8, 0.9, 10), // Løkken
  blob(7.2, 7.4, 0.9, 0.7, 11), // Vodskov
  blob(22, 12, 0.9, 0.7, 12), // Dronninglund
  blob(-17, -9, 0.8, 0.6, 13), // Nibe
  blob(23.8, -7.6, 0.7, 0.6, 14), // Hals
  blob(-16, 19, 0.8, 0.7, 15), // Pandrup
];

const WOODS = [
  blob(6.6, 10.2, 2.2, 1.7, 21), // Hammer Bakker
  blob(20.5, 16.5, 3.4, 2.4, 22),
  blob(-17.6, 25.5, 1.5, 3.6, 23),
  blob(-9.2, 40.2, 1.3, 2.8, 24),
  blob(30, 49.5, 3.2, 2.2, 25),
  blob(27, 36.5, 2.6, 3.4, 26),
  blob(12.5, 33, 2.4, 1.6, 27),
  blob(-4.5, -6.5, 2.2, 1.5, 28),
  blob(31.2, 60.2, 1.2, 2.6, 29),
];
const MOOR = blob(-6.2, 18.4, 4.4, 3.2, 31); // Store Vildmose

const MOTORWAYS = [
  smooth([
    [2.4, -30],
    [3.2, -18],
    [4, -8],
    [4.5, -1.6],
  ]),
  smooth([
    [4.6, 1.7],
    [4.7, 3.4],
    [4.8, 5],
  ]),
  smooth(E39),
  smooth(E45N),
];
const TUNNEL = smooth([
  [4.5, -1.6],
  [4.55, 0],
  [4.6, 1.7],
]);

const PRIMARY: Km[][] = [
  [
    [0.25, 1.7],
    [1.4, 3.6],
    [2.9, 6.6],
    [3.9, 10.2],
  ],
  [
    [0.25, 1.7],
    [0.5, 10],
    [1.3, 24.5],
    [2.4, 35],
    [3.6, 45.7],
  ],
  [
    [0, 1.0],
    [-1.6, 2.6],
    [-5.6, 6.4],
    [-11.5, 11],
    [-16, 19],
    [-20.2, 22.2],
  ],
  [
    [-11.5, 11],
    [-12.6, 22],
    [-12.5, 35.4],
    [-5, 41.5],
    [3.6, 45.7],
  ],
  [
    [3.6, 45.7],
    [10, 46.6],
    [18, 46.2],
    [30, 44.2],
    [36.6, 43.4],
  ],
  [
    [10, 10],
    [16, 11.4],
    [22, 12],
    [30.2, 11.4],
  ],
  [
    [0, -1.5],
    [-0.3, -4],
    [-0.7, -9],
    [-1.4, -30],
  ],
  [
    [0, -1.5],
    [-6, -3.6],
    [-12, -6.6],
    [-17, -9],
  ],
  [
    [0.5, -0.52],
    [1.3, -0.72],
    [2.2, -0.9],
    [3.6, -1.6],
    [4.5, -1.6],
  ],
  [
    [0, -3.2],
    [0, -1.5],
    [0, 0.2],
  ],
  [
    [5.4, 45],
    [4.7, 45.2],
    [3.6, 45.7],
  ],
  [
    [3, 24.5],
    [2.4, 24.5],
    [1.3, 24.5],
  ],
  [
    [3.3, 4.9],
    [4.2, 5.4],
    [5.2, 6.1],
    [7, 7.6],
  ],
];

const STREETS: Km[][] = [
  // Aalborg
  [
    [0.12, -1.6],
    [0.12, -0.15],
  ],
  [
    [-0.7, -0.32],
    [0.5, -0.52],
  ],
  [
    [-1.7, -0.62],
    [0, -0.72],
    [1.3, -0.72],
  ],
  [
    [-0.4, -1.25],
    [1.9, -1.4],
  ],
  [
    [-2.7, -0.2],
    [-0.7, -0.32],
  ],
  [
    [1.2, -1.2],
    [1.9, -3.2],
  ],
  [
    [-1.9, 0.02],
    [0, -0.1],
    [1.6, -0.02],
    [3.2, 0.3],
  ],
  [
    [-1.0, -0.2],
    [-1.1, -2.2],
  ],
  [
    [0.7, -0.1],
    [0.8, -2.4],
  ],
  [
    [-2, -1.5],
    [0, -1.5],
    [2.6, -2.2],
  ],
  // Nørresundby
  [
    [-1.3, 1.5],
    [0.25, 1.7],
    [0.8, 1.82],
    [1.6, 1.9],
  ],
  [
    [0.25, 1.7],
    [0.4, 3.2],
  ],
  [
    [-0.8, 1.2],
    [-0.9, 2.8],
  ],
  [
    [1.0, 1.3],
    [1.2, 2.9],
  ],
  // Hjørring
  [
    [2.4, 45.25],
    [3.7, 45.75],
    [4.1, 45.55],
  ],
  [
    [3.2, 44.3],
    [3.5, 46.9],
  ],
  [
    [4.2, 44.5],
    [4.0, 46.7],
  ],
  [
    [2.3, 46.3],
    [4.9, 46.5],
  ],
  [
    [2.7, 44.8],
    [4.7, 44.95],
  ],
  [
    [2.7, 44.6],
    [2.6, 46.6],
  ],
  // Frederikshavn
  [
    [35.6, 42.7],
    [36.9, 43.2],
    [37.3, 43.5],
  ],
  [
    [36.5, 41.9],
    [36.9, 44.6],
  ],
  [
    [35.7, 43.9],
    [37.5, 44.0],
  ],
  [
    [36, 42],
    [35.9, 44.8],
  ],
  // Brønderslev
  [
    [0.3, 24.2],
    [1.4, 24.6],
  ],
  [
    [1.2, 23.4],
    [1.3, 25.7],
  ],
  [
    [0.6, 25.2],
    [2.2, 25.3],
  ],
];

const RAIL = smooth([
  [-0.75, -3],
  [-0.75, 0.2],
  [-0.7, 1.1],
  [0.9, 10],
  [1.5, 24.5],
  [2.6, 36],
  [3.3, 45.3],
  [12, 47.4],
  [24, 47],
  [33, 45],
  [36.4, 43.9],
]);

type Label = { t: string; e: number; n: number; kind: "city" | "town" | "water" | "detail"; min: number };
const LABELS: Label[] = [
  { t: "Aalborg", e: 0.1, n: -2.5, kind: "city", min: 0 },
  { t: "Hjørring", e: 3.6, n: 47.9, kind: "city", min: 0 },
  { t: "Frederikshavn", e: 31.4, n: 41.2, kind: "city", min: 0 },
  { t: "Brønderslev", e: -2.6, n: 24.6, kind: "city", min: 0 },
  { t: "Nørresundby", e: 0.4, n: 2.9, kind: "town", min: 1.7 },
  { t: "Sæby", e: 33.2, n: 30, kind: "town", min: 0.62 },
  { t: "Hirtshals", e: 2.4, n: 57.6, kind: "town", min: 0.62 },
  { t: "Løkken", e: -9.8, n: 35.2, kind: "town", min: 0.62 },
  { t: "Aabybro", e: -11.5, n: 9.2, kind: "town", min: 0.62 },
  { t: "Vodskov", e: 9.6, n: 7.2, kind: "town", min: 0.9 },
  { t: "Dronninglund", e: 22, n: 10.2, kind: "town", min: 0.62 },
  { t: "Nibe", e: -17, n: -11, kind: "town", min: 0.62 },
  { t: "Hals", e: 21, n: -8.6, kind: "town", min: 0.62 },
  { t: "Limfjorden", e: -18, n: -3, kind: "water", min: 0 },
  { t: "Limfjorden", e: 1.7, n: 0.62, kind: "water", min: 2.6 },
  { t: "Jammerbugt", e: -19, n: 44, kind: "water", min: 0 },
  { t: "Kattegat", e: 38.2, n: 18, kind: "water", min: 0 },
  { t: "Limfjordsbroen", e: -0.62, n: 0.62, kind: "detail", min: 3.2 },
  { t: "Egholm", e: -3.7, n: 0.5, kind: "detail", min: 2.2 },
  { t: "Østergade", e: 3.1, n: 45.7, kind: "detail", min: 3.2 },
  { t: "E39", e: 4.9, n: 30, kind: "detail", min: 0.9 },
  { t: "E45", e: 19.6, n: 17.4, kind: "detail", min: 0.9 },
];

/** The base map never changes, so it renders once. */
const BaseMap = memo(function BaseMap() {
  return (
    <>
      <rect x={-4000} y={-4000} width={9000} height={9000} className="nk-m-land" />
      <path d={MOOR} className="nk-m-moor" />
      {WOODS.map((d, i) => (
        <path key={i} d={d} className="nk-m-wood" />
      ))}
      {TOWNS.map((d, i) => (
        <path key={i} d={d} className="nk-m-town" />
      ))}
      <path d={JAMMERBUGT} className="nk-m-sea" />
      <path d={KATTEGAT} className="nk-m-sea" />
      <path d={BREDNING} className="nk-m-sea" />
      <path d={EGHOLM_WATER} className="nk-m-water" />
      <path d={FJORD} className="nk-m-fjord-edge" />
      <path d={FJORD} className="nk-m-fjord" />
      <path d={EGHOLM} className="nk-m-isle" />
      <path d={RAIL} className="nk-m-rail" />
      <g className="nk-m-streets">
        {STREETS.map((p, i) => (
          <path key={i} d={smooth(p)} />
        ))}
      </g>
      <g className="nk-m-primary">
        {PRIMARY.map((p, i) => (
          <path key={i} d={smooth(p)} />
        ))}
      </g>
      <path d={TUNNEL} className="nk-m-tunnel" />
      <g className="nk-m-motorway">
        {MOTORWAYS.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
    </>
  );
});

/* ──────────────────────────────── timeline ─────────────────────────────── */

/** Seconds: the whole route in view, the dive to the pickup, the drive. */
export const INTRO = 1.3;
export const DIVE = 1.4;
export const DRIVE = 9.6;
export const TOTAL = INTRO + DIVE + DRIVE;

const Z_CITY = 5.2;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const sstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a || 1), 0, 1);
  return t * t * (3 - 2 * t);
};
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export type MapTick = {
  /** 0..1 along the route. */
  frac: number;
  /** Seconds since the shipment was booked, capped at TOTAL. */
  t: number;
};

export function TrackMap({
  route,
  getT,
  onTick,
  focusY = 300,
  eta,
  destLabel,
  children,
}: {
  route: Km[];
  /** Seconds on the shipment's clock. */
  getT: () => number;
  onTick?: (tick: MapTick) => void;
  /** Where on the glass the van is held, in px from the top. */
  focusY?: number;
  /** Text in the bubble over the van. */
  eta?: string;
  destLabel: string;
  children?: ReactNode;
}) {
  const d = useMemo(() => smooth(route), [route]);
  const [panned, setPanned] = useState(false);

  const box = useRef<HTMLDivElement>(null);
  const world = useRef<SVGGElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const line = useRef<SVGPathElement>(null);
  const ahead = useRef<SVGPathElement>(null);
  const done = useRef<SVGPathElement>(null);
  const glow = useRef<SVGPathElement>(null);
  const van = useRef<HTMLDivElement>(null);
  const vanBody = useRef<HTMLDivElement>(null);
  const pinA = useRef<HTMLDivElement>(null);
  const pinB = useRef<HTMLDivElement>(null);
  const labels = useRef<(SVGGElement | null)[]>([]);
  const pan = useRef({ x: 0, y: 0, home: false, drag: false, px: 0, py: 0 });
  const tick = useRef(onTick);
  tick.current = onTick;
  const clock = useRef(getT);
  clock.current = getT;

  useEffect(() => {
    const path = line.current;
    if (!path || !world.current || !svg.current) return;
    const L = path.getTotalLength();

    // Zoom along the route: close in town at both ends, wide on the open road.
    const zMid = clamp((330 / L) * 2.5, 0.85, Z_CITY);
    const lead = Math.min(4.2 * U, L * 0.42);
    const zoomAt = (s: number) => {
      const mid = sstep(0.4 * U, lead, s) * (1 - sstep(L - lead, L - 0.5 * U, s));
      return Math.exp(Math.log(Z_CITY) + (Math.log(zMid) - Math.log(Z_CITY)) * mid);
    };

    // Distance over time, so the van crosses the glass at an even pace
    // whatever the zoom, and eases away from and up to the kerb.
    const N = 480;
    const time = new Float32Array(N + 1);
    for (let i = 1; i <= N; i++) {
      const s = ((i - 0.5) / N) * L;
      const ramp = Math.min(1, s / (0.7 * U), (L - s) / (0.7 * U));
      const px = 26 + 100 * ramp;
      time[i] = time[i - 1] + L / N / (px / zoomAt(s));
    }
    const distAt = (t: number) => {
      const target = (clamp(t, 0, DRIVE) / DRIVE) * time[N];
      let lo = 0;
      let hi = N;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (time[mid] <= target) lo = mid;
        else hi = mid;
      }
      const span = time[hi] - time[lo] || 1;
      return ((lo + (target - time[lo]) / span) / N) * L;
    };

    // The whole route in view.
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let i = 0; i <= 40; i++) {
      const p = path.getPointAtLength((i / 40) * L);
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
    }
    const over = {
      x: (minX + maxX) / 2,
      y: (minY + maxY) / 2,
      k: Math.min(250 / (maxX - minX || 1), 330 / (maxY - minY || 1), Z_CITY),
    };
    const a = path.getPointAtLength(0);
    const b = path.getPointAtLength(L);

    for (const el of [ahead.current, done.current, glow.current]) {
      if (el) el.style.strokeDasharray = `0 ${L + 10}`;
    }

    let raf = 0;
    let heading = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const t = clock.current();
      let s = 0;
      let cam = over;
      let shown = 1;
      if (t < INTRO) {
        shown = ease(clamp(t / (INTRO * 0.8), 0, 1));
      } else if (t < INTRO + DIVE) {
        const u = ease((t - INTRO) / DIVE);
        cam = {
          x: over.x + (a.x - over.x) * u,
          y: over.y + (a.y - over.y) * u,
          k: Math.exp(Math.log(over.k) + (Math.log(Z_CITY) - Math.log(over.k)) * u),
        };
      } else {
        s = distAt(t - INTRO - DIVE);
        const p = path.getPointAtLength(s);
        cam = { x: p.x, y: p.y, k: zoomAt(s) };
      }

      const here = path.getPointAtLength(s);
      const next = path.getPointAtLength(Math.min(L, s + 1.5));
      const prev = path.getPointAtLength(Math.max(0, s - 1.5));
      const want = (Math.atan2(next.y - prev.y, next.x - prev.x) * 180) / Math.PI + 90;
      let turn = want - heading;
      turn = ((((turn + 180) % 360) + 360) % 360) - 180;
      heading += turn;

      const o = pan.current;
      if (o.home) {
        o.x *= 0.82;
        o.y *= 0.82;
        if (Math.abs(o.x) + Math.abs(o.y) < 0.5) {
          o.x = 0;
          o.y = 0;
          o.home = false;
        }
      }
      const k = cam.k;
      const tx = 195 - cam.x * k + o.x;
      const ty = focusY - cam.y * k + o.y;
      world.current!.setAttribute("transform", `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${k.toFixed(4)})`);

      // Strokes are drawn in screen pixels that grow gently with the zoom.
      const root = svg.current!;
      root.style.setProperty("--u", String(Math.pow(k, 0.45) / k));
      root.style.setProperty("--px", String(1 / k));
      root.style.setProperty("--streets", String(sstep(1.5, 2.6, k)));
      root.style.setProperty("--rail", String(sstep(0.7, 1.3, k) * 0.7));

      if (ahead.current) ahead.current.style.strokeDasharray = `${(shown * L).toFixed(1)} ${L + 10}`;
      const gone = `${s.toFixed(1)} ${L + 10}`;
      if (done.current) done.current.style.strokeDasharray = gone;
      if (glow.current) glow.current.style.strokeDasharray = gone;

      for (let i = 0; i < LABELS.length; i++) {
        const el = labels.current[i];
        if (!el) continue;
        const l = LABELS[i];
        const vis = l.min === 0 ? 1 : sstep(l.min, l.min * 1.25, k);
        el.style.opacity = String(vis);
        if (vis > 0) el.setAttribute("transform", `translate(${wx(l.e)} ${wy(l.n)}) scale(${(1 / k).toFixed(4)})`);
      }

      const place = (el: HTMLElement | null, p: { x: number; y: number }) => {
        if (el) el.style.transform = `translate3d(${(p.x * k + tx).toFixed(1)}px, ${(p.y * k + ty).toFixed(1)}px, 0)`;
      };
      place(pinA.current, a);
      place(pinB.current, b);
      place(van.current, here);
      if (vanBody.current) {
        const size = 0.74 + 0.26 * sstep(0.8, 3.2, k);
        vanBody.current.style.transform = `rotate(${heading.toFixed(1)}deg) scale(${size.toFixed(3)})`;
      }
      if (van.current) van.current.dataset.moving = s > 0 && s < L ? "true" : "false";
      if (pinB.current) pinB.current.dataset.near = k > 2.4 && s > L * 0.5 ? "true" : "false";

      tick.current?.({ frac: s / L, t });
    };
    frame();
    return () => cancelAnimationFrame(raf);
  }, [d, focusY]);

  return (
    <div
      ref={box}
      className="nk-map"
      onPointerDown={(e) => {
        const o = pan.current;
        o.drag = true;
        o.home = false;
        o.px = e.clientX;
        o.py = e.clientY;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const o = pan.current;
        if (!o.drag || !box.current) return;
        // The stage is scaled to fit the device; drag in stage pixels.
        const scale = box.current.getBoundingClientRect().width / box.current.offsetWidth || 1;
        o.x += (e.clientX - o.px) / scale;
        o.y += (e.clientY - o.py) / scale;
        o.px = e.clientX;
        o.py = e.clientY;
        if (!panned && Math.abs(o.x) + Math.abs(o.y) > 12) setPanned(true);
      }}
      onPointerUp={() => (pan.current.drag = false)}
      onPointerCancel={() => (pan.current.drag = false)}
    >
      <svg ref={svg} className="nk-map__svg" width="390" height="844" viewBox="0 0 390 844">
        <g ref={world}>
          <BaseMap />
          <path ref={line} d={d} fill="none" stroke="none" />
          <path ref={ahead} d={d} className="nk-m-ahead" />
          <path ref={glow} d={d} className="nk-m-glow" />
          <path ref={done} d={d} className="nk-m-done" />
          {LABELS.map((l, i) => (
            <g
              key={i}
              ref={(el) => {
                labels.current[i] = el;
              }}
              className={`nk-m-label nk-m-label--${l.kind}`}
            >
              <text textAnchor="middle">{l.t}</text>
            </g>
          ))}
        </g>
      </svg>

      <div ref={pinA} className="nk-pin nk-pin--from">
        <i />
      </div>
      <div ref={pinB} className="nk-pin nk-pin--to" data-near="false">
        <i />
        <span>{destLabel}</span>
      </div>
      <div ref={van} className="nk-van" data-moving="false">
        <span className="nk-van__halo" />
        <div ref={vanBody} className="nk-van__body">
          <svg viewBox="0 0 28 48" width="28" height="48">
            <rect x="3" y="2" width="22" height="44" rx="6" fill="rgba(4,12,28,.35)" transform="translate(1.2 1.6)" />
            <rect x="3" y="2" width="22" height="44" rx="6" fill="#fff" />
            <path d="M5.4 12.6c0-3.6 2.6-6 8.6-6s8.6 2.4 8.6 6v3H5.4v-3Z" fill="#0b1b33" />
            <rect x="5.4" y="19" width="17.2" height="23.4" rx="2.4" fill="#e9eef7" />
            <rect x="12.4" y="19" width="3.2" height="23.4" fill="#1f5eff" />
            <rect x="1.2" y="12.4" width="2.6" height="4.4" rx="1.2" fill="#fff" />
            <rect x="24.2" y="12.4" width="2.6" height="4.4" rx="1.2" fill="#fff" />
          </svg>
        </div>
        {eta ? <em className="nk-van__eta">{eta}</em> : null}
      </div>

      {panned ? (
        <button
          type="button"
          className="nk-map__home"
          aria-label="Centrér på bilen"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => {
            pan.current.home = true;
            setPanned(false);
          }}
        >
          {children}
        </button>
      ) : null}
    </div>
  );
}
