import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, MotionConfig, animate, motion } from "motion/react";
import IcecreamIcon from "@material-symbols/svg-400/outlined/icecream-fill.svg?react";
import ReceiptIcon from "@material-symbols/svg-400/outlined/receipt_long-fill.svg?react";
import LoyaltyIcon from "@material-symbols/svg-400/outlined/loyalty-fill.svg?react";
import PersonIcon from "@material-symbols/svg-400/outlined/person-fill.svg?react";
import AddIcon from "@material-symbols/svg-400/outlined/add.svg?react";
import CloseIcon from "@material-symbols/svg-400/outlined/close.svg?react";
import BackIcon from "@material-symbols/svg-400/outlined/arrow_back_ios_new.svg?react";
import ChevronIcon from "@material-symbols/svg-400/outlined/chevron_right.svg?react";
import CheckIcon from "@material-symbols/svg-400/outlined/check.svg?react";
import PinIcon from "@material-symbols/svg-400/outlined/location_on-fill.svg?react";
import ClockIcon from "@material-symbols/svg-400/outlined/schedule.svg?react";
import GiftIcon from "@material-symbols/svg-400/outlined/redeem.svg?react";
import CakeIcon from "@material-symbols/svg-400/outlined/cake.svg?react";
import QrIcon from "@material-symbols/svg-400/outlined/qr_code_2.svg?react";
import { HomeIndicator, StatusBar } from "../../ios";
import {
  Pressable,
  Scroll,
  Sheet,
  Stack,
  Tabs,
  useDemo,
  useNav,
  type DemoModule,
  type TourStep,
} from "../../kit";
import {
  EMPTY_BUILD,
  FLAVOURS,
  HISTORY,
  IMG,
  MAX_SCOOPS,
  SCOOP_PRICE,
  SLOTS,
  TOPPINGS,
  describe,
  flavour,
  priceOf,
  type Base,
  type Build,
  type Flavour,
  type FlavourId,
  type ToppingId,
} from "./data";
import { Tower } from "./Tower";
import "./styles.css";

/* ═══════════════════════════════ app state ════════════════════════════════ */

type TabId = "today" | "order" | "club" | "me";
type Order = {
  number: string;
  build: Build;
  total: number;
  time: string;
  /** 0 received, 1 being made, 2 ready, 3 collected. */
  phase: 0 | 1 | 2 | 3;
};

type Shop = {
  tab: TabId;
  setTab: (t: TabId) => void;
  build: Build;
  addScoop: (id: FlavourId) => void;
  removeScoop: (key: number) => void;
  setBase: (b: Base) => void;
  toggleTopping: (id: ToppingId) => void;
  resetBuild: () => void;
  loadBuild: (b: Build) => void;
  order: Order | null;
  placeOrder: (time: string) => void;
  collect: () => void;
  stamps: number;
  pendingStamp: boolean;
  stamp: () => void;
  card: string;
  swapCard: () => void;
};

const ShopContext = createContext<Shop | null>(null);
const useShop = () => useContext(ShopContext) as Shop;

const CARDS = ["4127", "8830"];
const PLOP_RATE = [1, 0.9, 0.82];

