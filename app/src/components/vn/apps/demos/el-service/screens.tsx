import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import BoltIcon from "@material-symbols/svg-400/outlined/bolt.svg?react";
import OutletIcon from "@material-symbols/svg-400/outlined/outlet.svg?react";
import BulbIcon from "@material-symbols/svg-400/outlined/lightbulb.svg?react";
import EvIcon from "@material-symbols/svg-400/outlined/ev_station.svg?react";
import MoreIcon from "@material-symbols/svg-400/outlined/more_horiz.svg?react";
import CameraIcon from "@material-symbols/svg-400/outlined/add_a_photo.svg?react";
import CloseIcon from "@material-symbols/svg-400/outlined/close.svg?react";
import FlashIcon from "@material-symbols/svg-400/outlined/flash_off.svg?react";
import FlipIcon from "@material-symbols/svg-400/outlined/cameraswitch.svg?react";
import ArrowIcon from "@material-symbols/svg-400/outlined/arrow_forward.svg?react";
import ChevronIcon from "@material-symbols/svg-400/outlined/chevron_right.svg?react";
import CheckIcon from "@material-symbols/svg-400/outlined/check.svg?react";
import CallIcon from "@material-symbols/svg-400/outlined/call-fill.svg?react";
import ChatIcon from "@material-symbols/svg-400/outlined/chat_bubble-fill.svg?react";
import PinIcon from "@material-symbols/svg-400/outlined/location_on-fill.svg?react";
import PdfIcon from "@material-symbols/svg-400/outlined/description.svg?react";
import DownloadIcon from "@material-symbols/svg-400/outlined/download.svg?react";
import SendIcon from "@material-symbols/svg-400/outlined/arrow_forward.svg?react";
import HomeWorkIcon from "@material-symbols/svg-400/outlined/home.svg?react";
import { Pressable, Scroll, Sheet, useDemo, useNav } from "../../kit";
import { Bar, Compare, HoldButton, IMG, Mark, RouteMap, Stars, Switch, useRun } from "./parts";
import {
  DRIVE_MS,
  QUOTE_LINES,
  QUOTE_NET,
  QUOTE_TOTAL,
  QUOTE_VAT,
  WORK_MS,
  kr,
  reached,
  useStore,
  type Case,
  type Draft,
  type Urgency,
} from "./store";

const SPRING = { type: "spring", stiffness: 420, damping: 36 } as const;

const CATEGORIES = [
  { id: "sikring", label: "Sikring slår fra", icon: BoltIcon },
  { id: "stik", label: "Stikkontakt", icon: OutletIcon },
  { id: "lys", label: "Lys", icon: BulbIcon },
  { id: "lader", label: "Ladeboks", icon: EvIcon },
  { id: "andet", label: "Andet", icon: MoreIcon },
] as const;

const PAST = [
  {
    id: "4307",
    title: "Ny stikkontakt",
    where: "Køkken",
    date: "12. oktober",
    price: 1150,
    done: ["Dobbelt stikkontakt med jord monteret", "Tilsluttet eksisterende gruppe 4"],
  },
  {
    id: "3962",
    title: "Lampeudtag",
    where: "Stue",
    date: "3. marts",
    price: 890,
    done: ["Lampeudtag flyttet 1,2 m", "Loftdåse udskiftet"],
  },
];
type Past = (typeof PAST)[number];

/* ══════════════════════════════════ home ═══════════════════════════════════ */

function stageCopy(c: Case, eta = 14): { title: string; sub: string } {
  const when = c.urgency === "akut" ? "inden for 60 min" : `${c.day.toLowerCase()} ${c.window}`;
  switch (c.stage) {
    case "received":
      return { title: "Vi har modtaget din sag", sub: "Vi finder en elektriker til dig" };
    case "planned":
      return { title: "Besøget er planlagt", sub: `Jonas kommer ${when}` };
    case "onway":
      return { title: "Jonas er på vej", sub: `Fremme om ca. ${eta} min` };
    case "arrived":
      return { title: "Jonas er ankommet", sub: "Fejlsøgning i gang" };
    case "quote":
      return { title: "Dit tilbud er klar", sub: "Godkend, så går Jonas i gang" };
    case "approved":
      return { title: "Arbejdet er i gang", sub: `Færdig ca. kl. ${c.times.done}` };
    case "done":
      return { title: "Arbejdet er udført", sub: `Afsluttet kl. ${c.times.done}` };
  }
}

const STEP_FILL: Record<Case["stage"], number> = {
  received: 0,
  planned: 1 / 3,
  onway: 2 / 3,
  arrived: 0.72,
  quote: 0.78,
  approved: 0.86,
  done: 1,
};

