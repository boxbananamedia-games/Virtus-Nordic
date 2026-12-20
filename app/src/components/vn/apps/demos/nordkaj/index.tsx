import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import SendIcon from "@material-symbols/svg-400/rounded/send.svg?react";
import BoxesIcon from "@material-symbols/svg-400/rounded/inventory_2.svg?react";
import AccountIcon from "@material-symbols/svg-400/rounded/account_circle.svg?react";
import AddIcon from "@material-symbols/svg-400/rounded/add.svg?react";
import RemoveIcon from "@material-symbols/svg-400/rounded/remove.svg?react";
import BackIcon from "@material-symbols/svg-400/rounded/arrow_back_ios_new.svg?react";
import DownIcon from "@material-symbols/svg-400/rounded/keyboard_arrow_down.svg?react";
import CallIcon from "@material-symbols/svg-400/rounded/call.svg?react";
import CallEndIcon from "@material-symbols/svg-400/rounded/call_end.svg?react";
import ChatIcon from "@material-symbols/svg-400/rounded/chat_bubble.svg?react";
import LocateIcon from "@material-symbols/svg-400/rounded/my_location.svg?react";
import CheckIcon from "@material-symbols/svg-400/rounded/check.svg?react";
import ReplayIcon from "@material-symbols/svg-400/rounded/replay.svg?react";
import ChevronIcon from "@material-symbols/svg-400/rounded/chevron_right.svg?react";
import CloseIcon from "@material-symbols/svg-400/rounded/close.svg?react";
import PinIcon from "@material-symbols/svg-400/rounded/location_on.svg?react";
import BellIcon from "@material-symbols/svg-400/rounded/notifications.svg?react";
import DocIcon from "@material-symbols/svg-400/rounded/description.svg?react";
import ShareIcon from "@material-symbols/svg-400/rounded/ios_share.svg?react";
import MailIcon from "@material-symbols/svg-400/rounded/mail.svg?react";
import PackageIcon from "@material-symbols/svg-400/rounded/package_2.svg?react";
import PalletIcon from "@material-symbols/svg-400/rounded/pallet.svg?react";
import MicIcon from "@material-symbols/svg-400/rounded/mic.svg?react";
import SpeakerIcon from "@material-symbols/svg-400/rounded/volume_up.svg?react";
import { HomeIndicator, StatusBar, type Glyph } from "../../ios";
import {
  Pressable,
  Scroll,
  Sheet,
  Stack,
  Tabs,
  useDemo,
  useNav,
  useTourValue,
  type DemoModule,
  type TourStep,
} from "../../kit";
import {
  DRIVER,
  HISTORY,
  INVOICES,
  KIND_ORDER,
  KINDS,
  PICKUP,
  PLACES,
  SLOTS,
  amount,
  basePrice,
  clock,
  kr,
  kr2,
  type Kind,
  type Place,
  type Shipment,
  type Slot,
} from "./data";
import { INTRO, TOTAL, TrackMap, type MapTick } from "./map";
import "./styles.css";

/* ═════════════════════════════════ app state ═══════════════════════════════ */

type Draft = { to: Place | null; kind: Kind; count: number };
type Live = { id: string; t0: number; picked: boolean; arrived: boolean; depart: number; mins: number };
type TabId = "send" | "history" | "account";

type AppState = {
  draft: Draft;
  setDraft: (patch: Partial<Draft>) => void;
  shipments: Shipment[];
  live: Live | null;
  book: (slot: Slot, price: number) => void;
  cancel: (id: string) => void;
  cover: { id: string; view: "track" | "pod" } | null;
  openCover: (id: string, view: "track" | "pod") => void;
  closeCover: () => void;
  setTab: (tab: TabId) => void;
  rebook: (s: Shipment) => void;
  sendTo: (p: Place) => void;
  setNow: (mins: number) => void;
  toast: (text: string) => void;
  /** Screens tell the status bar what they put behind it. */
  flag: (name: "deep" | "pod", on: boolean) => void;
  navCmd: { key: number; go: "root" | "price" };
};

const Ctx = createContext<AppState | null>(null);
const useApp = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("Nordkaj context missing");
  return ctx;
};

const EMPTY: Draft = { to: null, kind: "kuvert", count: 1 };
const KIND_ICON: Record<Kind, Glyph> = { kuvert: MailIcon, kasse: PackageIcon, palle: PalletIcon };