function ShopProvider({ children }: { children: ReactNode }) {
  const { after, play, notify } = useDemo();
  const [tab, setTab] = useState<TabId>("today");
  const [build, setBuild] = useState<Build>(EMPTY_BUILD);
  const [order, setOrder] = useState<Order | null>(null);
  const [stamps, setStamps] = useState(8);
  const [pendingStamp, setPendingStamp] = useState(false);
  const [card, setCard] = useState(0);
  const nextKey = useRef(1);
  const latest = useRef(build);
  latest.current = build;

  const addScoop = useCallback(
    (id: FlavourId) => {
      const n = latest.current.scoops.length;
      if (n >= MAX_SCOOPS) return;
      const key = nextKey.current++;
      setBuild((b) =>
        b.scoops.length >= MAX_SCOOPS ? b : { ...b, scoops: [...b.scoops, { key, id }] },
      );
      // The sound belongs to the landing, not to the tap.
      after(350, () => play("plop", { volume: 0.55, rate: PLOP_RATE[n] ?? 1 }));
    },
    [after, play],
  );

  const toggleTopping = useCallback(
    (id: ToppingId) => {
      const on = latest.current.toppings.includes(id);
      setBuild((b) => ({
        ...b,
        toppings: on ? b.toppings.filter((t) => t !== id) : [...b.toppings, id],
      }));
      if (on || latest.current.scoops.length === 0) return;
      if (id === "krymmel") {
        [240, 300, 350, 420].forEach((ms, i) =>
          after(ms, () => play("tick", { volume: 0.22, rate: 1.5 + i * 0.12 })),
        );
      } else {
        after(350, () => play("plop", { volume: 0.4, rate: id === "guf" ? 1.3 : 1.55 }));
      }
    },
    [after, play],
  );

  const placeOrder = useCallback(
    (time: string) => {
      const b = latest.current;
      setOrder({ number: "A47", build: b, total: priceOf(b), time, phase: 0 });
      setBuild(EMPTY_BUILD);
      after(1500, () => setOrder((o) => (o ? { ...o, phase: 1 } : o)));
      after(5200, () => {
        setOrder((o) => (o ? { ...o, phase: 2 } : o));
        setPendingStamp(true);
        notify({
          title: "Din is er klar",
          body: "Ordre A47 står ved disken. Hent den, før den smelter.",
        });
      });
    },
    [after, notify],
  );

  const shop = useMemo<Shop>(
    () => ({
      tab,
      setTab,
      build,
      addScoop,
      removeScoop: (key) =>
        setBuild((b) => {
          const scoops = b.scoops.filter((s) => s.key !== key);
          return { ...b, scoops, toppings: scoops.length ? b.toppings : [] };
        }),
      setBase: (base) => {
        if (latest.current.base === base) return;
        setBuild((b) => ({ ...b, base }));
        play(base === "cone" ? "crunch" : "pop", { volume: 0.4 });
      },
      toggleTopping,
      resetBuild: () => setBuild(EMPTY_BUILD),
      loadBuild: (b) =>
        setBuild({ ...b, scoops: b.scoops.map((s) => ({ ...s, key: nextKey.current++ })) }),
      order,
      placeOrder,
      collect: () => setOrder((o) => (o ? { ...o, phase: 3 } : o)),
      stamps,
      pendingStamp,
      stamp: () => {
        setPendingStamp(false);
        setStamps((s) => Math.min(10, s + 1));
        play("stamp", { volume: 0.7 });
      },
      card: CARDS[card],
      swapCard: () => setCard((c) => (c + 1) % CARDS.length),
    }),
    [tab, build, addScoop, toggleTopping, order, placeOrder, stamps, pendingStamp, card, play],
  );

  return <ShopContext.Provider value={shop}>{children}</ShopContext.Provider>;
}

/* ═══════════════════════════════ small parts ══════════════════════════════ */

/** A number that counts to its new value instead of swapping. */
function Count({ value }: { value: number }) {
  const { instant } = useDemo();
  const ref = useRef<HTMLSpanElement | null>(null);
  const shown = useRef(value);
  const first = useRef(value);
  useEffect(() => {
    const el = ref.current;
    const from = shown.current;
    shown.current = value;
    if (!el || from === value) return;
    if (instant()) {
      el.textContent = String(value);
      return;
    }
    const run = animate(from, value, {
      duration: 0.5,
      ease: "easeOut",
      onUpdate: (v) => (el.textContent = String(Math.round(v))),
    });
    return () => {
      run.stop();
      el.textContent = String(value);
    };
  }, [instant, value]);
  return (
    <span ref={ref} className="gf-num">
      {first.current}
    </span>
  );
}

function ScoopImage({ id, className = "" }: { id: FlavourId; className?: string }) {
  return <img className={className} src={`${IMG}/${id}.webp`} alt="" draggable={false} />;
}

function Header({ title, back, trailing }: { title: string; back: string; trailing?: ReactNode }) {
  const nav = useNav();
  return (
    <header className="gf-bar">
      <Pressable tour="back" className="gf-bar__back" feedback="dim" onPress={nav.pop}>
        <BackIcon />
        {back}
      </Pressable>
      <h2>{title}</h2>
      <span className="gf-bar__trail">{trailing}</span>
    </header>
  );
}

/* ═════════════════════════════════ I dag ══════════════════════════════════ */

const FILTERS = [
  { id: "idag", label: "I dag", test: () => true },
  { id: "sorbet", label: "Sorbet", test: (f: Flavour) => Boolean(f.sorbet) },
  { id: "vegansk", label: "Vegansk", test: (f: Flavour) => Boolean(f.vegan) },
] as const;