function Stepper({ job, compact = false }: { job: Case; compact?: boolean }) {
  const nodes = [
    { label: "Modtaget", time: job.times.received, on: true },
    { label: "Planlagt", time: job.times.planned, on: reached(job.stage, "planned") },
    reached(job.stage, "arrived")
      ? { label: "Ankommet", time: job.times.arrived, on: true }
      : { label: "På vej", time: job.times.onway, on: reached(job.stage, "onway") },
    { label: "Udført", time: job.times.done, on: job.stage === "done" },
  ];
  const now = job.stage === "done" ? 3 : nodes.filter((n) => n.on).length - 1;
  return (
    <ol className="es-steps" data-compact={compact ? "true" : "false"}>
      <span className="es-steps__rail" aria-hidden="true">
        <i style={{ transform: `scaleX(${STEP_FILL[job.stage]})` }} />
      </span>
      {nodes.map((n, i) => (
        <li key={i} data-on={n.on ? "true" : "false"} data-now={i === now ? "true" : "false"}>
          <span className="es-steps__dot">{n.on && i !== now ? <CheckIcon /> : null}</span>
          {!compact && (
            <>
              <b>{n.label}</b>
              <small>{n.on ? n.time : "–"}</small>
            </>
          )}
        </li>
      ))}
    </ol>
  );
}

export function HomeScreen() {
  const nav = useNav();
  const { job, setCalling } = useStore();
  const copy = job ? stageCopy(job) : null;

  return (
    <>
      <div className="es-top">
        <Mark />
        <span className="es-word">
          Aalborg <b>El-service</b>
        </span>
        <Pressable
          className="es-round"
          aria-label="Ring til døgnvagten"
          onPress={() => setCalling(true)}
        >
          <CallIcon />
        </Pressable>
      </div>
      <Scroll className="es-page">
        <h1 className="es-h1">Godmorgen, Mette</h1>

        {job && copy && (
          <Pressable
            tour="home-case"
            className="es-active"
            feedback="scale"
            onPress={() => nav.push("case")}
          >
            <span className="es-active__head">
              <span className="es-live" data-done={job.stage === "done" ? "true" : "false"} />
              Sag {job.no}
              <ChevronIcon />
            </span>
            <b>{copy.title}</b>
            <small>{copy.sub}</small>
            <Stepper job={job} compact />
          </Pressable>
        )}

        <Pressable
          tour="new-report"
          className="es-hero"
          data-compact={job ? "true" : "false"}
          onPress={() => nav.push("report")}
        >
          <span className="es-hero__text">
            <b>{job ? "Meld en ny fejl" : "Meld en fejl"}</b>
            {!job && <small>Vi svarer inden for 15 minutter</small>}
          </span>
          <span className="es-hero__go">
            <ArrowIcon />
          </span>
          {!job && (
            <svg className="es-hero__art" viewBox="0 0 200 120" aria-hidden="true">
              <path d="M0 96h46l10-22 16 44 18-70 14 48h96" />
            </svg>
          )}
        </Pressable>

        <h2 className="es-h2">Din bolig</h2>
        <div className="es-card es-home">
          <span className="es-home__icon">
            <HomeWorkIcon />
          </span>
          <span className="es-home__text">
            <b>Vesterbro 44, 2. th</b>
            <small>9000 Aalborg</small>
          </span>
          <dl>
            <div>
              <dt>Eltavle</dt>
              <dd>8 grupper</dd>
            </div>
            <div>
              <dt>HPFI</dt>
              <dd>Testet {job?.stage === "done" ? "i dag" : "marts 2023"}</dd>
            </div>
          </dl>
        </div>

        <h2 className="es-h2">Tidligere sager</h2>
        <div className="es-list">
          {PAST.map((p) => (
            <Pressable
              key={p.id}
              className="es-list__row"
              feedback="dim"
              onPress={() => nav.push("past", p)}
            >
              <span>
                <b>{p.title}</b>
                <small>
                  {p.where} · {p.date}
                </small>
              </span>
              <em>{kr(p.price)} kr</em>
              <ChevronIcon />
            </Pressable>
          ))}
        </div>
      </Scroll>
    </>
  );
}

/* ═════════════════════════════════ report ══════════════════════════════════ */

function CameraSheet({
  open,
  onClose,
  onShot,
}: {
  open: boolean;
  onClose: () => void;
  onShot: () => void;
}) {
  const { after, play } = useDemo();
  const [shot, setShot] = useState(false);

  useEffect(() => {
    if (open) setShot(false);
  }, [open]);

  const shoot = () => {
    if (shot) return;
    setShot(true);
    play("shutter");
    after(720, () => {
      onShot();
      onClose();
    });
  };

  return (
    <Sheet open={open} onClose={onClose} detent="large" className="es-cam">
      <div className="es-cam__bar">
        <Pressable className="es-cam__btn" aria-label="Luk" onPress={onClose}>
          <CloseIcon />
        </Pressable>
        <span>Tag et billede af eltavlen</span>
        <span className="es-cam__btn" aria-hidden="true">
          <FlashIcon />
        </span>
      </div>
      <div className="es-cam__view" data-shot={shot ? "true" : "false"}>
        <img src={IMG.before} alt="" draggable={false} />
        <span className="es-cam__frame" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className="es-cam__flash" aria-hidden="true" />
      </div>
      <div className="es-cam__foot">
        <span className="es-cam__zoom">1×</span>
        <Pressable
          tour="shutter"
          className="es-cam__shutter"
          sound={false}
          aria-label="Tag billede"
          onPress={shoot}
        >
          <i />
        </Pressable>
        <span className="es-cam__btn" aria-hidden="true">
          <FlipIcon />
        </span>
      </div>
    </Sheet>
  );
}

