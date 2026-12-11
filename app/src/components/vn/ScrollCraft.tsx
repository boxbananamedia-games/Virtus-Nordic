import { useEffect, useRef, useState } from "react";
import { useLang } from "../../lib/language";
import { onScrollFrame } from "../../lib/scroll-sync";

/**
 * ScrollCraft — "The reality" scroll film.
 *
 * Seven Seedance 2.0 legs that together are ONE continuous forward take: bus
 * stop -> cafe -> train -> crossing -> canteen -> living room -> a phone in the
 * dark, ending on its blank screen, where the Polaris logo lands. Each leg was
 * rendered from the previous leg's actual last frame, so every seam is the same
 * picture on both sides and the camera never reverses across one. Prompts and
 * the generator live in art-source/scroll-world/.
 *
 * Scroll scrubs video.currentTime, not a frame sequence. The old canvas film
 * shipped 96 stills for ~55 seconds of footage — under two frames a second,
 * snapped to the nearest one, which is what made it read as a slideshow. Video
 * keeps every frame, and the playhead is eased toward the scroll target rather
 * than set to it, so a wheel notch becomes a glide instead of a jump.
 *
 * Scope: everything here is local to the section. No document-level styles, and
 * the animation loop only runs while the playhead is still travelling — once it
 * settles it stops, so the film costs nothing while it is off screen.
 *
 * Fallbacks: prefers-reduced-motion and no-JS show the closing caption.
 */

export const FILM_LEGS = 7;

/** Relative scroll share per leg. More share = a slower, longer dwell. */
const LEG_WEIGHTS = [1, 1, 1, 1, 1, 1, 1.15];

/** Share of the scrub held after the last leg, on the blank screen, while the
 *  logo lands and before the section dissolves into the page. */
const END_HOLD = 0.08;

/** Seam dissolve, as a share of the incoming leg. The seams are already the
 *  same frame; this only hides Seedance's slight colour drift at the handoff. */
const SEAM = 0.06;

/** Easing time constant for the playhead, in ms. Time-based, so it feels the
 *  same at 60Hz and 120Hz. */
const TAU_MS = 110;

/** A jump bigger than this (in legs) — an anchor link, a reload mid-page — is
 *  snapped to instead of eased, rather than fast-forwarding through the film. */
const SNAP_LEGS = 1.5;

/** Legs ahead of and behind the playhead that are fetched in advance. */
const AHEAD = 2;
const BEHIND = 1;

const BOUNDS: number[] = (() => {
  const total = LEG_WEIGHTS.reduce((a, b) => a + b, 0);
  const out: number[] = [];
  let acc = 0;
  for (const w of LEG_WEIGHTS) {
    out.push(acc / total);
    acc += w;
  }
  out.push(1);
  return out;
})();

/** Section progress (0..1) -> playhead in legs (0..FILM_LEGS). */
function playheadAt(p: number) {
  const f = Math.min(1, Math.max(0, p / (1 - END_HOLD)));
  let i = 0;
  while (i < FILM_LEGS - 1 && f >= BOUNDS[i + 1]) i += 1;
  return i + (f - BOUNDS[i]) / (BOUNDS[i + 1] - BOUNDS[i]);
}

/** Playhead (legs) -> section progress. Used to cue captions to scenes. */
function progressAt(leg: number) {
  const i = Math.min(FILM_LEGS - 1, Math.floor(leg));
  return (BOUNDS[i] + (leg - i) * (BOUNDS[i + 1] - BOUNDS[i])) * (1 - END_HOLD);
}

/* Where each caption BEGINS, as a position in the film (leg index + share of
   that leg). Each runs until the next begins; the last holds until the logo
   arrives. The bus stop plays caption-free so the scene can land first. */
const CAPTION_STARTS = [1.12, 2.12, 3.12, 5.08, 6.3].map(progressAt);
const FINALE_OUT = 1 - END_HOLD * 0.9;

/* One placement per caption, each clear of its scene's subject: cafe, train,
   crossing, living room, and the push-in to the phone. */