function TodayTab() {
  const nav = useNav();
  const { after, play } = useDemo();
  const shop = useShop();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("idag");
  const [store, setStore] = useState(false);
  const [nudge, setNudge] = useState<{ id: string; n: number } | null>(null);
  const active = FILTERS.find((f) => f.id === filter) ?? FILTERS[0];
  const list = FLAVOURS.filter(active.test);
  const scoops = shop.build.scoops.length;

  const choose = (f: Flavour) => {
    if (f.soldOut) {
      play("error", { volume: 0.5 });
      setNudge((s) => ({ id: f.id, n: (s?.n ?? 0) + 1 }));
      return;
    }
    nav.push("builder");
    if (scoops < MAX_SCOOPS) after(320, () => shop.addScoop(f.id));
  };

  return (
    <>
      <Scroll className="gf-today">
        <div className="gf-top">
          <span className="gf-wordmark">
            Guf <i>&amp;</i> Kugler
          </span>
          <Pressable tour="store" className="gf-open" feedback="dim" onPress={() => setStore(true)}>
            <i />
            Åbent til 21
          </Pressable>
        </div>
        <h1 className="gf-title">Dagens smage</h1>
        <p className="gf-sub">Rørt i morges i Bispensgade</p>

        <div className="gf-chips">
          {FILTERS.map((f) => (
            <Pressable
              key={f.id}
              tour={`chip-${f.id}`}
              className="gf-chip"
              sound="tick"
              data-on={f.id === filter ? "true" : "false"}
              onPress={() => setFilter(f.id)}
            >
              {f.label}
              <small>{FLAVOURS.filter(f.test).length}</small>
            </Pressable>
          ))}
        </div>

        <div className="gf-grid">
          <AnimatePresence mode="popLayout" initial={false}>
            {list.map((f) => (
              <motion.div
                key={f.id}
                layout
                className="gf-cardwrap"
                initial={{ opacity: 0, scale: 0.86 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.86 }}
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
              >
                <Pressable
                  tour={`flavour-${f.id}`}
                  className="gf-card"
                  sound={f.soldOut ? false : "tap"}
                  data-out={f.soldOut ? "true" : "false"}
                  data-nudge={nudge?.id === f.id ? nudge.n % 2 : undefined}
                  onPress={() => choose(f)}
                >
                  <span className="gf-card__tile" style={{ background: f.tint }}>
                    <ScoopImage id={f.id} />
                    {f.soldOut ? (
                      <em className="gf-tag gf-tag--out">Udsolgt</em>
                    ) : f.left ? (
                      <em className="gf-tag gf-tag--few">{f.left} tilbage</em>
                    ) : null}
                    {!f.soldOut && (
                      <span className="gf-card__add">
                        <AddIcon />
                      </span>
                    )}
                  </span>
                  <b>{f.name}</b>
                  <small>
                    {f.note}
                    {f.vegan && !f.sorbet ? " · vegansk" : ""}
                  </small>
                </Pressable>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <p className="gf-prices">
          1 kugle {SCOOP_PRICE[1]} kr <i /> 2 kugler {SCOOP_PRICE[2]} kr <i /> 3 kugler{" "}
          {SCOOP_PRICE[3]} kr
        </p>
      </Scroll>

      <div className="gf-dock">
        <Pressable tour="build-start" className="gf-cta" onPress={() => nav.push("builder")}>
          <span>{scoops ? "Fortsæt din is" : "Byg din is"}</span>
          {scoops > 0 && (
            <span className="gf-cta__price">
              {scoops} {scoops === 1 ? "kugle" : "kugler"}
            </span>
          )}
        </Pressable>
      </div>

      <Sheet open={store} onClose={() => setStore(false)}>
        <div className="gf-sheet">
          <div className="gf-sheet__head">
            <h3>Guf &amp; Kugler</h3>
            <Pressable
              className="gf-x"
              feedback="dim"
              aria-label="Luk"
              onPress={() => setStore(false)}
            >
              <CloseIcon />
            </Pressable>
          </div>
          <div className="gf-info">
            <PinIcon />
            <span>
              <b>Bispensgade 14</b>
              <small>9000 Aalborg · 450 m herfra</small>
            </span>
          </div>
          <ul className="gf-hours">
            {[
              ["Mandag til torsdag", "11 – 21"],
              ["Fredag og lørdag", "11 – 22"],
              ["Søndag", "12 – 20"],
            ].map(([d, t]) => (
              <li key={d}>
                <span>{d}</span>
                <b>{t}</b>
              </li>
            ))}
          </ul>
        </div>
      </Sheet>
    </>
  );
}

/* ══════════════════════════════ Byg din is ════════════════════════════════ */

function BuilderScreen() {
  const nav = useNav();
  const { play } = useDemo();
  const shop = useShop();
  const { build } = shop;
  const n = build.scoops.length;
  const full = n >= MAX_SCOOPS;
  const total = priceOf(build);

  return (
    <div className="gf-screen">
      <Header
        title="Byg din is"
        back="Smage"
        trailing={
          <Pressable
            tour="build-reset"
            className="gf-link"
            feedback="dim"
            disabled={n === 0}
            onPress={shop.resetBuild}
          >
            Nulstil
          </Pressable>
        }
      />

      <div className="gf-stage">
        <span className="gf-stage__glow" />
        <Tower build={build} height={352} onRemove={shop.removeScoop} />
        <AnimatePresence>
          {n === 0 && (
            <motion.p
              className="gf-stage__hint"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              Vælg din første kugle
            </motion.p>
          )}
        </AnimatePresence>
        <div className="gf-dots" aria-hidden="true">
          {Array.from({ length: MAX_SCOOPS }, (_, i) => (
            <i key={i} data-on={i < n ? "true" : "false"} />
          ))}
        </div>
      </div>

      <div className="gf-seg">
        {(["cone", "cup"] as const).map((b) => (
          <Pressable
            key={b}
            tour={`base-${b}`}
            className="gf-seg__it"
            sound={false}
            feedback="none"
            data-on={build.base === b ? "true" : "false"}
            onPress={() => shop.setBase(b)}
          >
            {build.base === b && (
              <motion.span
                layoutId="gf-seg"
                className="gf-seg__thumb"
                transition={{ type: "spring", stiffness: 480, damping: 36 }}
              />
            )}
            <span>{b === "cone" ? "Vaffel" : "Bæger"}</span>
          </Pressable>
        ))}
      </div>

      <div className="gf-tray" data-full={full ? "true" : "false"}>
        {FLAVOURS.map((f) => (
          <Pressable
            key={f.id}
            tour={`pick-${f.id}`}
            className="gf-pick"
            sound={false}
            disabled={Boolean(f.soldOut)}
            data-out={f.soldOut ? "true" : "false"}
            onPress={() => {
              if (full) {
                play("error", { volume: 0.4 });
                return;
              }
              play("tap");
              shop.addScoop(f.id);
            }}
          >
            <span className="gf-pick__tile" style={{ background: f.tint }}>
              <ScoopImage id={f.id} />
            </span>
            <small>{f.soldOut ? "Udsolgt" : f.name}</small>
          </Pressable>
        ))}
      </div>

      <div className="gf-tops">
        {TOPPINGS.map((t) => {
          const on = build.toppings.includes(t.id);
          return (
            <Pressable
              key={t.id}
              tour={`topping-${t.id}`}
              className="gf-top-chip"
              sound="tick"
              disabled={n === 0}
              data-on={on ? "true" : "false"}
              onPress={() => shop.toggleTopping(t.id)}
            >
              <span className="gf-top-chip__mark">{on ? <CheckIcon /> : <AddIcon />}</span>
              {t.name}
              <small>+{t.price}</small>
            </Pressable>
          );
        })}
      </div>

      <div className="gf-foot">
        <Pressable
          tour="build-next"
          className="gf-cta"
          disabled={n === 0}
          onPress={() => nav.push("checkout")}
        >
          <span>Vælg afhentning</span>
          <span className="gf-cta__price">
            <Count value={total} /> kr
          </span>
        </Pressable>
      </div>
      <HomeIndicator />
    </div>
  );
}

/* ═══════════════════════════ Afhentning og betaling ═══════════════════════ */

type PayState = "idle" | "busy" | "done";

function CheckoutScreen() {
  const nav = useNav();
  const { after, play } = useDemo();
  const shop = useShop();
  // Keep showing the order while the screen slides away after payment.
  const frozen = useRef(shop.build);
  if (shop.build.scoops.length) frozen.current = shop.build;
  const build = frozen.current;
  const total = priceOf(build);
  const [slot, setSlot] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [pay, setPay] = useState<PayState>("idle");
  const time = SLOTS.find((s) => s.id === slot)?.time;

  const confirm = () => {
    if (pay !== "idle" || !time) return;
    setPay("busy");
    after(1250, () => {
      setPay("done");
      play("success", { volume: 0.7 });
    });
    after(2150, () => setSheet(false));
    after(2450, () => {
      shop.placeOrder(time);
      shop.setTab("order");
      nav.popToRoot();
    });
  };

  return (
    <div className="gf-screen">
      <Header title="Afhentning" back="Byg" />
      <Scroll className="gf-checkout">
        <section className="gf-summary">
          <span className="gf-summary__art">
            <Tower build={build} height={96} still />
          </span>
          <span className="gf-summary__text">
            <b>{describe(build)}</b>
            <small>{build.scoops.map((s) => flavour(s.id).name).join(", ")}</small>
            {build.toppings.length > 0 && (
              <small>
                {build.toppings.map((t) => TOPPINGS.find((x) => x.id === t)?.name).join(" og ")}
              </small>
            )}
          </span>
          <em>{total} kr</em>
        </section>

        <h4 className="gf-label">Hvor</h4>
        <section className="gf-place">
          <span className="gf-map" aria-hidden="true">
            <i className="gf-map__pin">
              <PinIcon />
            </i>
          </span>
          <span className="gf-place__text">
            <b>Bispensgade 14</b>
            <small>9000 Aalborg · 6 min. til fods</small>
          </span>
        </section>

        <h4 className="gf-label">
          Hvornår <small>I dag</small>
        </h4>
        <div className="gf-slots">
          {SLOTS.map((s) => (
            <Pressable
              key={s.id}
              tour={`slot-${s.id}`}
              className="gf-slot"
              sound="tick"
              disabled={s.state === "full"}
              data-on={slot === s.id ? "true" : "false"}
              data-state={s.state ?? "open"}
              onPress={() => setSlot(s.id)}
            >
              <b>{s.time}</b>
              <small>
                {s.state === "full" ? "Fuld" : s.state === "few" ? "2 pladser" : "Ledig"}
              </small>
            </Pressable>
          ))}
        </div>

        <h4 className="gf-label">Navn på ordren</h4>
        <section className="gf-row">
          <span>Sofie</span>
          <small>Vi råber dit navn ved disken</small>
        </section>
      </Scroll>

      <div className="gf-foot">
        <Pressable
          tour="pay-open"
          className="gf-cta"
          disabled={!slot}
          onPress={() => setSheet(true)}
        >
          <span>{slot ? `Betal og hent ${time}` : "Vælg et tidspunkt"}</span>
          <span className="gf-cta__price">{total} kr</span>
        </Pressable>
      </div>
      <HomeIndicator />

      <Sheet open={sheet} onClose={() => pay === "idle" && setSheet(false)}>
        <div className="gf-sheet gf-pay" data-state={pay}>
          <div className="gf-sheet__head">
            <h3>Betaling</h3>
            <Pressable
              className="gf-x"
              feedback="dim"
              aria-label="Luk"
              disabled={pay !== "idle"}
              onPress={() => setSheet(false)}
            >
              <CloseIcon />
            </Pressable>
          </div>

          <Pressable
            tour="pay-card"
            className="gf-paycard"
            feedback="dim"
            sound="tick"
            disabled={pay !== "idle"}
            onPress={shop.swapCard}
          >
            <span className="gf-plastic" data-alt={shop.card === "8830" ? "true" : "false"}>
              <i />
            </span>
            <span className="gf-paycard__text">
              <b>Betalingskort</b>
              <small>•••• {shop.card}</small>
            </span>
            <span className="gf-link">Skift</span>
          </Pressable>

          <ul className="gf-lines">
            <li>
              <span>{describe(build)}</span>
              <b>{SCOOP_PRICE[build.scoops.length]} kr</b>
            </li>
            {build.toppings.map((t) => {
              const top = TOPPINGS.find((x) => x.id === t);
              return (
                <li key={t}>
                  <span>{top?.name}</span>
                  <b>{top?.price} kr</b>
                </li>
              );
            })}
            <li className="gf-lines__total">
              <span>I alt</span>
              <b>{total} kr</b>
            </li>
          </ul>

          <Pressable
            tour="pay-confirm"
            className="gf-cta gf-cta--pay"
            sound={false}
            disabled={pay !== "idle"}
            onPress={confirm}
          >
            {pay === "idle" && <span className="gf-cta__solo">Betal {total} kr</span>}
            {pay === "busy" && <i className="gf-spin" />}
            {pay === "done" && (
              <span className="gf-cta__solo gf-paid">
                <CheckIcon />
                Betalt
              </span>
            )}
          </Pressable>
        </div>
      </Sheet>
    </div>
  );
}

/* ═════════════════════════════════ Ordre ══════════════════════════════════ */

const PHASES = ["Modtaget", "Vi skovler dine kugler", "Klar til afhentning"];
const RING = 2 * Math.PI * 86;

function OrderTab() {
  const nav = useNav();
  const shop = useShop();
  const { order } = shop;
  const live = order && order.phase < 3 ? order : null;
  const progress = live ? [0.1, 0.78, 1][live.phase] : 0;

  const again = (b: Build) => {
    shop.loadBuild(b);
    nav.push("builder");
  };

  return (
    <Scroll className="gf-order">
      <h1 className="gf-title gf-title--tab">Din ordre</h1>

      {live ? (
        <section className="gf-ticket" data-phase={live.phase}>
          <div className="gf-ticket__top">
            <span>
              <small>Ordre</small>
              <b>{live.number}</b>
            </span>
            <span className="gf-ticket__time">
              <small>Afhentning</small>
              <b>{live.time}</b>
            </span>
          </div>

          <div className="gf-ring">
            <svg viewBox="0 0 200 200" aria-hidden="true">
              <circle className="gf-ring__track" cx="100" cy="100" r="86" />
              <circle
                className="gf-ring__bar"
                cx="100"
                cy="100"
                r="86"
                strokeDasharray={RING}
                strokeDashoffset={RING * (1 - progress)}
              />
            </svg>
            <span className="gf-ring__art">
              <Tower build={live.build} height={132} still />
            </span>
            {live.phase === 2 && (
              <span className="gf-ring__check" data-tour="order-ready">
                <CheckIcon />
              </span>
            )}
          </div>

          <div className="gf-status">
            <AnimatePresence mode="wait" initial={false}>
              <motion.b
                key={live.phase}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.22 }}
              >
                {PHASES[live.phase]}
              </motion.b>
            </AnimatePresence>
            <small>{describe(live.build)} · Bispensgade 14</small>
          </div>

          <ol className="gf-steps">
            {["Modtaget", "Laves", "Klar"].map((s, i) => (
              <li key={s} data-on={i <= live.phase ? "true" : "false"}>
                <i />
                {s}
              </li>
            ))}
          </ol>

          <span className="gf-ticket__cut" aria-hidden="true" />

          {live.phase === 2 ? (
            <Pressable tour="order-collect" className="gf-cta gf-cta--soft" onPress={shop.collect}>
              <span className="gf-cta__solo">Jeg har hentet den</span>
            </Pressable>
          ) : (
            <p className="gf-ticket__note">Vi giver besked, så snart den er klar.</p>
          )}
        </section>
      ) : (
        <section className="gf-empty">
          <img src={`${IMG}/cone.webp`} alt="" draggable={false} />
          <b>{order ? "Velbekomme, Sofie" : "Ingen ordre lige nu"}</b>
          <small>
            {order ? "Vi ses igen til den næste." : "Byg en is, så står den klar, når du kommer."}
          </small>
          <Pressable
            tour="order-build"
            className="gf-cta gf-cta--inline"
            onPress={() => nav.push("builder")}
          >
            <span className="gf-cta__solo">Byg din is</span>
          </Pressable>
        </section>
      )}

      <h4 className="gf-label">Tidligere</h4>
      <div className="gf-list">
        {order?.phase === 3 && (
          <HistoryRow
            when="I dag"
            build={order.build}
            total={order.total}
            onAgain={again}
            id="now"
          />
        )}
        {HISTORY.map((h) => (
          <HistoryRow
            key={h.id}
            id={h.id}
            when={h.when}
            build={h.build}
            total={h.total}
            onAgain={again}
          />
        ))}
      </div>
    </Scroll>
  );
}

function HistoryRow({
  id,
  when,
  build,
  total,
  onAgain,
}: {
  id: string;
  when: string;
  build: Build;
  total: number;
  onAgain: (b: Build) => void;
}) {
  return (
    <div className="gf-hist">
      <span className="gf-hist__art">
        <Tower build={build} height={54} still />
      </span>
      <span className="gf-hist__text">
        <b>{describe(build)}</b>
        <small>
          {when} · {total} kr
        </small>
      </span>
      <Pressable tour={`again-${id}`} className="gf-pill" onPress={() => onAgain(build)}>
        Bestil igen
      </Pressable>
    </div>
  );
}

/* ═════════════════════════════════ Klub ═══════════════════════════════════ */

const STAMP_TILT = [-8, 6, -4, 9, -6, 5, -9, 4, -7, 6];

function ScoopMark() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d="M7.5 15.5a8.5 8.5 0 1 1 17 0c1.3.3 2 1.2 2 2.2 0 1.300-1.200 2.300-2.700 2.300H8.200c-1.500 0-2.700-1-2.700-2.300 0-1 .7-1.900 2-2.200Z"
        fill="currentColor"
      />
      <path d="M10.500 22h11L16 30.500 10.500 22Z" fill="currentColor" opacity="0.72" />
    </svg>
  );
}

