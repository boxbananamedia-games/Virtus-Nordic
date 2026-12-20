import { useEffect, useMemo, useRef } from "react";
import { AnimatePresence, motion, useAnimationControls, type Transition } from "motion/react";
import { Pressable } from "../../kit";
import { IMG, flavour, type Build } from "./data";

/**
 * The ice cream itself: a cone or cup with scoops stacked on it.
 *
 * Every piece is a cut-out photograph positioned from the bottom of a rig, so
 * a scoop "lands" by falling to its seat, squashing, and nudging everything
 * under it. The rig scales down as the stack grows so the top always fits.
 */

const SCOOP_W = 128;
const STEP = 68;
const BASES = {
  cone: { w: 92, h: 206, seat: 172, src: `${IMG}/cone.webp` },
  cup: { w: 138, h: 115, seat: 58, src: `${IMG}/cup.webp` },
} as const;
const GUF = { w: 98, h: 90, sink: 40 };
const BOLLE = { w: 60, h: 68, sink: 16 };
const TILT = [-4, 5, -3, 4];

const SPRINKLE_COLOURS = ["#e23a76", "#ffd34d", "#ffffff", "#7fd1ae", "#6fb7ee", "#ff9a52"];

/** Small deterministic generator: the same sprinkles every time. */
function sprinkles(count: number) {
  let s = 7;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  return Array.from({ length: count }, (_, i) => {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd());
    return {
      x: Math.cos(a) * r * 44,
      y: Math.sin(a) * r * 20 + Math.abs(Math.cos(a) * r) * 14,
      rot: rnd() * 180,
      colour: SPRINKLE_COLOURS[i % SPRINKLE_COLOURS.length],
      delay: rnd() * 0.22,
    };
  });
}
const SPRINKLES = sprinkles(26);

const DROP: Transition = {
  duration: 0.9,
  times: [0, 0.4, 0.52, 0.74, 1],
  ease: ["easeIn", "easeOut", "easeInOut", "easeOut"],
};

function layout(build: Build) {
  const base = BASES[build.base];
  const n = build.scoops.length;
  const scoops = build.scoops.map((s, i) => {
    const f = flavour(s.id);
    return { ...s, bottom: base.seat + i * STEP, h: SCOOP_W * f.ratio, tilt: TILT[i % 4] };
  });
  let top = n ? scoops[n - 1].bottom + scoops[n - 1].h : base.h;
  const has = (id: string) => n > 0 && build.toppings.includes(id as never);
  const krymmel = has("krymmel") ? { bottom: scoops[n - 1].bottom + scoops[n - 1].h * 0.66 } : null;
  let guf = null;
  if (has("guf")) {
    guf = { bottom: top - GUF.sink };
    top = guf.bottom + GUF.h;
  }
  let bolle = null;
  if (has("bolle")) {
    bolle = { bottom: top - (guf ? 24 : BOLLE.sink) };
    top = bolle.bottom + BOLLE.h;
  }
  return { base, scoops, krymmel, guf, bolle, height: top };
}

