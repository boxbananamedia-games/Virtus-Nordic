import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useDemo } from "../../kit";

/**
 * The one service case the app revolves around, and everything that changes
 * with it: the status bar clock, the message thread, the tab badge.
 *
 * Every step of the case is scheduled with the kit's `after`, from here and
 * never from a screen, so the case keeps moving whichever screen is open and
 * the tour can collapse it when it jumps to a chapter.
 */

export type Stage = "received" | "planned" | "onway" | "arrived" | "quote" | "approved" | "done";

export const STAGES: Stage[] = [
  "received",
  "planned",
  "onway",
  "arrived",
  "quote",
  "approved",
  "done",
];
export const reached = (stage: Stage, at: Stage) => STAGES.indexOf(stage) >= STAGES.indexOf(at);

export type Urgency = "akut" | "idag" | "uge";

export type Draft = {
  category: string;
  description: string;
  photos: number;
  urgency: Urgency;
  /** "I dag", "Torsdag" … */
  day: string;
  /** "10:00–12:00" or "Hurtigst muligt". */
  window: string;
  /** Hour the visit starts; drives every timestamp of the case. */
  hour: number;
};

export type Case = Draft & {
  no: string;
  stage: Stage;
  times: Record<Stage, string>;
  /** performance.now() when the van set off; -1 when it never drove live. */
  droveAt: number;
  workAt: number;
  rating: number;
  pdf: "idle" | "loading" | "done";
};

export type Message = { id: number; from: "me" | "kontor" | "jonas"; text: string; time: string };

export const DRIVE_MS = 4400;
export const WORK_MS = 3300;

const pad = (n: number) => String(n).padStart(2, "0");
const hm = (h: number, m: number) => `${pad(h + Math.floor(m / 60))}:${pad(m % 60)}`;

function schedule(d: Draft): Record<Stage, string> {
  if (d.urgency === "akut") {
    return {
      received: "09:41",
      planned: "09:42",
      onway: "09:44",
      arrived: "10:02",
      quote: "10:14",
      approved: "10:16",
      done: "11:05",
    };
  }
  return {
    received: "09:41",
    planned: "09:42",
    onway: hm(d.hour, 4),
    arrived: hm(d.hour, 18),
    quote: hm(d.hour, 31),
    approved: hm(d.hour, 33),
    done: hm(d.hour + 1, 38),
  };
}

type Tab = "hjem" | "sager" | "beskeder" | "profil";

type Store = {
  tab: Tab;
  setTab: (t: Tab) => void;
  job: Case | null;
  /** The booking was just confirmed and the receipt is on screen. */
  receipt: boolean;
  clock: string;
  messages: Message[];
  unread: number;
  typing: boolean;
  create: (d: Draft) => void;
  /** Dismiss the receipt; the case starts moving from here. */
  follow: () => void;
  approve: () => void;
  rate: (n: number) => void;
  downloadPdf: () => void;
  send: (text: string) => void;
  calling: boolean;
  setCalling: (on: boolean) => void;
};

const Ctx = createContext<Store | null>(null);
export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
};

const SEED: Message[] = [
  {
    id: 1,
    from: "kontor",
    text: "Hej Mette. Fakturaen for den nye stikkontakt i køkkenet er sendt til din e-mail.",
    time: "12. okt.",
  },
  { id: 2, from: "me", text: "Tak for hurtig hjælp!", time: "12. okt." },
];