function ClubTab() {
  const { after } = useDemo();
  const shop = useShop();
  const { stamps, pendingStamp, tab, stamp } = shop;
  const [fresh, setFresh] = useState(-1);
  const [code, setCode] = useState(false);
  const left = 10 - stamps;

  // The stamp is pressed while the member is looking at the card.
  useEffect(() => {
    if (tab !== "club" || !pendingStamp) return;
    return after(700, () => {
      setFresh(stamps);
      stamp();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, pendingStamp]);

  return (
    <Scroll className="gf-club">
      <h1 className="gf-title gf-title--tab">Guf-klubben</h1>

      <section className="gf-loyal" data-hit={fresh >= 0 ? "true" : "false"}>
        <div className="gf-loyal__head">
          <span>
            <small>Klippekort</small>
            <b>Sofie Lund</b>
          </span>
          <span className="gf-loyal__count">
            <Count value={stamps} />
            <i>/10</i>
          </span>
        </div>
        <div className="gf-stamps">
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} className="gf-stampslot" data-gift={i === 9 ? "true" : "false"}>
              {i === 9 && i >= stamps && <GiftIcon />}
              {i < stamps && (
                <span
                  className="gf-stamp"
                  data-fresh={i === fresh ? "true" : "false"}
                  data-tour={i === fresh ? "stamp-done" : undefined}
                  style={{ ["--tilt" as string]: `${STAMP_TILT[i]}deg` }}
                >
                  <ScoopMark />
                </span>
              )}
              {i === fresh && <i className="gf-stamp__ring" />}
            </span>
          ))}
        </div>
        <p className="gf-loyal__foot">
          {left === 0
            ? "Din næste kugle er gratis"
            : `${left} ${left === 1 ? "stempel" : "stempler"} til en gratis kugle`}
        </p>
      </section>

      <Pressable tour="club-code" className="gf-codebtn" onPress={() => setCode(true)}>
        <QrIcon />
        Vis medlemskode
      </Pressable>

      <h4 className="gf-label">Dine fordele</h4>
      <div className="gf-list">
        <div className="gf-perk">
          <span className="gf-perk__icon">
            <GiftIcon />
          </span>
          <span>
            <b>Gratis kugle</b>
            <small>Ved 10 stempler</small>
          </span>
          <em>{stamps}/10</em>
        </div>
        <div className="gf-perk">
          <span className="gf-perk__icon" data-tone="2">
            <CakeIcon />
          </span>
          <span>
            <b>Fødselsdagsis</b>
            <small>Venter på dig 14. marts</small>
          </span>
        </div>
        <div className="gf-perk">
          <span className="gf-perk__icon" data-tone="3">
            <ClockIcon />
          </span>
          <span>
            <b>Dobbelt stempel</b>
            <small>Hver onsdag før kl. 15</small>
          </span>
        </div>
      </div>

      <Sheet open={code} onClose={() => setCode(false)}>
        <div className="gf-sheet gf-code">
          <div className="gf-sheet__head">
            <h3>Medlemskode</h3>
            <Pressable
              className="gf-x"
              feedback="dim"
              aria-label="Luk"
              onPress={() => setCode(false)}
            >
              <CloseIcon />
            </Pressable>
          </div>
          <MemberCode />
          <b>GK 4471 208</b>
          <small>Vis koden ved disken, når du betaler i butikken</small>
        </div>
      </Sheet>
    </Scroll>
  );
}

