/** Menu, prices and layout numbers for the Guf & Kugler demo. */

export type FlavourId =
  | "hindbaer"
  | "pistacie"
  | "citron"
  | "vanilje"
  | "chokolade"
  | "karamel"
  | "jordbaer"
  | "koldskaal";

export type Flavour = {
  id: FlavourId;
  name: string;
  note: string;
  /** Tile colour behind the scoop. */
  tint: string;
  sorbet?: boolean;
  vegan?: boolean;
  left?: number;
  soldOut?: boolean;
  /** Height / width of the cut-out image. */
  ratio: number;
};

export const IMG = "/apps/guf-kugler/img";

export const FLAVOURS: Flavour[] = [
  {
    id: "hindbaer",
    name: "Hindbær & lakrids",
    note: "Rørt i morges",
    tint: "#fbdbe4",
    ratio: 0.9725,
  },
  {
    id: "pistacie",
    name: "Pistacie",
    note: "Sicilianske nødder",
    tint: "#e6eecd",
    ratio: 0.9525,
  },
  {
    id: "citron",
    name: "Citron & basilikum",
    note: "Sorbet",
    tint: "#fbf2bf",
    sorbet: true,
    vegan: true,
    left: 4,
    ratio: 0.99,
  },
  {
    id: "vanilje",
    name: "Vanilje",
    note: "Ægte Madagaskar-vanilje",
    tint: "#f8edd6",
    ratio: 0.9675,
  },
  {
    id: "chokolade",
    name: "Mørk chokolade",
    note: "70 % kakao",
    tint: "#ead8cc",
    vegan: true,
    ratio: 0.995,
  },
  {
    id: "karamel",
    name: "Saltkaramel",
    note: "Havsalt fra Læsø",
    tint: "#f9e2c3",
    ratio: 1.015,
  },
  {
    id: "jordbaer",
    name: "Jordbær",
    note: "Sorbet på danske bær",
    tint: "#fcd8d5",
    sorbet: true,
    vegan: true,
    ratio: 0.9925,
  },
  {
    id: "koldskaal",
    name: "Koldskål",
    note: "Med kammerjunker",
    tint: "#f4efdd",
    soldOut: true,
    ratio: 0.99,
  },
];

export const flavour = (id: FlavourId) => FLAVOURS.find((f) => f.id === id) as Flavour;

/** Price by number of scoops, the way a Danish parlour prices. */
export const SCOOP_PRICE = [0, 32, 46, 58];
export const MAX_SCOOPS = 3;

export type ToppingId = "guf" | "krymmel" | "bolle";
export const TOPPINGS: { id: ToppingId; name: string; price: number }[] = [
  { id: "guf", name: "Guf", price: 6 },
  { id: "krymmel", name: "Krymmel", price: 4 },
  { id: "bolle", name: "Flødebolle", price: 9 },
];

export type Base = "cone" | "cup";
export type Scoop = { key: number; id: FlavourId };
export type Build = { base: Base; scoops: Scoop[]; toppings: ToppingId[] };

export const EMPTY_BUILD: Build = { base: "cone", scoops: [], toppings: [] };

export const priceOf = (b: Build) =>
  SCOOP_PRICE[b.scoops.length] +
  b.toppings.reduce((sum, id) => sum + (TOPPINGS.find((t) => t.id === id)?.price ?? 0), 0);

export const describe = (b: Build) => {
  const n = b.scoops.length;
  return `${b.base === "cone" ? "Vaffel" : "Bæger"} med ${n} ${n === 1 ? "kugle" : "kugler"}`;
};

export type Slot = { id: string; time: string; state?: "full" | "few" };
export const SLOTS: Slot[] = [
  { id: "1215", time: "12:15", state: "full" },
  { id: "1230", time: "12:30" },
  { id: "1245", time: "12:45", state: "few" },
  { id: "1300", time: "13:00" },
  { id: "1315", time: "13:15", state: "full" },
  { id: "1330", time: "13:30" },
];

export const HISTORY: { id: string; when: string; build: Build; total: number }[] = [
  {
    id: "h1",
    when: "Lørdag",
    build: {
      base: "cup",
      scoops: [
        { key: -1, id: "karamel" },
        { key: -2, id: "vanilje" },
      ],
      toppings: [],
    },
    total: 46,
  },
  {
    id: "h2",
    when: "3. december",
    build: {
      base: "cone",
      scoops: [
        { key: -3, id: "chokolade" },
        { key: -4, id: "hindbaer" },
      ],
      toppings: ["guf"],
    },
    total: 52,
  },
];