export function Tower({
  build,
  height,
  still = false,
  onRemove,
  minScale = 0.78,
}: {
  build: Build;
  /** Height of the box the tower lives in, in stage px. */
  height: number;
  /** A finished picture of the order: nothing drops, nothing is tappable. */
  still?: boolean;
  onRemove?: (key: number) => void;
  minScale?: number;
}) {
  const l = useMemo(() => layout(build), [build]);
  const pad = still ? 4 : 18;
  const room = height - pad * 2;
  const scale = Math.max(still ? 0 : minScale, Math.min(1, room / l.height));
  // When even the smallest scale is too tall, let the cone run off the bottom.
  const sink = Math.max(0, l.height * scale - room);

  const bump = useAnimationControls();
  const count = build.scoops.length + build.toppings.length;
  const prev = useRef(count);
  useEffect(() => {
    if (!still && count > prev.current) {
      void bump.start({
        y: [0, 0, 9, -3, 0],
        scaleY: [1, 1, 0.975, 1.008, 1],
        transition: { duration: 0.86, times: [0, 0.4, 0.52, 0.74, 1] },
      });
    }
    prev.current = count;
  }, [bump, count, still]);

  const drop = (tilt: number) =>
    still
      ? { initial: false as const }
      : {
          initial: { y: -470, scaleX: 0.96, scaleY: 1.06, rotate: tilt - 14 },
          animate: {
            y: [-470, 0, 0, 0, 0],
            scaleX: [0.96, 0.96, 1.15, 0.98, 1],
            scaleY: [1.06, 1.06, 0.78, 1.05, 1],
            rotate: [tilt - 14, tilt, tilt, tilt, tilt],
          },
          transition: DROP,
        };

  return (
    <div className="gf-tower" style={{ height }} data-still={still ? "true" : "false"}>
      <motion.div
        className="gf-tower__rig"
        style={{ bottom: pad, originY: 1 }}
        initial={false}
        animate={{ scale, y: sink }}
        transition={{ type: "spring", stiffness: 210, damping: 24 }}
      >
        <motion.div className="gf-tower__bump" style={{ originY: 1 }} animate={bump}>
          <span
            className="gf-tower__shadow"
            style={{ width: l.base.w * 1.25, marginLeft: (-l.base.w * 1.25) / 2 }}
          />
          {build.base === "cone" && <BaseImage base="cone" still={still} />}

          <AnimatePresence initial={!still}>
            {l.scoops.map((s, i) => (
              <motion.div
                key={s.key}
                className="gf-tower__it"
                style={{
                  width: SCOOP_W,
                  height: s.h,
                  marginLeft: -SCOOP_W / 2,
                  // The cup's front wall sits between the first scoop and the rest.
                  zIndex: i === 0 ? 1 : 3 + i,
                }}
                initial={{ y: -s.bottom }}
                animate={{ y: -s.bottom }}
                exit={{ scale: 0.3, opacity: 0, transition: { duration: 0.18 } }}
                transition={{ type: "spring", stiffness: 300, damping: 22 }}
              >
                <motion.span className="gf-tower__piece" style={{ originY: 1 }} {...drop(s.tilt)}>
                  {onRemove && !still ? (
                    <Pressable
                      tour={`scoop-${i}`}
                      className="gf-tower__hit"
                      feedback="none"
                      sound="pop"
                      aria-label={`Fjern ${flavour(s.id).name}`}
                      onPress={() => onRemove(s.key)}
                    >
                      <img src={`${IMG}/${s.id}.webp`} alt="" draggable={false} />
                    </Pressable>
                  ) : (
                    <img src={`${IMG}/${s.id}.webp`} alt="" draggable={false} />
                  )}
                </motion.span>
              </motion.div>
            ))}
          </AnimatePresence>

          {build.base === "cup" && <BaseImage base="cup" still={still} />}

          <AnimatePresence initial={!still}>
            {l.krymmel && (
              <motion.div
                // Re-sprinkle when the scoop they sit on changes.
                key={`k${build.scoops[build.scoops.length - 1].key}`}
                className="gf-tower__it gf-tower__krymmel"
                style={{ zIndex: 12 }}
                initial={{ y: -l.krymmel.bottom }}
                animate={{ y: -l.krymmel.bottom }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
              >
                {SPRINKLES.map((p, i) => (
                  <motion.i
                    key={i}
                    style={{ background: p.colour, left: p.x, top: -p.y }}
                    initial={still ? false : { y: -300, opacity: 0, rotate: p.rot + 90 }}
                    animate={{ y: 0, opacity: 1, rotate: p.rot }}
                    transition={{ duration: 0.34, delay: p.delay, ease: "easeIn" }}
                  />
                ))}
              </motion.div>
            )}
            {l.guf && (
              <motion.div
                key="guf"
                className="gf-tower__it"
                style={{ width: GUF.w, height: GUF.h, marginLeft: -GUF.w / 2, zIndex: 14 }}
                initial={{ y: -l.guf.bottom }}
                animate={{ y: -l.guf.bottom }}
                exit={{ scale: 0.3, opacity: 0, transition: { duration: 0.18 } }}
                transition={{ type: "spring", stiffness: 300, damping: 22 }}
              >
                <motion.span className="gf-tower__piece" style={{ originY: 1 }} {...drop(0)}>
                  <img src={`${IMG}/guf.webp`} alt="" draggable={false} />
                </motion.span>
              </motion.div>
            )}
            {l.bolle && (
              <motion.div
                key="bolle"
                className="gf-tower__it"
                style={{ width: BOLLE.w, height: BOLLE.h, marginLeft: -BOLLE.w / 2, zIndex: 16 }}
                initial={{ y: -l.bolle.bottom }}
                animate={{ y: -l.bolle.bottom }}
                exit={{ scale: 0.3, opacity: 0, transition: { duration: 0.18 } }}
                transition={{ type: "spring", stiffness: 300, damping: 22 }}
              >
                <motion.span className="gf-tower__piece" style={{ originY: 1 }} {...drop(6)}>
                  <img src={`${IMG}/floedebolle.webp`} alt="" draggable={false} />
                </motion.span>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </div>
  );
}

function BaseImage({ base, still }: { base: "cone" | "cup"; still: boolean }) {
  const b = BASES[base];
  return (
    <motion.img
      key={base}
      className="gf-tower__base"
      src={b.src}
      alt=""
      draggable={false}
      style={{ width: b.w, height: b.h, marginLeft: -b.w / 2, zIndex: base === "cup" ? 2 : 0 }}
      initial={still ? false : { y: 36, opacity: 0, scale: 0.9 }}
      animate={{ y: 0, opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 320, damping: 20 }}
    />
  );
}