/** A drawn matrix code: finder corners and a fixed pattern, not a real code. */
function MemberCode() {
  const N = 21;
  const cells = useMemo(() => {
    let s = 4471;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    const finder = (r: number, c: number) => {
      const inBox = (r0: number, c0: number) => r >= r0 && r < r0 + 7 && c >= c0 && c < c0 + 7;
      const ring = (r0: number, c0: number) => {
        const dr = r - r0;
        const dc = c - c0;
        const edge = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const core = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        return edge || core;
      };
      for (const [r0, c0] of [
        [0, 0],
        [0, N - 7],
        [N - 7, 0],
      ]) {
        if (inBox(r0, c0)) return ring(r0, c0);
        if (r >= r0 - 1 && r <= r0 + 7 && c >= c0 - 1 && c <= c0 + 7) return false;
      }
      return null;
    };
    const out: boolean[] = [];
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++) {
        const f = finder(r, c);
        const v = rnd() > 0.52;
        out.push(f ?? v);
      }
    return out;
  }, []);
  return (
    <div className="gf-matrix" aria-hidden="true">
      {cells.map((on, i) => (
        <i key={i} data-on={on ? "true" : "false"} />
      ))}
    </div>
  );
}

/* ══════════════════════════════════ Mig ═══════════════════════════════════ */