export function ReportScreen() {
  const nav = useNav();
  const [category, setCategory] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState(0);
  const [camera, setCamera] = useState(false);

  return (
    <>
      <Bar title="Meld en fejl" back="Hjem" onBack={nav.pop} />
      <Scroll className="es-page es-page--flow">
        <h2 className="es-q">Hvad er der galt?</h2>
        <div className="es-cats">
          {CATEGORIES.map(({ id, label, icon: Icon }) => (
            <Pressable
              key={id}
              tour={`cat-${id}`}
              className="es-cat"
              sound="tick"
              data-on={category === id ? "true" : "false"}
              onPress={() => setCategory(id)}
            >
              <span className="es-cat__icon">
                <Icon />
              </span>
              {label}
            </Pressable>
          ))}
        </div>

        <h2 className="es-q">Beskriv det kort</h2>
        <textarea
          data-tour="desc"
          className="es-field"
          rows={3}
          placeholder="Fx hvor i boligen, og hvornår det sker"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <h2 className="es-q">Billeder</h2>
        <div className="es-photos">
          <AnimatePresence initial={false}>
            {Array.from({ length: photos }, (_, i) => (
              <motion.span
                key={i}
                data-tour={`photo-${i}`}
                className="es-photo"
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.4, opacity: 0 }}
                transition={SPRING}
              >
                <img
                  src={IMG.before}
                  alt=""
                  style={{ objectPosition: i ? "50% 10%" : "50% 68%" }}
                />
                <Pressable
                  className="es-photo__x"
                  aria-label="Fjern billede"
                  onPress={() => setPhotos((n) => n - 1)}
                >
                  <CloseIcon />
                </Pressable>
              </motion.span>
            ))}
          </AnimatePresence>
          {photos < 3 && (
            <Pressable tour="add-photo" className="es-photo-add" onPress={() => setCamera(true)}>
              <CameraIcon />
              {photos === 0 && <span>Tilføj billede</span>}
            </Pressable>
          )}
        </div>
      </Scroll>
      <div className="es-dock">
        <Pressable
          tour="report-next"
          className="es-btn"
          disabled={!category}
          onPress={() =>
            nav.push("slot", {
              category: CATEGORIES.find((c) => c.id === category)?.label ?? "",
              description: description.trim(),
              photos,
            })
          }
        >
          Fortsæt
        </Pressable>
      </div>
      <CameraSheet
        open={camera}
        onClose={() => setCamera(false)}
        onShot={() => setPhotos((n) => Math.min(3, n + 1))}
      />
    </>
  );
}

/* ══════════════════════════════════ slot ═══════════════════════════════════ */

const URGENCY: { id: Urgency; label: string; note: string }[] = [
  { id: "akut", label: "Akut", note: "Elektriker hos dig inden for 60 minutter" },
  { id: "idag", label: "I dag", note: "Ledige tider i dag" },
  { id: "uge", label: "Denne uge", note: "Vælg den dag, der passer dig" },
];
const DAYS = ["Onsdag", "Torsdag", "Fredag"];
const WINDOWS: Record<Urgency, { id: string; label: string; who: string; hour: number }[]> = {
  akut: [{ id: "asap", label: "Hurtigst muligt", who: "Nærmeste elektriker", hour: 9 }],
  idag: [
    { id: "10", label: "10:00–12:00", who: "Jonas Holm", hour: 10 },
    { id: "12", label: "12:00–14:00", who: "Jonas Holm", hour: 12 },
    { id: "15", label: "15:00–17:00", who: "Sara Lund", hour: 15 },
  ],
  uge: [
    { id: "8", label: "08:00–10:00", who: "Sara Lund", hour: 8 },
    { id: "12", label: "12:00–14:00", who: "Jonas Holm", hour: 12 },
    { id: "14", label: "14:00–16:00", who: "Jonas Holm", hour: 14 },
  ],
};