const CAPTION_POS: React.CSSProperties[] = [
  { left: "7%", bottom: "13%", textAlign: "left", maxWidth: "34rem" },
  { left: "7%", top: "12%", textAlign: "left", maxWidth: "32rem" },
  { right: "7%", top: "12%", textAlign: "right", maxWidth: "32rem" },
  { left: "7%", top: "12%", textAlign: "left", maxWidth: "30rem" },
  // Centred via left/right:0 + margin auto (not translateX) so the caption's
  // entrance/drift animations own `transform` without fighting a static offset.
  { left: 0, right: 0, margin: "0 auto", bottom: "12%", textAlign: "center", maxWidth: "38rem" },
];

/* Phones are meant to get their own chain, rendered natively in 9:16 and
   composed for a tall screen rather than cropped out of the wide film. Those
   files (`leg-i-m.mp4` / `leg-i-m.webp`) do not exist yet, so until they do,
   phones play the wide film letterboxed (styles.css, "scroll film"). Flip this
   to true once all seven tall pairs are in public/film/, and drop the phone
   `object-fit: contain` rule at the same time. */
const PHONE_CHAIN = false;
const MOBILE_MQ = "(max-width: 767px)";
const clipSrc = (i: number, mobile: boolean) =>
  `/film/leg-${i}${mobile && PHONE_CHAIN ? "-m" : ""}.mp4`;
const posterSrc = (i: number, mobile: boolean) =>
  `/film/leg-${i}${mobile && PHONE_CHAIN ? "-m" : ""}.webp`;

const smoothstep = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