function Toggle({ on, onChange, tour }: { on: boolean; onChange: () => void; tour: string }) {
  return (
    <Pressable
      tour={tour}
      className="gf-switch"
      feedback="none"
      sound="tick"
      role="switch"
      aria-checked={on}
      data-on={on ? "true" : "false"}
      onPress={onChange}
    >
      <i />
    </Pressable>
  );
}

function MeTab() {
  const shop = useShop();
  const [notif, setNotif] = useState({ ready: true, daily: true, offers: false });
  const [avoid, setAvoid] = useState<string[]>([]);
  const rows: [keyof typeof notif, string, string][] = [
    ["ready", "Ordren er klar", "Når din is står ved disken"],
    ["daily", "Dagens smage", "Hver morgen kl. 10"],
    ["offers", "Tilbud fra klubben", "Højst en gang om ugen"],
  ];
  return (
    <Scroll className="gf-me">
      <div className="gf-profile">
        <span className="gf-avatar">SL</span>
        <span>
          <b>Sofie Lund</b>
          <small>Medlem siden maj 2025</small>
        </span>
      </div>

      <h4 className="gf-label">Betaling</h4>
      <div className="gf-list">
        <Pressable
          tour="me-card"
          className="gf-setting"
          feedback="dim"
          sound="tick"
          onPress={shop.swapCard}
        >
          <span
            className="gf-plastic gf-plastic--sm"
            data-alt={shop.card === "8830" ? "true" : "false"}
          >
            <i />
          </span>
          <span className="gf-setting__text">
            <b>Betalingskort</b>
            <small>•••• {shop.card}</small>
          </span>
          <span className="gf-link">Skift</span>
        </Pressable>
      </div>

      <h4 className="gf-label">Notifikationer</h4>
      <div className="gf-list">
        {rows.map(([key, title, sub]) => (
          <div key={key} className="gf-setting">
            <span className="gf-setting__text">
              <b>{title}</b>
              <small>{sub}</small>
            </span>
            <Toggle
              tour={`notif-${key}`}
              on={notif[key]}
              onChange={() => setNotif((n) => ({ ...n, [key]: !n[key] }))}
            />
          </div>
        ))}
      </div>

      <h4 className="gf-label">Jeg undgår</h4>
      <div className="gf-avoid">
        {["Nødder", "Gluten", "Laktose", "Æg", "Lakrids"].map((a) => (
          <Pressable
            key={a}
            tour={`avoid-${a}`}
            className="gf-chip gf-chip--sm"
            sound="tick"
            data-on={avoid.includes(a) ? "true" : "false"}
            onPress={() =>
              setAvoid((list) => (list.includes(a) ? list.filter((x) => x !== a) : [...list, a]))
            }
          >
            {a}
          </Pressable>
        ))}
      </div>

      <h4 className="gf-label">Din butik</h4>
      <div className="gf-list">
        <div className="gf-setting">
          <span className="gf-setting__text">
            <b>Bispensgade 14</b>
            <small>9000 Aalborg · åbent til 21</small>
          </span>
          <ChevronIcon className="gf-chev" />
        </div>
      </div>
    </Scroll>
  );
}