export function SlotScreen({
  params,
}: {
  params: Pick<Draft, "category" | "description" | "photos">;
}) {
  const nav = useNav();
  const { after } = useDemo();
  const { create } = useStore();
  const [urgency, setUrgency] = useState<Urgency>("uge");
  const [day, setDay] = useState(DAYS[0]);
  const [pick, setPick] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  const reload = () => {
    setPick(null);
    setLoading(true);
    after(420, () => setLoading(false));
  };

  const windows = WINDOWS[urgency];
  const chosen = windows.find((w) => w.id === pick);

  const book = () => {
    if (!chosen || busy) return;
    setBusy(true);
    after(950, () => {
      create({
        ...params,
        urgency,
        day: urgency === "uge" ? day : "I dag",
        window: chosen.label,
        hour: chosen.hour,
      });
      nav.popToRoot();
      nav.push("case");
    });
  };

  return (
    <>
      <Bar title="Vælg tid" back="Tilbage" onBack={nav.pop} />
      <Scroll className="es-page es-page--flow">
        <h2 className="es-q">Hvor meget haster det?</h2>
        <div className="es-seg">
          {URGENCY.map((u) => (
            <Pressable
              key={u.id}
              tour={`urg-${u.id}`}
              className="es-seg__item"
              feedback="none"
              sound="tick"
              data-on={u.id === urgency ? "true" : "false"}
              data-urgent={u.id === "akut" ? "true" : "false"}
              onPress={() => {
                if (u.id === urgency) return;
                setUrgency(u.id);
                reload();
              }}
            >
              {u.id === urgency && (
                <motion.span
                  layoutId="es-seg-thumb"
                  className="es-seg__thumb"
                  transition={SPRING}
                />
              )}
              <span>{u.label}</span>
            </Pressable>
          ))}
        </div>
        <p className="es-hint" data-urgent={urgency === "akut" ? "true" : "false"}>
          {URGENCY.find((u) => u.id === urgency)?.note}
        </p>

        {urgency === "uge" && (
          <div className="es-days">
            {DAYS.map((d, i) => (
              <Pressable
                key={d}
                className="es-day"
                sound="tick"
                data-on={d === day ? "true" : "false"}
                onPress={() => {
                  if (d === day) return;
                  setDay(d);
                  reload();
                }}
              >
                <small>{d.slice(0, 3)}</small>
                <b>{16 + i}</b>
              </Pressable>
            ))}
          </div>
        )}

        <div className="es-wins">
          {loading
            ? windows.map((w) => <span key={w.id} className="es-win es-win--skel" />)
            : windows.map((w, i) => (
                <Pressable
                  key={`${urgency}-${day}-${w.id}`}
                  tour={`win-${w.id}`}
                  className="es-win"
                  sound="tick"
                  data-on={pick === w.id ? "true" : "false"}
                  style={{ animationDelay: `${i * 50}ms` }}
                  onPress={() => setPick(w.id)}
                >
                  <span>
                    <b>{w.label}</b>
                    <small>{w.who}</small>
                  </span>
                  <i className="es-radio">
                    <CheckIcon />
                  </i>
                </Pressable>
              ))}
        </div>

        <div className="es-where">
          <PinIcon />
          <span>
            <b>Vesterbro 44, 2. th</b>
            <small>9000 Aalborg</small>
          </span>
        </div>
      </Scroll>
      <div className="es-dock">
        <Pressable tour="book" className="es-btn" disabled={!chosen || busy} onPress={book}>
          {busy ? <i className="es-spin" /> : "Bestil elektriker"}
        </Pressable>
      </div>
    </>
  );
}

/* ═════════════════════════════════ receipt ═════════════════════════════════ */