/** A number that counts to its new value instead of jumping. */
function useCount(target: number, ms = 420) {
  const { instant } = useDemo();
  const [value, setValue] = useState(target);
  const shown = useRef(target);
  useEffect(() => {
    if (instant() || shown.current === target) {
      shown.current = target;
      setValue(target);
      return;
    }
    const from = shown.current;
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const u = Math.min(1, (now - t0) / ms);
      const v = Math.round(from + (target - from) * (1 - Math.pow(1 - u, 3)));
      shown.current = v;
      setValue(v);
      if (u < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms, instant]);
  return value;
}

const Wordmark = ({ small = false }: { small?: boolean }) => (
  <span className={`nk-word${small ? " nk-word--small" : ""}`}>
    NORDKAJ<i />
  </span>
);

/* ══════════════════════════════════ artwork ════════════════════════════════ */

function KindArt({ kind }: { kind: Kind }) {
  if (kind === "kuvert") {
    return (
      <svg viewBox="0 0 76 60" className="nk-art">
        <g transform="rotate(-7 38 32)">
          <rect x="13" y="17" width="50" height="33" rx="4" className="nk-art__top" />
          <path d="M14.5 19.5 38 37l23.5-17.5" className="nk-art__line" />
          <path d="M14.5 48 30 33.5M61.5 48 46 33.5" className="nk-art__line nk-art__line--soft" />
        </g>
      </svg>
    );
  }
  if (kind === "kasse") {
    return (
      <svg viewBox="0 0 76 60" className="nk-art">
        <path d="M38 7 62 18.5 38 30 14 18.5Z" className="nk-art__top" />
        <path d="M14 18.5 38 30v24L14 42.5Z" className="nk-art__left" />
        <path d="M62 18.5 38 30v24l24-11.5Z" className="nk-art__right" />
        <path d="M26 12.8 50 24.3v7.4" className="nk-art__tape" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 76 60" className="nk-art">
      <path d="M38 5 58 14.5 38 24 18 14.5Z" className="nk-art__top" />
      <path d="M18 14.5 38 24v15L18 29.5Z" className="nk-art__left" />
      <path d="M58 14.5 38 24v15l20-9.5Z" className="nk-art__right" />
      <path d="M28 9.8 48 19.3M38 24v15" className="nk-art__line nk-art__line--soft" />
      <path d="M10 31.5 38 45l28-13.5v4L38 49 10 35.5Z" className="nk-art__wood" />
      <path d="M10 35.5v5l5 2.4v-5ZM35.5 47.8v5l5 0v-5ZM66 35.5v5l-5 2.4v-5Z" className="nk-art__wood" />
    </svg>
  );
}

const Check = () => (
  <span className="nk-check">
    <svg viewBox="0 0 24 24">
      <path d="M6 12.6l4 4 8-9.2" pathLength={1} />
    </svg>
  </span>
);

/** The recipient's signature, as it was written on the driver's screen. */
const SIGNATURE =
  "M10 44C16 20 22 12 26 30c2 10 4-8 10-14 4-4 4 18 6 24 4-10 10-14 14-8-4 2-4 8 2 6s6-10 10-24c-2 16 0 26 4 24s4-22 8-24c-2 16 0 26 6 22 4-4 6-8 10-6-4 2-2 10 4 6M118 14c-2 12-2 20-2 28M130 18c-8 8-12 10-14 12 6 2 12 8 18 12 4-8 8-14 12-12-4 4-2 0 4-2 2 6 6 10 10 4 2-6-4-6-4 0 2 8 12 4 14-2 2-4-4-4-2 2 4 12 2 20-4 20-4-2 2-10 14-18 4-4 4-14 6-22-2 14-2 22 0 28 2-8 8-12 10-6 0 4 2 6 8 2";

/* ═══════════════════════════════════ home ══════════════════════════════════ */

function HomeScreen() {
  const nav = useNav();
  const { draft, setDraft, navCmd, live, shipments, openCover } = useApp();
  const { play, instant } = useDemo();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [fromSheet, setFromSheet] = useState(false);
  const [from, setFrom] = useState(0);

  // Commands from outside the stack (a rebook, or going home after an order).
  const seen = useRef(navCmd.key);
  useEffect(() => {
    if (seen.current === navCmd.key) return;
    seen.current = navCmd.key;
    nav.popToRoot();
    if (navCmd.go === "price") nav.push("price");
    else setQuery("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navCmd.key]);

  const countRef = useTourValue<HTMLDivElement>((v) => {
    const next = Math.round(v);
    if (next !== draft.count) {
      setDraft({ count: next });
      if (!instant()) play("tick", { volume: 0.5 });
    }
  });

  const q = query.trim().toLowerCase();
  const hits = useMemo(
    () =>
      (q
        ? PLACES.filter((p) => `${p.street} ${p.city} ${p.name}`.toLowerCase().includes(q))
        : PLACES
      ).slice(0, 4),
    [q],
  );
  const active = live && !live.arrived ? shipments.find((s) => s.id === live.id) : undefined;
  const pickups = [
    { name: PICKUP.name, line: `${PICKUP.street}, ${PICKUP.zip} ${PICKUP.city}` },
    { name: "Lageret", line: "Håndværkervej 22, 9000 Aalborg" },
  ];

  const mark = (text: string) => {
    const i = q ? text.toLowerCase().indexOf(q) : -1;
    if (i < 0) return text;
    return (
      <>
        {text.slice(0, i)}
        <mark>{text.slice(i, i + q.length)}</mark>
        {text.slice(i + q.length)}
      </>
    );
  };

  return (
    <div className="nk-home">
      <Scroll className="nk-home__scroll">
        <header className="nk-hero">
          <div className="nk-hero__row">
            <Wordmark />
            <span className="nk-hero__acct">Blomsterværkstedet</span>
          </div>
          <h1>Hvad skal afsted?</h1>
        </header>

        <section className="nk-route">
          <Pressable className="nk-route__row" feedback="dim" onPress={() => setFromSheet(true)}>
            <span className="nk-route__dot" />
            <span className="nk-route__text">
              <small>Fra</small>
              <b>{pickups[from].line}</b>
            </span>
            <DownIcon className="nk-route__chev" />
          </Pressable>
          <span className="nk-route__rule" />
          <label className="nk-route__row">
            <span className="nk-route__dot nk-route__dot--to" />
            <span className="nk-route__text">
              <small>Til</small>
              <input
                data-tour="to"
                value={draft.to ? `${draft.to.street}, ${draft.to.zip} ${draft.to.city}` : query}
                placeholder="Adresse eller virksomhed"
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="search"
                onFocus={() => setOpen(true)}
                onChange={(e) => {
                  if (draft.to) setDraft({ to: null });
                  setQuery(e.target.value);
                  setOpen(true);
                }}
              />
            </span>
            {draft.to || query ? (
              <Pressable
                className="nk-route__clear"
                aria-label="Ryd"
                sound="tick"
                onPress={() => {
                  setDraft({ to: null });
                  setQuery("");
                  setOpen(false);
                }}
              >
                <CloseIcon />
              </Pressable>
            ) : null}
          </label>

          <AnimatePresence>
            {open && !draft.to ? (
              <motion.div
                className="nk-sug"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
              >
                {hits.length ? (
                  hits.map((p) => (
                    <Pressable
                      key={p.id}
                      tour={`sug-${p.id}`}
                      className="nk-sug__row"
                      feedback="dim"
                      onPress={() => {
                        setDraft({ to: p });
                        setOpen(false);
                      }}
                    >
                      <span className="nk-sug__pin">
                        <PinIcon />
                      </span>
                      <span className="nk-sug__text">
                        <b>
                          {mark(p.street)}, {mark(p.city)}
                        </b>
                        <small>{mark(p.name)}</small>
                      </span>
                      <em>{p.km} km</em>
                    </Pressable>
                  ))
                ) : (
                  <p className="nk-sug__none">Ingen adresser matcher</p>
                )}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </section>

        {active ? (
          <Pressable className="nk-live" onPress={() => openCover(active.id, "track")}>
            <span className="nk-live__pulse" />
            <span>
              <b>På vej til {active.place.city}</b>
              <small>{amount(active.kind, active.count)} · følg bilen</small>
            </span>
            <ChevronIcon />
          </Pressable>
        ) : null}

        <h2 className="nk-h">Hvad sender du?</h2>
        <div className="nk-kinds">
          {KIND_ORDER.map((k) => (
            <Pressable
              key={k}
              tour={`kind-${k}`}
              className="nk-kind"
              sound="tick"
              data-on={draft.kind === k ? "true" : "false"}
              onPress={() => setDraft({ kind: k })}
            >
              <KindArt kind={k} />
              <b>{KINDS[k].one}</b>
              <small>{KINDS[k].size}</small>
              <small>maks. {KINDS[k].weight}</small>
            </Pressable>
          ))}
        </div>

        <div className="nk-count" data-tour="count" ref={countRef}>
          <span>
            <b>Antal</b>
            <small>{KINDS[draft.kind].many}</small>
          </span>
          <div className="nk-step">
            <Pressable
              tour="count-minus"
              sound="tick"
              aria-label="Færre"
              disabled={draft.count <= 1}
              onPress={() => setDraft({ count: Math.max(1, draft.count - 1) })}
            >
              <RemoveIcon />
            </Pressable>
            <output>{draft.count}</output>
            <Pressable
              tour="count-plus"
              sound="tick"
              aria-label="Flere"
              disabled={draft.count >= 40}
              onPress={() => setDraft({ count: Math.min(40, draft.count + 1) })}
            >
              <AddIcon />
            </Pressable>
          </div>
        </div>
      </Scroll>

      <div className="nk-dock">
        <Pressable
          tour="see-price"
          className="nk-cta"
          disabled={!draft.to}
          onPress={() => nav.push("price")}
        >
          Se pris
        </Pressable>
      </div>

      <Sheet open={fromSheet} onClose={() => setFromSheet(false)}>
        <div className="nk-sheet">
          <h3>Afhentningssted</h3>
          <div className="nk-group">
            {pickups.map((p, i) => (
              <Pressable
                key={p.name}
                className="nk-opt"
                feedback="dim"
                onPress={() => {
                  setFrom(i);
                  setFromSheet(false);
                }}
              >
                <span>
                  <b>{p.name}</b>
                  <small>{p.line}</small>
                </span>
                {i === from ? <CheckIcon className="nk-opt__on" /> : null}
              </Pressable>
            ))}
          </div>
        </div>
      </Sheet>
    </div>
  );
}

/* ═══════════════════════════════════ price ═════════════════════════════════ */

function Bar({ title, back, onBack }: { title: string; back: string; onBack: () => void }) {
  return (
    <div className="nk-bar">
      <Pressable tour="back" className="nk-bar__back" feedback="dim" onPress={onBack}>
        <BackIcon />
        {back}
      </Pressable>
      <b>{title}</b>
      <span />
    </div>
  );
}

function PriceScreen() {
  const nav = useNav();
  const { draft, book, flag } = useApp();
  const { after, play } = useDemo();
  const [slot, setSlot] = useState(0);
  const [sheet, setSheet] = useState(false);
  const [card, setCard] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    flag("deep", true);
    return () => flag("deep", false);
  }, [flag]);

  // The last place stays on screen while the stack slides this screen away.
  const kept = useRef(draft.to);
  if (draft.to) kept.current = draft.to;
  const to = kept.current;

  const base = to ? basePrice(draft.kind, draft.count, to.km) : 0;
  const total = base + SLOTS[slot].mod;
  const shown = useCount(total);
  if (!to) return null;

  const confirm = () => {
    setBusy(true);
    after(1100, () => {
      play("booked");
      setSheet(false);
      book(SLOTS[slot], total);
    });
  };

  return (
    <div className="nk-price">
      <Bar
        title="Afhentning"
        back="Tilbage"
        onBack={() => {
          flag("deep", false);
          nav.pop();
        }}
      />
      <Scroll>
        <section className="nk-trip">
          <div className="nk-trip__line">
            <i />
            <i />
          </div>
          <div className="nk-trip__text">
            <p>
              <b>{PICKUP.street}</b>
              <small>
                {PICKUP.zip} {PICKUP.city}
              </small>
            </p>
            <p>
              <b>{to.street}</b>
              <small>
                {to.zip} {to.city} · {to.name}
              </small>
            </p>
          </div>
          <div className="nk-trip__meta">
            <b>{to.km} km</b>
            <small>{amount(draft.kind, draft.count)}</small>
          </div>
        </section>

        <h2 className="nk-h">Hvornår skal vi hente?</h2>
        <div className="nk-slots">
          {SLOTS.map((s, i) => (
            <Pressable
              key={s.id}
              tour={`slot-${i}`}
              className="nk-slot"
              sound="tick"
              feedback="scale"
              data-on={slot === i ? "true" : "false"}
              onPress={() => setSlot(i)}
            >
              <span className="nk-slot__radio" />
              <span className="nk-slot__text">
                <b>
                  {s.day} {s.time}
                  {s.tag ? <i data-tag={s.tag}>{s.tag}</i> : null}
                </b>
                <small>{s.deliver}</small>
              </span>
              <em>{kr(base + s.mod)} kr</em>
            </Pressable>
          ))}
        </div>
      </Scroll>

      <div className="nk-dock nk-dock--price">
        <p>
          <small>I alt ekskl. moms</small>
          <b>
            {kr(shown)} <span>kr</span>
          </b>
        </p>
        <Pressable tour="order" className="nk-cta" onPress={() => setSheet(true)}>
          Bestil afhentning
        </Pressable>
      </div>

      <Sheet open={sheet} onClose={() => (busy ? undefined : setSheet(false))}>
        <div className="nk-sheet">
          <h3>Bekræft bestilling</h3>
          <div className="nk-bill">
            <div className="nk-bill__head">
              <Wordmark small />
              <span>
                {SLOTS[slot].day} {SLOTS[slot].time}
              </span>
            </div>
            <p>
              <span>
                {PICKUP.city} til {to.city}, {to.km} km
              </span>
              <b>{kr2(base)}</b>
            </p>
            {SLOTS[slot].mod ? (
              <p>
                <span>{SLOTS[slot].mod > 0 ? "Afhentning inden for to timer" : "Rabat, næste dag"}</span>
                <b>{kr2(SLOTS[slot].mod)}</b>
              </p>
            ) : null}
            <p className="nk-bill__soft">
              <span>Moms 25 %</span>
              <b>{kr2(total * 0.25)}</b>
            </p>
            <p className="nk-bill__sum">
              <span>I alt</span>
              <b>{kr2(total * 1.25)} kr</b>
            </p>
          </div>

          <Pressable className="nk-payer" feedback="dim" sound="tick" onPress={() => setCard((c) => !c)}>
            <span className="nk-payer__mark" data-card={card ? "true" : "false"}>
              {card ? <i /> : <DocIcon />}
            </span>
            <span className="nk-payer__text">
              <b>{card ? "Firmakort  ••••  4471" : "Faktura, 14 dage"}</b>
              <small>Blomsterværkstedet ApS · CVR 38 41 27 96</small>
            </span>
            <span className="nk-payer__swap">Skift</span>
          </Pressable>

          <Pressable tour="confirm" className="nk-cta" disabled={busy} onPress={confirm}>
            {busy ? <i className="nk-spin" /> : "Bekræft bestilling"}
          </Pressable>
        </div>
      </Sheet>
    </div>
  );
}

/* ══════════════════════════════════ tracking ═══════════════════════════════ */

function TrackScreen() {
  const nav = useNav();
  const { cover, shipments, live, closeCover, setNow, toast } = useApp();
  const { after, play } = useDemo();
  const shipment = shipments.find((s) => s.id === cover?.id) ?? shipments[0];
  const mine = live && live.id === shipment.id ? live : null;
  const mins = shipment.place.mins;
  const picked = mine ? mine.picked : true;
  const arrived = mine ? mine.arrived : true;

  const liveRef = useRef(mine);
  liveRef.current = mine;
  const getT = useCallback(() => {
    const l = liveRef.current;
    if (!l || l.arrived) return TOTAL;
    return Math.min((performance.now() - l.t0) / 1000, TOTAL - 0.02);
  }, []);

  const [left, setLeft] = useState(arrived ? 0 : mins);
  const leftRef = useRef(left);
  const onTick = useCallback(
    ({ frac }: MapTick) => {
      const l = liveRef.current;
      const m = l && !l.arrived ? Math.max(1, Math.ceil((1 - frac) * mins)) : 0;
      if (m === leftRef.current) return;
      leftRef.current = m;
      setLeft(m);
      if (l && l.picked && !l.arrived) setNow(l.depart + mins - m);
    },
    [mins, setNow],
  );

  const [call, setCall] = useState(false);
  const [chat, setChat] = useState(false);
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    if (!call) return;
    setSecs(0);
    let n = 0;
    let stop = () => {};
    const beat = () => {
      stop = after(1000, () => {
        n += 1;
        setSecs(n);
        beat();
      });
    };
    beat();
    return () => stop();
  }, [call, after]);

  const step = arrived ? 3 : !picked ? -1 : left <= 5 ? 2 : 1;
  const steps = ["Afhentet", "På vej", "5 min væk", "Leveret"];
  const eta = mine ? clock(mine.depart + mins) : shipment.deliveredAt;

  return (
    <div className="nk-track">
      <TrackMap
        route={shipment.place.route}
        getT={getT}
        onTick={onTick}
        focusY={292}
        eta={picked && !arrived ? `${left} min` : undefined}
        destLabel={shipment.place.name}
      >
        <LocateIcon />
      </TrackMap>

      <Pressable className="nk-fab" aria-label="Luk" onPress={closeCover}>
        <DownIcon />
      </Pressable>

      <section className="nk-panel">
        <span className="nk-panel__grab" />
        <div className="nk-panel__head">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={arrived ? "done" : picked ? "go" : "wait"}
              className="nk-eta"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.28 }}
            >
              {arrived ? (
                <>
                  <b>
                    <Check />
                    Leveret
                  </b>
                  <small>
                    Kl. {eta} · modtaget af {shipment.place.signer}
                  </small>
                </>
              ) : picked ? (
                <>
                  <b>
                    {left} <span>min</span>
                  </b>
                  <small>
                    Fremme ca. {eta} · {shipment.place.street}, {shipment.place.city}
                  </small>
                </>
              ) : (
                <>
                  <b>Henter nu</b>
                  <small>
                    {DRIVER.name} læsser {amount(shipment.kind, shipment.count)} på {PICKUP.street}
                  </small>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <ol className="nk-rail" data-step={step}>
          {steps.map((label, i) => (
            <li key={label} data-state={i < step || arrived ? "done" : i === step ? "now" : "todo"}>
              <i />
              <span>{label}</span>
            </li>
          ))}
        </ol>

        <AnimatePresence mode="popLayout" initial={false}>
          {arrived ? (
            <motion.div
              key="pod"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 30 }}
            >
              <Pressable tour="open-pod" className="nk-podlink" onPress={() => nav.push("pod")}>
                <img src={shipment.place.photo} alt="" />
                <span>
                  <b>Se leveringsbevis</b>
                  <small>Foto og underskrift</small>
                </span>
                <ChevronIcon />
              </Pressable>
            </motion.div>
          ) : (
            <motion.div key="driver" className="nk-driver" exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
              <img src="/apps/nordkaj/driver.webp" alt="" />
              <span className="nk-driver__text">
                <b>{DRIVER.full}</b>
                <small>
                  {DRIVER.van} · {DRIVER.plate}
                </small>
              </span>
              <Pressable tour="chat" className="nk-round" aria-label="Skriv til chaufføren" onPress={() => setChat(true)}>
                <ChatIcon />
              </Pressable>
              <Pressable
                tour="call"
                className="nk-round nk-round--call"
                aria-label="Ring til chaufføren"
                onPress={() => setCall(true)}
              >
                <CallIcon />
              </Pressable>
            </motion.div>
          )}
        </AnimatePresence>
        <HomeIndicator />
      </section>

      <Sheet open={call} onClose={() => setCall(false)} className="nk-callsheet">
        <div className="nk-call">
          <img src="/apps/nordkaj/driver.webp" alt="" />
          <b>{DRIVER.full}</b>
          <small>
            {secs < 3 ? "Ringer op …" : `0.${String(secs - 3).padStart(2, "0")}`}
          </small>
          <div className="nk-call__row">
            <Pressable className="nk-call__btn" sound="tick" aria-label="Lydløs">
              <MicIcon />
            </Pressable>
            <Pressable
              className="nk-call__btn nk-call__btn--end"
              aria-label="Læg på"
              sound={false}
              onPress={() => {
                play("pop");
                setCall(false);
              }}
            >
              <CallEndIcon />
            </Pressable>
            <Pressable className="nk-call__btn" sound="tick" aria-label="Højttaler">
              <SpeakerIcon />
            </Pressable>
          </div>
        </div>
      </Sheet>

      <Sheet open={chat} onClose={() => setChat(false)}>
        <div className="nk-sheet">
          <h3>Besked til {DRIVER.name}</h3>
          <div className="nk-group">
            {["Brug bagindgangen", "Ring, når du er fremme", "Stil det ved varemodtagelsen"].map((m) => (
              <Pressable
                key={m}
                className="nk-opt"
                feedback="dim"
                onPress={() => {
                  setChat(false);
                  toast("Besked sendt");
                }}
              >
                <span>
                  <b>{m}</b>
                </span>
                <SendIcon className="nk-opt__send" />
              </Pressable>
            ))}
          </div>
        </div>
      </Sheet>
    </div>
  );
}

/* ═════════════════════════════ proof of delivery ═══════════════════════════ */

function PodScreen() {
  const nav = useNav();
  const { cover, shipments, closeCover, flag, toast } = useApp();
  const { play, instant } = useDemo();
  const s = shipments.find((x) => x.id === cover?.id) ?? shipments[0];
  const [zoom, setZoom] = useState(false);
  const root = cover?.view === "pod";

  useEffect(() => {
    flag("pod", true);
    if (!instant()) play("sign", { volume: 0.5 });
    return () => flag("pod", false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="nk-pod">
      <Bar
        title="Leveringsbevis"
        back={root ? "Luk" : "Sporing"}
        onBack={() => {
          if (root) closeCover();
          else {
            flag("pod", false);
            nav.pop();
          }
        }}
      />
      <Scroll>
        <header className="nk-pod__head">
          <Check />
          <div>
            <h2>Leveret kl. {s.deliveredAt}</h2>
            <p>
              {s.place.street}, {s.place.zip} {s.place.city}
            </p>
          </div>
        </header>

        <Pressable className="nk-photo" feedback="scale" onPress={() => setZoom(true)}>
          <img src={s.place.photo} alt="" />
          <span className="nk-photo__stamp">
            {s.date === "I dag" ? "15. dec." : s.date} kl. {s.deliveredAt}
          </span>
        </Pressable>

        <section className="nk-sign">
          <div className="nk-sign__glass">
            <svg viewBox="0 0 212 60">
              <path d={SIGNATURE} pathLength={1} />
            </svg>
            <span className="nk-sign__base" />
          </div>
          <p>
            <b>{s.place.signer}</b>
            <small>{s.place.name}</small>
          </p>
        </section>

        <section className="nk-receipt" data-tour="receipt">
          <p>
            <span>Forsendelse</span>
            <b>{s.id}</b>
          </p>
          <p>
            <span>Indhold</span>
            <b>{amount(s.kind, s.count)}</b>
          </p>
          <p>
            <span>Afhentet</span>
            <b>kl. {s.pickedAt}</b>
          </p>
          <p>
            <span>Leveret</span>
            <b>kl. {s.deliveredAt}</b>
          </p>
          <p>
            <span>Chauffør</span>
            <b>{DRIVER.full}</b>
          </p>
          <p>
            <span>Pris ekskl. moms</span>
            <b>{kr2(s.price)} kr</b>
          </p>
        </section>

        <Pressable
          className="nk-ghost"
          feedback="dim"
          onPress={() => toast("Kvittering sendt til bogholderiet")}
        >
          <ShareIcon />
          Send kvittering
        </Pressable>
      </Scroll>
      <div className="nk-dock">
        <Pressable tour="pod-done" className="nk-cta" onPress={closeCover}>
          Færdig
        </Pressable>
      </div>
      <HomeIndicator />

      <Sheet open={zoom} onClose={() => setZoom(false)} detent="large" className="nk-zoom">
        <img src={s.place.photo} alt="" />
        <p>
          {s.place.name} · {s.date === "I dag" ? "15. dec." : s.date} kl. {s.deliveredAt}
        </p>
      </Sheet>
    </div>
  );
}

/* ═════════════════════════════════ shipments ═══════════════════════════════ */

const STATUS = { planned: "Planlagt", active: "På vej", delivered: "Leveret" } as const;

function HistoryScreen() {
  const { shipments, openCover, rebook, cancel } = useApp();
  const [filter, setFilter] = useState<"all" | "open" | "done">("all");
  const [detail, setDetail] = useState<Shipment | null>(null);
  const list = shipments.filter((s) =>
    filter === "all" ? true : filter === "done" ? s.status === "delivered" : s.status !== "delivered",
  );
  const kept = useRef<Shipment | null>(null);
  if (detail) kept.current = detail;
  const d = kept.current;

  return (
    <div className="nk-page">
      <header className="nk-title">
        <h1>Forsendelser</h1>
      </header>
      <div className="nk-seg">
        {(
          [
            ["all", "Alle"],
            ["open", "Aktive"],
            ["done", "Leveret"],
          ] as const
        ).map(([id, label]) => (
          <Pressable
            key={id}
            tour={`filter-${id}`}
            sound="tick"
            feedback="none"
            data-on={filter === id ? "true" : "false"}
            onPress={() => setFilter(id)}
          >
            {label}
          </Pressable>
        ))}
      </div>
      <Scroll>
        <div className="nk-ships">
          <AnimatePresence initial={false} mode="popLayout">
            {list.map((s) => {
              const Icon = KIND_ICON[s.kind];
              return (
                <motion.div
                  key={s.id}
                  layout
                  className="nk-ship"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ type: "spring", stiffness: 420, damping: 36 }}
                >
                  <Pressable
                    tour={`ship-${s.id}`}
                    className="nk-ship__main"
                    feedback="dim"
                    onPress={() => {
                      if (s.status === "planned") setDetail(s);
                      else openCover(s.id, s.status === "active" ? "track" : "pod");
                    }}
                  >
                    <span className="nk-ship__icon">
                      <Icon />
                    </span>
                    <span className="nk-ship__text">
                      <b>{s.place.name}</b>
                      <small>
                        {s.place.city} · {amount(s.kind, s.count)}
                      </small>
                    </span>
                    <span className="nk-ship__side">
                      <i data-status={s.status}>{STATUS[s.status]}</i>
                      <small>{s.status === "delivered" ? `${s.date} ${s.deliveredAt}` : s.slot}</small>
                    </span>
                  </Pressable>
                  {s.status === "delivered" ? (
                    <div className="nk-ship__foot">
                      <span>{kr(s.price)} kr</span>
                      <Pressable
                        tour={`rebook-${s.id}`}
                        className="nk-again"
                        onPress={() => rebook(s)}
                      >
                        <ReplayIcon />
                        Send igen
                      </Pressable>
                    </div>
                  ) : null}
                </motion.div>
              );
            })}
          </AnimatePresence>
          {list.length === 0 ? <p className="nk-empty">Ingen aktive forsendelser lige nu</p> : null}
        </div>
      </Scroll>

      <Sheet open={Boolean(detail)} onClose={() => setDetail(null)}>
        {d ? (
          <div className="nk-sheet">
            <h3>{d.place.name}</h3>
            <div className="nk-receipt nk-receipt--sheet">
              <p>
                <span>Afhentes</span>
                <b>{d.slot}</b>
              </p>
              <p>
                <span>Til</span>
                <b>
                  {d.place.street}, {d.place.city}
                </b>
              </p>
              <p>
                <span>Indhold</span>
                <b>{amount(d.kind, d.count)}</b>
              </p>
              <p>
                <span>Pris ekskl. moms</span>
                <b>{kr2(d.price)} kr</b>
              </p>
            </div>
            <Pressable
              className="nk-ghost nk-ghost--danger"
              feedback="dim"
              onPress={() => {
                cancel(d.id);
                setDetail(null);
              }}
            >
              Annullér forsendelse
            </Pressable>
          </div>
        ) : null}
      </Sheet>
    </div>
  );
}

/* ══════════════════════════════════ account ════════════════════════════════ */

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Pressable
      className="nk-toggle"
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

function AccountScreen() {
  const { shipments, sendTo, toast } = useApp();
  const [push, setPush] = useState(true);
  const [sms, setSms] = useState(true);
  const [mail, setMail] = useState(false);
  const [invoice, setInvoice] = useState<(typeof INVOICES)[number] | null>(null);
  const kept = useRef<(typeof INVOICES)[number] | null>(null);
  if (invoice) kept.current = invoice;
  const inv = kept.current;
  const month = shipments.filter((s) => s.status === "delivered");
  const sum = month.reduce((n, s) => n + s.price, 0);

  return (
    <div className="nk-page">
      <header className="nk-title">
        <h1>Konto</h1>
      </header>
      <Scroll>
        <section className="nk-firm">
          <span className="nk-firm__logo">B</span>
          <span>
            <b>Blomsterværkstedet ApS</b>
            <small>CVR 38 41 27 96 · Kundenr. 10482</small>
          </span>
        </section>

        <section className="nk-stats">
          <p>
            <b>{month.length}</b>
            <small>forsendelser i december</small>
          </p>
          <p>
            <b>{kr(sum)} kr</b>
            <small>til næste faktura</small>
          </p>
        </section>

        <h2 className="nk-h">Faste modtagere</h2>
        <div className="nk-group">
          {PLACES.slice(0, 4).map((p) => (
            <Pressable key={p.id} tour={`fav-${p.id}`} className="nk-opt" feedback="dim" onPress={() => sendTo(p)}>
              <span>
                <b>{p.name}</b>
                <small>
                  {p.street}, {p.zip} {p.city}
                </small>
              </span>
              <ChevronIcon className="nk-opt__chev" />
            </Pressable>
          ))}
        </div>

        <h2 className="nk-h">Fakturaer</h2>
        <div className="nk-group">
          {INVOICES.map((f) => (
            <Pressable key={f.id} className="nk-opt" feedback="dim" onPress={() => setInvoice(f)}>
              <span>
                <b>{f.month}</b>
                <small>
                  {f.count} forsendelser · {f.id}
                </small>
              </span>
              <em>{kr(f.total)} kr</em>
            </Pressable>
          ))}
        </div>

        <h2 className="nk-h">Beskeder</h2>
        <div className="nk-group">
          <div className="nk-opt">
            <span>
              <b>Notifikation ved afhentning og levering</b>
            </span>
            <Toggle on={push} onChange={setPush} label="Notifikationer" />
          </div>
          <div className="nk-opt">
            <span>
              <b>Sms til modtageren</b>
            </span>
            <Toggle on={sms} onChange={setSms} label="Sms til modtageren" />
          </div>
          <div className="nk-opt">
            <span>
              <b>Kvittering på mail</b>
            </span>
            <Toggle on={mail} onChange={setMail} label="Kvittering på mail" />
          </div>
        </div>
        <p className="nk-foot">
          <BellIcon />
          Kundeservice svarer hverdage 7–18 på 98 10 48 20
        </p>
      </Scroll>

      <Sheet open={Boolean(invoice)} onClose={() => setInvoice(null)}>
        {inv ? (
          <div className="nk-sheet">
            <h3>Faktura {inv.month.toLowerCase()}</h3>
            <div className="nk-bill">
              <div className="nk-bill__head">
                <Wordmark small />
                <span>{inv.id}</span>
              </div>
              <p>
                <span>{inv.count} forsendelser</span>
                <b>{kr2(inv.total)}</b>
              </p>
              <p className="nk-bill__soft">
                <span>Moms 25 %</span>
                <b>{kr2(inv.total * 0.25)}</b>
              </p>
              <p className="nk-bill__sum">
                <span>Betalt</span>
                <b>{kr2(inv.total * 1.25)} kr</b>
              </p>
            </div>
            <Pressable
              className="nk-cta"
              onPress={() => {
                setInvoice(null);
                toast("Faktura sendt til bogholderiet");
              }}
            >
              Send som PDF
            </Pressable>
          </div>
        ) : null}
      </Sheet>
    </div>
  );
}

/* ════════════════════════════════════ app ══════════════════════════════════ */

const HOME_SCREENS = { home: HomeScreen, price: PriceScreen };
const COVER_SCREENS = { track: TrackScreen, pod: PodScreen };

function App() {
  const { after, play, notify, instant } = useDemo();
  const [tab, setTab] = useState<TabId>("send");
  const [draft, setDraftState] = useState<Draft>(EMPTY);
  const [shipments, setShipments] = useState<Shipment[]>(HISTORY);
  const [live, setLive] = useState<Live | null>(null);
  const [cover, setCover] = useState<AppState["cover"]>(null);
  const [now, setNow] = useState(12 * 60 + 48);
  const [flags, setFlags] = useState({ deep: false, pod: false });
  const [navCmd, setNavCmd] = useState<AppState["navCmd"]>({ key: 0, go: "root" });
  const [toastMsg, setToastMsg] = useState<{ key: number; text: string } | null>(null);
  const seq = useRef(0);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  const setDraft = useCallback((patch: Partial<Draft>) => setDraftState((d) => ({ ...d, ...patch })), []);
  const flag = useCallback(
    (name: "deep" | "pod", on: boolean) => setFlags((f) => (f[name] === on ? f : { ...f, [name]: on })),
    [],
  );
  const toast = useCallback(
    (text: string) => {
      const key = Date.now() + Math.random();
      setToastMsg({ key, text });
      play("pop", { volume: 0.5 });
      after(2400, () => setToastMsg((t) => (t?.key === key ? null : t)));
    },
    [after, play],
  );

  const book = useCallback(
    (slot: Slot, price: number) => {
      const d = draftRef.current;
      const to = d.to;
      if (!to) return;
      seq.current += 1;
      const id = `NK-${48212 + seq.current}`;
      const what = amount(d.kind, d.count);
      const item: Shipment = {
        id,
        place: to,
        kind: d.kind,
        count: d.count,
        price,
        date: "I dag",
        status: "active",
        slot: `${slot.day} ${slot.time}`,
        pickedAt: clock(slot.depart),
        deliveredAt: clock(slot.depart + to.mins),
      };
      setShipments((list) => [
        item,
        ...list.map((s) => (s.status === "active" ? { ...s, status: "delivered" as const } : s)),
      ]);
      setLive({ id, t0: performance.now(), picked: false, arrived: false, depart: slot.depart, mins: to.mins });
      setCover({ id, view: "track" });

      // Under the cover, the booking form goes back to a clean start.
      after(600, () => {
        setNavCmd((c) => ({ key: c.key + 1, go: "root" }));
        setDraftState(EMPTY);
      });
      after(INTRO * 1000, () => {
        setLive((l) => (l && l.id === id ? { ...l, picked: true } : l));
        setNow(slot.depart);
        if (!instant()) play("door", { volume: 0.7 });
      });
      after(TOTAL * 1000, () => {
        setLive((l) => (l && l.id === id ? { ...l, picked: true, arrived: true } : l));
        setShipments((list) => list.map((s) => (s.id === id ? { ...s, status: "delivered" } : s)));
        setNow(slot.depart + to.mins);
        notify({ title: "Leveret", body: `${what} er afleveret hos ${to.name}.` });
      });
    },
    [after, instant, notify, play],
  );

  const state = useMemo<AppState>(
    () => ({
      draft,
      setDraft,
      shipments,
      live,
      book,
      cancel: (id) => {
        setShipments((list) => list.filter((s) => s.id !== id));
        toast("Forsendelsen er annulleret");
      },
      cover,
      openCover: (id, view) => setCover({ id, view }),
      closeCover: () => {
        setCover(null);
        setFlags((f) => ({ ...f, pod: false }));
      },
      setTab,
      rebook: (s) => {
        setDraftState({ to: s.place, kind: s.kind, count: s.count });
        setTab("send");
        setNavCmd((c) => ({ key: c.key + 1, go: "price" }));
      },
      sendTo: (p) => {
        setDraftState((d) => ({ ...d, to: p }));
        setTab("send");
        setNavCmd((c) => ({ key: c.key + 1, go: "price" }));
      },
      setNow,
      toast,
      flag,
      navCmd,
    }),
    [draft, setDraft, shipments, live, book, cover, toast, flag, navCmd],
  );

  const tone = cover ? (flags.pod || cover.view === "pod" ? "ink" : "map") : tab === "send" && !flags.deep ? "navy" : "ink";
  const open = shipments.filter((s) => s.status === "active").length;

  return (
    <Ctx.Provider value={state}>
      <div className="nk" data-tone={tone}>
        <div className="nk-sb">
          <StatusBar time={clock(now)} />
        </div>
        <div className="nk-tab" hidden={tab !== "send"}>
          <Stack initial="home" screens={HOME_SCREENS} />
        </div>
        <div className="nk-tab" hidden={tab !== "history"}>
          <HistoryScreen />
        </div>
        <div className="nk-tab" hidden={tab !== "account"}>
          <AccountScreen />
        </div>
        <Tabs<TabId>
          value={tab}
          onChange={setTab}
          items={[
            { id: "send", label: "Send", icon: SendIcon },
            { id: "history", label: "Forsendelser", icon: BoxesIcon, badge: open || undefined },
            { id: "account", label: "Konto", icon: AccountIcon },
          ]}
        />
        <HomeIndicator />

        <AnimatePresence>
          {cover ? (
            <motion.div
              key={cover.id + cover.view}
              className="nk-cover"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 34 }}
            >
              <Stack initial={cover.view} screens={COVER_SCREENS} />
            </motion.div>
          ) : null}
        </AnimatePresence>

        <AnimatePresence>
          {toastMsg ? (
            <motion.div
              key={toastMsg.key}
              className="nk-toast"
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
            >
              <CheckIcon />
              {toastMsg.text}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}

/* ═══════════════════════════════════ tour ══════════════════════════════════ */

const tour: TourStep[] = [
  { do: "chapter", id: "book" },
  { do: "wait", ms: 900 },
  { do: "type", target: "to", text: "Øster" },
  { do: "wait", ms: 650 },
  { do: "tap", target: "sug-hjorring" },
  { do: "wait", ms: 400 },
  { do: "tap", target: "kind-kasse" },
  { do: "wait", ms: 300 },
  { do: "set", target: "count", from: 1, to: 12, over: 1300 },
  { do: "wait", ms: 700 },

  { do: "chapter", id: "price" },
  { do: "tap", target: "see-price" },
  { do: "wait", ms: 1500 },
  { do: "tap", target: "slot-2" },
  { do: "wait", ms: 800 },
  { do: "tap", target: "slot-0" },
  { do: "wait", ms: 700 },
  { do: "tap", target: "order" },
  { do: "wait", ms: 1500 },

  { do: "chapter", id: "track" },
  { do: "tap", target: "confirm" },
  { do: "waitFor", target: "open-pod", timeout: 24000 },
  { do: "wait", ms: 1900 },

  { do: "chapter", id: "delivered" },
  { do: "tap", target: "open-pod" },
  { do: "wait", ms: 3200 },
  { do: "scroll", target: "receipt", align: "end" },
  { do: "wait", ms: 2000 },

  { do: "chapter", id: "history" },
  { do: "tap", target: "pod-done" },
  { do: "wait", ms: 500 },
  { do: "tap", target: "tab-history" },
  { do: "wait", ms: 1700 },
  { do: "tap", target: "rebook-NK-48102" },
  { do: "wait", ms: 3600 },
];

export const demo: DemoModule = {
  App,
  tour,
  sounds: {
    booked: "/apps/nordkaj/sfx/booked.mp3",
    door: "/apps/nordkaj/sfx/door.mp3",
    sign: "/apps/nordkaj/sfx/sign.mp3",
    notify: "/apps/nordkaj/sfx/delivered.mp3",
  },
};