/* ════════════════════════════════ app shell ═══════════════════════════════ */

function MainScreen() {
  const shop = useShop();
  const { tab, order, pendingStamp } = shop;
  return (
    <div className="gf-screen">
      <div className="gf-tab" hidden={tab !== "today"}>
        <TodayTab />
      </div>
      <div className="gf-tab" hidden={tab !== "order"}>
        <OrderTab />
      </div>
      <div className="gf-tab" hidden={tab !== "club"}>
        <ClubTab />
      </div>
      <div className="gf-tab" hidden={tab !== "me"}>
        <MeTab />
      </div>
      <Tabs
        value={tab}
        onChange={shop.setTab}
        items={[
          { id: "today", label: "I dag", icon: IcecreamIcon },
          {
            id: "order",
            label: "Ordre",
            icon: ReceiptIcon,
            badge: order && order.phase < 3 && tab !== "order" ? 1 : undefined,
          },
          { id: "club", label: "Klub", icon: LoyaltyIcon, badge: pendingStamp ? 1 : undefined },
          { id: "me", label: "Mig", icon: PersonIcon },
        ]}
      />
      <HomeIndicator />
    </div>
  );
}

const PRELOAD = [...FLAVOURS.map((f) => f.id), "cone", "cup", "guf", "floedebolle"];