export function ScrollCraft() {
  const { t } = useLang();
  const outerRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const legRefs = useRef<(HTMLDivElement | null)[]>([]);
  const captionIdxRef = useRef(-1);
  const [caption, setCaption] = useState(-1);
  const finaleFadeRef = useRef(false);
  const [finaleFaded, setFinaleFaded] = useState(false);
  const [staticMode, setStaticMode] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStaticMode(true);
      return;
    }
    const outer = outerRef.current;
    const stage = stageRef.current;
    const layers = legRefs.current;
    if (!outer || !stage || layers.length < FILM_LEGS || layers.some((l) => !l)) return;

    const mobile = window.matchMedia(MOBILE_MQ).matches;
    // Phone decoders pay for every frame between a keyframe and the seek
    // target, so a coarser step there means fewer decodes per flick.
    const SEEK_EPS = mobile ? 0.03 : 1 / 60;

    const videos: (HTMLVideoElement | null)[] = Array(FILM_LEGS).fill(null);
    const ready: boolean[] = Array(FILM_LEGS).fill(false);
    const urls: string[] = [];
    const requested = new Set<number>();
    const controllers: AbortController[] = [];
    let disposed = false;
    let armed = false;
    let userReady = false;

    /* iOS will not paint a seeked frame from a muted video that has never
       played. Priming it (play -> pause) inside the first touch fixes that; on
       desktop it is unnecessary and skipped. */
    const prime = (v: HTMLVideoElement) => {
      if (!mobile) return;
      const run = v.play();
      if (run) run.then(() => v.pause()).catch(() => {});
    };
    const onFirstGesture = () => {
      userReady = true;
      for (const v of videos) if (v) prime(v);
    };
    if (mobile) {
      window.addEventListener("touchstart", onFirstGesture, { once: true, passive: true });
    }

    /* Clips are fetched whole and played from a blob URL. A blob is always
       seekable; a file served without byte-range support pins seekable to
       [0,0] and every seek lands on frame 0. */
    const load = (i: number) => {
      if (requested.has(i) || i < 0 || i >= FILM_LEGS) return;
      requested.add(i);
      const ac = new AbortController();
      controllers.push(ac);
      fetch(clipSrc(i, mobile), { signal: ac.signal })
        .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
        .then((blob) => {
          if (disposed) return;
          const url = URL.createObjectURL(blob);
          urls.push(url);
          const v = document.createElement("video");
          v.className = "film-media film-video";
          v.muted = true;
          v.playsInline = true;
          v.preload = "auto";
          v.disablePictureInPicture = true;
          v.setAttribute("muted", "");
          v.setAttribute("playsinline", "");
          v.setAttribute("aria-hidden", "true");
          v.addEventListener("loadeddata", () => {
            ready[i] = true;
            if (userReady) prime(v);
            kick();
          });
          // Hide the poster only once the video has painted a real frame — on
          // iOS a muted, never-played video can be ready and still blank.
          v.addEventListener("seeked", () => layers[i]!.setAttribute("data-ready", "true"), {
            once: true,
          });
          v.addEventListener("seeked", kick);
          v.src = url;
          layers[i]!.appendChild(v);
          videos[i] = v;
        })
        // A clip that will not load leaves its poster up; the film still
        // plays through on the neighbours.
        .catch(() => {});
    };

    const syncWindow = (h: number) => {
      if (!armed) return;
      const k = Math.min(FILM_LEGS - 1, Math.floor(h));
      // Nearest first, so the leg under the playhead wins the connection.
      for (const d of [0, 1, -1, 2, -2]) {
        if (d > AHEAD || -d > BEHIND) continue;
        load(k + d);
      }
    };

    /** Seek leg i to a share of its length. Returns true once it is there. */
    const seek = (i: number, share: number) => {
      const v = videos[i];
      if (!v || !ready[i] || !v.duration) return true;
      // Stop a hair short of the end: seeking to duration exactly can show a
      // black frame in some decoders.
      const time = Math.min(v.duration - 0.04, Math.max(0, share * v.duration));
      if (Math.abs(v.currentTime - time) <= SEEK_EPS) return true;
      // Never queue a seek on top of one in flight — that is what freezes a
      // fast flick. The loop comes back and takes the latest target instead.
      if (v.seeking) return false;
      v.currentTime = time;
      return false;
    };

    let target = 0;
    let head = 0;
    let lastPainted = -1;

    /** Lay out the legs for a playhead. Returns true when nothing is pending. */
    const paint = (h: number) => {
      const k = Math.min(FILM_LEGS - 1, Math.floor(h));
      const local = h - k;
      const inSeam = k > 0 && local < SEAM;
      let settled = true;
      for (let i = 0; i < FILM_LEGS; i += 1) {
        let op = 0;
        if (i === k) op = inSeam ? smoothstep(local / SEAM) : 1;
        // The outgoing leg holds its last frame underneath while the incoming
        // one dissolves in over it.
        else if (i === k - 1 && inSeam) op = 1;
        const layer = layers[i]!;
        if (h !== lastPainted) {
          layer.style.opacity = op ? String(op) : "0";
          layer.style.visibility = op ? "visible" : "hidden";
        }
        if (op) settled = seek(i, i === k ? local : 1) && settled;
      }
      lastPainted = h;
      return settled;
    };

    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(64, now - last || 16);
      last = now;
      const gap = target - head;
      head = Math.abs(gap) < 1e-4 ? target : head + gap * (1 - Math.exp(-dt / TAU_MS));
      const settled = paint(head);
      if (head !== target || !settled) raf = requestAnimationFrame(tick);
    };
    function kick() {
      if (raf || disposed) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }

    // Start fetching a viewport ahead, so the first leg is decoded before the
    // film reaches the top of the screen rather than after.
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          armed = true;
          syncWindow(target);
          io.disconnect();
        }
      },
      { rootMargin: "100% 0px" },
    );
    io.observe(outer);

    let fadeTop = 0;
    let fadeBottom = 0;
    let p = 0;
    let scrubbable = false;

    const unsubscribe = onScrollFrame({
      measure: () => {
        const rect = outer.getBoundingClientRect();
        const vh = window.innerHeight || 1;
        fadeTop = Math.min(1, Math.max(0, rect.top / vh));
        fadeBottom = Math.min(1, Math.max(0, (vh - rect.bottom) / vh));
        const scrollable = rect.height - vh;
        scrubbable = scrollable > 0;
        if (scrubbable) p = Math.min(1, Math.max(0, -rect.top / scrollable));
      },
      mutate: () => {
        // Feather whichever edge of the film is mid-viewport, so it dissolves
        // out of the paper on the way in and back into it on the way out.
        stage.style.setProperty("--film-fade-top", `${(fadeTop * 50).toFixed(2)}vh`);
        stage.style.setProperty("--film-fade-bottom", `${(fadeBottom * 50).toFixed(2)}vh`);
        if (!scrubbable) return;

        const next = playheadAt(p);
        if (next !== target) {
          if (Math.abs(next - head) > SNAP_LEGS) head = next;
          target = next;
          syncWindow(target);
          kick();
        }
        // The logo lands over the blank screen in the first half of the hold.
        stage.style.setProperty(
          "--film-end",
          smoothstep((p - (1 - END_HOLD)) / (END_HOLD * 0.5)).toFixed(3),
        );

        let ci = -1;
        for (let i = 0; i < CAPTION_STARTS.length; i += 1) {
          if (p >= CAPTION_STARTS[i]) ci = i;
          else break;
        }
        if (ci !== captionIdxRef.current) {
          captionIdxRef.current = ci;
          setCaption(ci);
        }
        const faded = p > FINALE_OUT;
        if (faded !== finaleFadeRef.current) {
          finaleFadeRef.current = faded;
          setFinaleFaded(faded);
        }
      },
    });

    return () => {
      disposed = true;
      unsubscribe();
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
      if (mobile) window.removeEventListener("touchstart", onFirstGesture);
      for (const ac of controllers) ac.abort();
      for (const v of videos) {
        if (!v) continue;
        v.removeAttribute("src");
        v.load();
        v.remove();
      }
      for (const url of urls) URL.revokeObjectURL(url);
      for (const layer of layers) layer?.removeAttribute("data-ready");
    };
  }, []);

  return (
    <>
      <div className="mx-auto max-w-3xl px-5 pb-12 pt-20 text-center md:pt-28">
        <span className="label-eyebrow">{t.craft.label}</span>
        <h2 className="mt-3 font-display text-3xl font-semibold leading-tight text-navy md:text-5xl">
          {t.craft.headline}
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-navy/70 md:text-base">{t.craft.body}</p>
      </div>

      {staticMode ? (
        <div className="mx-auto max-w-2xl px-5 pb-24 pt-2 text-center">
          <p className="font-display text-2xl font-semibold italic leading-snug text-navy/85 md:text-3xl">
            {t.craft.captions[t.craft.captions.length - 1]}
          </p>
        </div>
      ) : (
        // Height lives in CSS, not an inline style, so a phone can be given a
        // shorter scrub. See .film-scroll.
        <section ref={outerRef} className="film-scroll relative">
          <div className="sticky top-0 h-screen w-full overflow-hidden">
            {/* The mask lives on this inner layer, not on the sticky element —
                same box, so caption offsets are unchanged, but nothing is
                stacked onto the thing doing the pinning. */}
            <div ref={stageRef} className="film-stage absolute inset-0">
              {Array.from({ length: FILM_LEGS }, (_, i) => (
                <div
                  key={i}
                  ref={(el) => {
                    legRefs.current[i] = el;
                  }}
                  className="film-leg"
                  // Leg 0 is visible from the first paint, before any script,
                  // so the film never arrives as an empty box.
                  style={{
                    zIndex: i + 1,
                    opacity: i === 0 ? 1 : 0,
                    visibility: i === 0 ? "visible" : "hidden",
                  }}
                  aria-hidden="true"
                >
                  {/* Each leg's first frame, as its poster. <picture> picks the
                      portrait one by media query, so server and client agree.
                      Lazy, so the homepage does not pay for seven full-screen
                      stills before anyone has scrolled near the film. */}
                  <picture>
                    {PHONE_CHAIN && <source media={MOBILE_MQ} srcSet={posterSrc(i, true)} />}
                    <img
                      src={posterSrc(i, false)}
                      alt=""
                      className="film-media"
                      decoding="async"
                      loading="lazy"
                    />
                  </picture>
                </div>
              ))}
              <div className="film-end" aria-hidden="true">
                <img src="/brand/polaris-horizontal-navy.svg" alt="" decoding="async" />
              </div>
              <div aria-live="polite">
                {t.craft.captions.map((c, i) => (
                  <p
                    key={i}
                    className="film-caption"
                    data-on={
                      caption === i && !(i === t.craft.captions.length - 1 && finaleFaded)
                        ? "true"
                        : "false"
                    }
                    style={CAPTION_POS[i]}
                  >
                    {c}
                  </p>
                ))}
              </div>
            </div>
            <noscript>
              <p className="absolute inset-x-0 top-1/2 -translate-y-1/2 px-6 text-center font-display text-2xl italic text-navy/85">
                {t.craft.captions[t.craft.captions.length - 1]}
              </p>
            </noscript>
          </div>
        </section>
      )}
    </>
  );
}