export function StoreProvider({ children }: { children: ReactNode }) {
  const { after, notify, play, instant } = useDemo();
  const [tab, setTabState] = useState<Tab>("hjem");
  const [job, setJobState] = useState<Case | null>(null);
  const jobRef = useRef<Case | null>(null);
  const setJob = useCallback((next: Case | null | ((c: Case | null) => Case | null)) => {
    jobRef.current = typeof next === "function" ? next(jobRef.current) : next;
    setJobState(jobRef.current);
  }, []);
  const [receipt, setReceipt] = useState(false);
  const [messages, setMessages] = useState<Message[]>(SEED);
  const [unread, setUnread] = useState(0);
  const [typing, setTyping] = useState(false);
  const [calling, setCalling] = useState(false);

  /* A new report replaces the running case; its timers must then do nothing. */
  const gen = useRef(0);
  const tracked = useRef(false);
  const tabRef = useRef<Tab>("hjem");
  const msgId = useRef(10);

  const setTab = useCallback((t: Tab) => {
    tabRef.current = t;
    setTabState(t);
    if (t === "beskeder") setUnread(0);
  }, []);

  const post = useCallback((from: Message["from"], text: string, time: string) => {
    msgId.current += 1;
    const id = msgId.current;
    setMessages((list) => [...list, { id, from, text, time }]);
    if (from !== "me" && tabRef.current !== "beskeder") setUnread((n) => n + 1);
  }, []);

  const create = useCallback(
    (d: Draft) => {
      gen.current += 1;
      tracked.current = false;
      const times = schedule(d);
      setJob({
        ...d,
        no: "4821",
        stage: "received",
        times,
        droveAt: -1,
        workAt: -1,
        rating: 0,
        pdf: "idle",
      });
      setReceipt(true);
      play("success");
      post(
        "kontor",
        "Vi har modtaget din sag 4821 og finder en elektriker til dig.",
        times.received,
      );
    },
    [play, post, setJob],
  );

  const follow = useCallback(() => {
    setReceipt(false);
    if (tracked.current) return;
    tracked.current = true;
    const g = gen.current;
    const step = (ms: number, stage: Stage, fn?: (c: Case) => void) =>
      after(ms, () => {
        if (gen.current !== g) return;
        setJob((c) => {
          if (!c) return c;
          return {
            ...c,
            stage,
            droveAt: stage === "onway" ? (instant() ? -1 : performance.now()) : c.droveAt,
          };
        });
        if (jobRef.current) fn?.(jobRef.current);
      });

    step(800, "planned", () => play("tick"));
    step(2100, "onway", (c) => {
      notify({ title: "Elektriker på vej", body: "Jonas er hos dig om ca. 14 min." });
      post("jonas", "Hej Mette, jeg er på vej. Jeg ringer på, når jeg er der.", c.times.onway);
    });
    step(2100 + DRIVE_MS, "arrived", () => play("pop"));
    step(2100 + DRIVE_MS + 1500, "quote", () => play("notify", { volume: 0.5 }));
  }, [after, instant, notify, play, post, setJob]);

  const approve = useCallback(() => {
    const g = gen.current;
    setJob((c) =>
      c && c.stage === "quote"
        ? { ...c, stage: "approved", workAt: instant() ? -1 : performance.now() }
        : c,
    );
    after(1100 + WORK_MS, () => {
      if (gen.current !== g) return;
      setJob((c) => (c ? { ...c, stage: "done" } : c));
      play("success", { volume: 0.8 });
    });
  }, [after, instant, play, setJob]);

  const rate = useCallback((n: number) => setJob((c) => (c ? { ...c, rating: n } : c)), [setJob]);

  const downloadPdf = useCallback(() => {
    setJob((c) => (c && c.pdf === "idle" ? { ...c, pdf: "loading" } : c));
    after(1300, () => {
      setJob((c) => (c ? { ...c, pdf: "done" } : c));
      play("pop");
    });
  }, [after, play, setJob]);

  const send = useCallback(
    (text: string) => {
      post("me", text, "nu");
      play("swoosh", { volume: 0.6 });
      after(900, () => setTyping(true));
      after(2600, () => {
        setTyping(false);
        post("kontor", "Tak for din besked. Vi vender tilbage inden for få minutter.", "nu");
        play("pop", { volume: 0.6 });
      });
    },
    [after, play, post],
  );

  const clock = useMemo(() => {
    const t = job ? job.times[job.stage] : "09:41";
    return t.replace(/^0/, "");
  }, [job]);

  const value = useMemo<Store>(
    () => ({
      tab,
      setTab,
      job,
      receipt,
      clock,
      messages,
      unread,
      typing,
      create,
      follow,
      approve,
      rate,
      downloadPdf,
      send,
      calling,
      setCalling,
    }),
    [
      tab,
      setTab,
      job,
      receipt,
      clock,
      messages,
      unread,
      typing,
      create,
      follow,
      approve,
      rate,
      downloadPdf,
      send,
      calling,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/* ───────────────────────────── the quote ───────────────────────────────── */

export const QUOTE_LINES = [
  { label: "Udkald og fejlsøgning", note: "30 min", price: 595 },
  { label: "Automatsikring 16 A", note: "Gruppe 4, køkken", price: 189 },
  { label: "Udskiftning og montering", note: "45 min", price: 520 },
  { label: "HPFI-test og måling", note: "Dokumenteret", price: 244 },
];
export const QUOTE_NET = QUOTE_LINES.reduce((sum, l) => sum + l.price, 0);
export const QUOTE_VAT = Math.round(QUOTE_NET * 0.25);
export const QUOTE_TOTAL = QUOTE_NET + QUOTE_VAT;

export const kr = (n: number) =>
  n.toLocaleString("da-DK", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