function App() {
  useEffect(() => {
    PRELOAD.forEach((name) => {
      const img = new Image();
      img.src = `${IMG}/${name}.webp`;
    });
  }, []);
  return (
    <MotionConfig reducedMotion="user">
      <ShopProvider>
        <StatusBar time="12:08" />
        <Stack
          initial="main"
          screens={{ main: MainScreen, builder: BuilderScreen, checkout: CheckoutScreen }}
        />
      </ShopProvider>
    </MotionConfig>
  );
}

/* ═════════════════════════════════ the tour ═══════════════════════════════ */

/* Chapters open on the tap that starts them, so jumping to one shows its
   first move live: the first scoop dropping, the payment going through. */
const tour: TourStep[] = [
  { do: "chapter", id: "flavours" },
  { do: "wait", ms: 1700 },
  { do: "tap", target: "chip-sorbet" },
  { do: "wait", ms: 1300 },
  { do: "tap", target: "chip-idag" },
  { do: "wait", ms: 700 },
  { do: "scroll", target: "flavour-koldskaal", align: "end" },
  { do: "wait", ms: 1300 },

  { do: "chapter", id: "build" },
  { do: "tap", target: "flavour-pistacie" },
  { do: "wait", ms: 1700 },
  { do: "tap", target: "pick-hindbaer" },
  { do: "wait", ms: 1250 },
  { do: "tap", target: "pick-citron" },
  { do: "wait", ms: 1350 },
  { do: "tap", target: "topping-guf" },
  { do: "wait", ms: 1150 },
  { do: "tap", target: "topping-krymmel" },
  { do: "wait", ms: 1500 },

  { do: "chapter", id: "collect" },
  { do: "tap", target: "build-next" },
  { do: "wait", ms: 1200 },
  { do: "tap", target: "slot-1230" },
  { do: "wait", ms: 600 },
  { do: "tap", target: "pay-open" },
  { do: "wait", ms: 1500 },

  { do: "chapter", id: "order" },
  { do: "tap", target: "pay-confirm" },
  { do: "waitFor", target: "order-ready", timeout: 12000 },
  { do: "wait", ms: 3000 },

  { do: "chapter", id: "club" },
  { do: "tap", target: "tab-club" },
  { do: "waitFor", target: "stamp-done" },
  { do: "wait", ms: 4600 },
];

export const demo: DemoModule = {
  App,
  tour,
  sounds: {
    plop: "/apps/guf-kugler/sfx/plop.mp3",
    stamp: "/apps/guf-kugler/sfx/stamp.mp3",
    crunch: "/apps/guf-kugler/sfx/crunch.mp3",
    notify: "/apps/guf-kugler/sfx/ready.mp3",
  },
};