export function Receipt() {
  const { job, receipt, follow } = useStore();
  return (
    <AnimatePresence>
      {receipt && job && (
        <motion.div
          className="es-receipt"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.28 }}
        >
          <div className="es-receipt__body">
            <svg className="es-tick" viewBox="0 0 72 72" aria-hidden="true">
              <circle cx="36" cy="36" r="33" />
              <path d="M22 37.5 32 47.5 51 27" />
            </svg>
            <h2>Tak, Mette</h2>
            <p>Vi har modtaget din sag</p>
            <dl className="es-receipt__list">
              <div>
                <dt>Sag</dt>
                <dd>{job.no}</dd>
              </div>
              <div>
                <dt>Fejl</dt>
                <dd>{job.category}</dd>
              </div>
              <div>
                <dt>Tid</dt>
                <dd>{job.urgency === "akut" ? "Inden for 60 min" : `${job.day} ${job.window}`}</dd>
              </div>
              <div>
                <dt>Adresse</dt>
                <dd>Vesterbro 44, 2. th</dd>
              </div>
            </dl>
          </div>
          <Pressable tour="follow" className="es-btn" onPress={follow}>
            Følg sagen
          </Pressable>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ══════════════════════════════════ case ═══════════════════════════════════ */

function Electrician({ job }: { job: Case }) {
  const { setCalling, setTab } = useStore();
  const [eta, setEta] = useState(14);
  const paintRef = useRef<(p: number) => void>(() => {});
  const bind = useCallback((fn: (p: number) => void) => {
    paintRef.current = fn;
  }, []);

  useRun(job.stage === "onway", reached(job.stage, "arrived"), job.droveAt, DRIVE_MS, (p) => {
    paintRef.current(p);
    setEta(Math.max(1, Math.ceil(14 * (1 - p))));
  });

  const driving = job.stage === "onway" || job.stage === "arrived";
  const arrived = reached(job.stage, "arrived");

  return (
    <motion.section
      layout="position"
      transition={SPRING}
      className="es-card es-tech"
      data-tour="tech"
    >
      <div className="es-tech__row">
        <img className="es-avatar" src={IMG.jonas} alt="" />
        <span className="es-tech__who">
          <b>Jonas Holm</b>
          <small>Aut. elektriker · Vogn 3</small>
        </span>
        <Pressable
          className="es-round es-round--tint"
          aria-label="Skriv til Jonas"
          onPress={() => setTab("beskeder")}
        >
          <ChatIcon />
        </Pressable>
        <Pressable
          className="es-round es-round--tint"
          aria-label="Ring til Jonas"
          onPress={() => setCalling(true)}
        >
          <CallIcon />
        </Pressable>
      </div>
      <AnimatePresence initial={false}>
        {driving && (
          <motion.div
            key="drive"
            className="es-drive"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={SPRING}
          >
            <div className="es-drive__in">
              <RouteMap bind={bind} />
              <div className="es-eta">
                <span>
                  <small>{arrived ? "Ankommet" : "Fremme om"}</small>
                  {arrived ? (
                    <b>kl. {job.times.arrived}</b>
                  ) : (
                    <b>
                      <span className="es-eta__n" key={eta}>
                        {eta}
                      </span>{" "}
                      min
                    </b>
                  )}
                </span>
                <img src={IMG.van} alt="" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}

function WorkBar({ job }: { job: Case }) {
  const bar = useRef<HTMLElement | null>(null);
  useRun(job.stage === "approved", job.stage === "done", job.workAt, 1100 + WORK_MS, (p) => {
    bar.current?.style.setProperty("transform", `scaleX(${0.04 + p * 0.96})`);
  });
  return (
    <span className="es-work__bar">
      <i ref={bar} />
    </span>
  );
}

export function CaseScreen() {
  const nav = useNav();
  const { job } = useStore();
  if (!job) return null;
  const copy = stageCopy(job);
  const stage = job.stage;

  return (
    <>
      <Bar title={`Sag ${job.no}`} back="Tilbage" onBack={nav.pop} />
      <Scroll className="es-page es-case">
        <div className="es-status">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={stage === "onway" ? "onway" : stage}
              initial={{ y: 14, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -14, opacity: 0 }}
              transition={{ duration: 0.32, ease: [0.2, 0.7, 0.2, 1] }}
            >
              <span className="es-eyebrow" data-tone={stage === "done" ? "done" : "live"}>
                <span className="es-live" data-done={stage === "done" ? "true" : "false"} />
                {job.category}
              </span>
              <h1 className="es-h1">{copy.title}</h1>
              <p>{stage === "onway" ? "Du kan følge vognen herunder" : copy.sub}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        <Stepper job={job} />

        <AnimatePresence mode="popLayout" initial={false}>
          {stage === "quote" && (
            <motion.section
              key="quote"
              layout="position"
              className="es-card es-offer"
              initial={{ y: 28, opacity: 0, scale: 0.97 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={SPRING}
            >
              <span className="es-offer__head">
                <b>Tilbud {job.no}-A</b>
                <i>Fast pris</i>
              </span>
              <p>Udskiftning af automatsikring, gruppe 4</p>
              <span className="es-offer__sum">
                <b>{kr(QUOTE_TOTAL)} kr</b>
                <small>inkl. moms</small>
              </span>
              <Pressable tour="quote-open" className="es-btn" onPress={() => nav.push("quote")}>
                Se tilbud
              </Pressable>
            </motion.section>
          )}

          {stage === "approved" && (
            <motion.section
              key="work"
              layout="position"
              data-tour="work"
              className="es-card es-work"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={SPRING}
            >
              <span className="es-work__head">
                <span className="es-okdot">
                  <CheckIcon />
                </span>
                <span>
                  <b>Tilbud godkendt</b>
                  <small>
                    {kr(QUOTE_TOTAL)} kr · kl. {job.times.approved}
                  </small>
                </span>
              </span>
              <WorkBar job={job} />
              <small className="es-work__note">Jonas udskifter sikringen nu</small>
            </motion.section>
          )}

          {stage === "done" && (
            <motion.section
              key="done"
              layout="position"
              className="es-card es-done"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={SPRING}
            >
              <span className="es-done__thumbs">
                <img src={IMG.before} alt="" />
                <img src={IMG.after} alt="" />
              </span>
              <span className="es-done__text">
                <b>Servicerapport</b>
                <small>Før og efter, målinger og faktura</small>
              </span>
              <Pressable tour="report-open" className="es-btn" onPress={() => nav.push("service")}>
                Se servicerapport
              </Pressable>
              <span className="es-done__paid">
                <span className="es-okdot">
                  <CheckIcon />
                </span>
                Tilbud godkendt
                <em>{kr(QUOTE_TOTAL)} kr</em>
              </span>
            </motion.section>
          )}
        </AnimatePresence>

        {reached(stage, "planned") && <Electrician job={job} />}

        <motion.section layout="position" transition={SPRING}>
          <h2 className="es-h2">Din fejlmelding</h2>
          <div className="es-card es-brief">
            {job.photos > 0 && <img src={IMG.before} alt="" />}
            <span>
              <b>{job.category}</b>
              <small>{job.description || "Ingen beskrivelse"}</small>
            </span>
          </div>
          <div className="es-where es-where--plain">
            <PinIcon />
            <span>
              <b>Vesterbro 44, 2. th</b>
              <small>{job.urgency === "akut" ? "Akut udkald" : `${job.day} ${job.window}`}</small>
            </span>
          </div>
        </motion.section>
      </Scroll>
    </>
  );
}

/* ══════════════════════════════════ quote ══════════════════════════════════ */

export function QuoteScreen() {
  const nav = useNav();
  const { after, play } = useDemo();
  const { job, approve, setTab } = useStore();
  if (!job) return null;
  const approved = reached(job.stage, "approved");

  const onDone = () => {
    approve();
    after(260, () => play("success"));
    after(1100, () => nav.pop());
  };

  return (
    <>
      <Bar title="Tilbud" back={`Sag ${job.no}`} onBack={nav.pop} />
      <Scroll className="es-page es-page--flow">
        <div className="es-doc" data-approved={approved ? "true" : "false"}>
          <header>
            <span>
              <small>Tilbud {job.no}-A</small>
              <b>Udskiftning af automatsikring</b>
            </span>
            <img className="es-avatar es-avatar--s" src={IMG.jonas} alt="" />
          </header>
          <p className="es-doc__meta">Jonas Holm · kl. {job.times.quote} · Vesterbro 44, 2. th</p>
          <ul>
            {QUOTE_LINES.map((l, i) => (
              <li key={l.label} style={{ animationDelay: `${120 + i * 70}ms` }}>
                <span>
                  <b>{l.label}</b>
                  <small>{l.note}</small>
                </span>
                <em>{kr(l.price)},00</em>
              </li>
            ))}
          </ul>
          <dl>
            <div>
              <dt>Subtotal</dt>
              <dd>{kr(QUOTE_NET)},00</dd>
            </div>
            <div>
              <dt>Moms 25 %</dt>
              <dd>{kr(QUOTE_VAT)},00</dd>
            </div>
            <div className="es-doc__total" data-tour="quote-total">
              <dt>I alt</dt>
              <dd>
                {kr(QUOTE_TOTAL)} <small>kr</small>
              </dd>
            </div>
          </dl>
          <span className="es-stamp" aria-hidden={!approved}>
            <b>Godkendt</b>
            <small>{job.times.approved} · Mette Kjær</small>
          </span>
        </div>
        <p className="es-fine">Fast pris. Betales på faktura, når arbejdet er udført.</p>
      </Scroll>
      <div className="es-dock es-dock--stack">
        <HoldButton tour="approve" done={approved} onDone={onDone} />
        <Pressable className="es-link" feedback="dim" onPress={() => setTab("beskeder")}>
          Skriv til Jonas
        </Pressable>
      </div>
    </>
  );
}

/* ═════════════════════════════ service report ══════════════════════════════ */

function PdfRow({
  state,
  onPress,
  name,
}: {
  state: Case["pdf"];
  onPress: () => void;
  name: string;
}) {
  return (
    <Pressable tour="pdf" className="es-pdf" feedback="dim" data-state={state} onPress={onPress}>
      <span className="es-pdf__icon">
        <PdfIcon />
      </span>
      <span className="es-pdf__text">
        <b>{name}</b>
        <small>{state === "done" ? "Gemt i Filer" : "PDF · 214 KB"}</small>
      </span>
      <span className="es-pdf__act">
        {state === "idle" && <DownloadIcon />}
        {state === "loading" && <i className="es-spin es-spin--blue" />}
        {state === "done" && <CheckIcon />}
      </span>
    </Pressable>
  );
}

export function ServiceScreen() {
  const nav = useNav();
  const { job, rate, downloadPdf } = useStore();
  if (!job) return null;

  return (
    <>
      <Bar title="Servicerapport" back={`Sag ${job.no}`} onBack={nav.pop} />
      <Scroll className="es-page es-page--flow">
        <div className="es-rephead">
          <span className="es-okdot es-okdot--l">
            <CheckIcon />
          </span>
          <span>
            <b>Arbejdet er udført</b>
            <small>
              {job.day} kl. {job.times.done} · Jonas Holm
            </small>
          </span>
        </div>

        <Compare tour="compare" />

        <h2 className="es-h2">Udført arbejde</h2>
        <ul className="es-checks">
          <li>
            <CheckIcon />
            Automatsikring i gruppe 4 udskiftet
          </li>
          <li>
            <CheckIcon />
            HPFI-relæ testet og godkendt
          </li>
          <li>
            <CheckIcon />
            Opvaskemaskine prøvekørt i 10 min
          </li>
        </ul>

        <div className="es-meas">
          <div>
            <small>HPFI udløsetid</small>
            <b>
              18 <i>ms</i>
            </b>
          </div>
          <div>
            <small>Udløsestrøm</small>
            <b>
              22 <i>mA</i>
            </b>
          </div>
          <div>
            <small>Isolation</small>
            <b>
              &gt;500 <i>MΩ</i>
            </b>
          </div>
        </div>

        <PdfRow state={job.pdf} onPress={downloadPdf} name={`Servicerapport ${job.no}`} />

        <div className="es-rate" data-tour="rating">
          <b>{job.rating ? "Tak for din vurdering" : "Hvordan gik besøget?"}</b>
          <Stars value={job.rating} onRate={rate} />
          <small data-show={job.rating ? "true" : "false"}>Jonas får besked med det samme</small>
        </div>
      </Scroll>
    </>
  );
}

/* ═══════════════════════════════ a past case ═══════════════════════════════ */

export function PastScreen({ params: p }: { params: Past }) {
  const nav = useNav();
  const { after, play } = useDemo();
  const [pdf, setPdf] = useState<Case["pdf"]>("idle");
  return (
    <>
      <Bar title={`Sag ${p.id}`} back="Tilbage" onBack={nav.pop} />
      <Scroll className="es-page es-page--flow">
        <div className="es-rephead">
          <span className="es-okdot es-okdot--l">
            <CheckIcon />
          </span>
          <span>
            <b>{p.title}</b>
            <small>
              {p.where} · {p.date}
            </small>
          </span>
        </div>
        <h2 className="es-h2">Udført arbejde</h2>
        <ul className="es-checks">
          {p.done.map((d) => (
            <li key={d}>
              <CheckIcon />
              {d}
            </li>
          ))}
        </ul>
        <div className="es-paid">
          <span>Betalt på faktura</span>
          <b>{kr(p.price)} kr</b>
        </div>
        <PdfRow
          state={pdf}
          name={`Servicerapport ${p.id}`}
          onPress={() => {
            if (pdf !== "idle") return;
            setPdf("loading");
            after(1300, () => {
              setPdf("done");
              play("pop");
            });
          }}
        />
      </Scroll>
    </>
  );
}

/* ═══════════════════════════════ the other tabs ════════════════════════════ */

export function CasesScreen() {
  const nav = useNav();
  const { job, setTab } = useStore();
  const copy = job ? stageCopy(job) : null;
  const active = job && job.stage !== "done";
  return (
    <>
      <div className="es-top es-top--title">
        <h1 className="es-h1">Sager</h1>
      </div>
      <Scroll className="es-page">
        <h2 className="es-h2">Aktive</h2>
        {job && copy && active ? (
          <Pressable className="es-active" onPress={() => nav.push("case")}>
            <span className="es-active__head">
              <span className="es-live" />
              Sag {job.no}
              <ChevronIcon />
            </span>
            <b>{copy.title}</b>
            <small>{copy.sub}</small>
            <Stepper job={job} compact />
          </Pressable>
        ) : (
          <div className="es-empty">
            <b>Ingen aktive sager</b>
            <Pressable className="es-link" feedback="dim" onPress={() => setTab("hjem")}>
              Meld en fejl
            </Pressable>
          </div>
        )}
        <h2 className="es-h2">Afsluttede</h2>
        <div className="es-list">
          {job && job.stage === "done" && (
            <Pressable className="es-list__row" feedback="dim" onPress={() => nav.push("case")}>
              <span>
                <b>{job.category}</b>
                <small>Køkken · i dag</small>
              </span>
              <em>{kr(QUOTE_TOTAL)} kr</em>
              <ChevronIcon />
            </Pressable>
          )}
          {PAST.map((p) => (
            <Pressable
              key={p.id}
              className="es-list__row"
              feedback="dim"
              onPress={() => nav.push("past", p)}
            >
              <span>
                <b>{p.title}</b>
                <small>
                  {p.where} · {p.date}
                </small>
              </span>
              <em>{kr(p.price)} kr</em>
              <ChevronIcon />
            </Pressable>
          ))}
        </div>
      </Scroll>
    </>
  );
}

export function MessagesScreen() {
  const { messages, typing, send } = useStore();
  const [text, setText] = useState("");
  const end = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const box = end.current?.parentElement;
    if (box) box.scrollTo({ top: box.scrollHeight, behavior: "smooth" });
  }, [messages.length, typing]);

  const submit = () => {
    const t = text.trim();
    if (!t) return;
    setText("");
    send(t);
  };

  return (
    <>
      <div className="es-top es-top--title">
        <h1 className="es-h1">Beskeder</h1>
      </div>
      <Scroll className="es-chat">
        {messages.map((m, i) => {
          const first = i === 0 || messages[i - 1].from !== m.from;
          return (
            <div key={m.id} className="es-msg" data-from={m.from === "me" ? "me" : "them"}>
              {first && m.from !== "me" && (
                <small>
                  {m.from === "jonas" ? "Jonas Holm" : "Kontoret"} · {m.time}
                </small>
              )}
              <p>{m.text}</p>
            </div>
          );
        })}
        {typing && (
          <div className="es-msg es-msg--typing" data-from="them">
            <p>
              <i />
              <i />
              <i />
            </p>
          </div>
        )}
        <span ref={end} />
      </Scroll>
      <form
        className="es-compose"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <input
          data-tour="message"
          value={text}
          placeholder="Skriv en besked"
          enterKeyHint="send"
          onChange={(e) => setText(e.target.value)}
        />
        <Pressable
          className="es-compose__send"
          sound={false}
          disabled={!text.trim()}
          aria-label="Send"
          onPress={submit}
        >
          <SendIcon />
        </Pressable>
      </form>
    </>
  );
}

export function ProfileScreen() {
  const { setCalling } = useStore();
  const [push, setPush] = useState(true);
  const [sms, setSms] = useState(true);
  const [mail, setMail] = useState(false);
  return (
    <>
      <div className="es-top es-top--title">
        <h1 className="es-h1">Profil</h1>
      </div>
      <Scroll className="es-page">
        <div className="es-me">
          <span>MK</span>
          <b>Mette Kjær</b>
          <small>Kunde siden 2021</small>
        </div>
        <div className="es-rows">
          <div>
            <span>Adresse</span>
            <b>Vesterbro 44, 2. th</b>
          </div>
          <div>
            <span>E-mail</span>
            <b>mette@eksempel.dk</b>
          </div>
          <div>
            <span>Betaling</span>
            <b>Faktura på e-mail</b>
          </div>
        </div>
        <h2 className="es-h2">Besked, når</h2>
        <div className="es-rows">
          <div>
            <span>Elektrikeren er på vej</span>
            <Switch on={push} onChange={setPush} label="Elektrikeren er på vej" />
          </div>
          <div>
            <span>Der kommer et tilbud</span>
            <Switch on={sms} onChange={setSms} label="Der kommer et tilbud" />
          </div>
          <div>
            <span>Det er tid til eltjek</span>
            <Switch on={mail} onChange={setMail} label="Det er tid til eltjek" />
          </div>
        </div>
        <Pressable className="es-vagt" onPress={() => setCalling(true)}>
          <CallIcon />
          <span>
            <b>Døgnvagt</b>
            <small>Åben hele døgnet, alle dage</small>
          </span>
          <ChevronIcon />
        </Pressable>
      </Scroll>
    </>
  );
}

/* ═════════════════════════════════ call sheet ══════════════════════════════ */

export function CallSheet() {
  const { calling, setCalling, job } = useStore();
  const [ringing, setRinging] = useState(false);
  const toJonas = Boolean(job && reached(job.stage, "planned") && job.stage !== "done");

  useEffect(() => {
    if (!calling) setRinging(false);
  }, [calling]);

  return (
    <Sheet open={calling} onClose={() => setCalling(false)}>
      <div className="es-call" data-ringing={ringing ? "true" : "false"}>
        {toJonas ? (
          <img className="es-avatar es-avatar--l" src={IMG.jonas} alt="" />
        ) : (
          <span className="es-call__mark">
            <Mark size={64} />
          </span>
        )}
        <b>{toJonas ? "Jonas Holm" : "Døgnvagten"}</b>
        <small>
          {ringing ? "Ringer op …" : toJonas ? "Din elektriker i dag" : "Åben hele døgnet"}
        </small>
        {ringing ? (
          <Pressable className="es-btn es-btn--end" onPress={() => setCalling(false)}>
            Læg på
          </Pressable>
        ) : (
          <Pressable className="es-btn" onPress={() => setRinging(true)}>
            <CallIcon />
            Ring op
          </Pressable>
        )}
      </div>
    </Sheet>
  );
}
