/** Static data for the Nordkaj demo: places, parcel kinds, prices, history. */

/** A point in kilometres east and north of Aalborg city centre. */
export type Km = [number, number];

export type Kind = "kuvert" | "kasse" | "palle";

export const KINDS: Record<
  Kind,
  { one: string; many: string; size: string; weight: string; base: number; perKm: number; extra: number }
> = {
  kuvert: {
    one: "kuvert",
    many: "kuverter",
    size: "Op til C4",
    weight: "2 kg",
    base: 69,
    perKm: 2.2,
    extra: 5,
  },
  kasse: {
    one: "kasse",
    many: "kasser",
    size: "60 × 40 × 40 cm",
    weight: "30 kg",
    base: 120,
    perKm: 4.5,
    extra: 12,
  },
  palle: {
    one: "palle",
    many: "paller",
    size: "120 × 80 cm",
    weight: "600 kg",
    base: 390,
    perKm: 6,
    extra: 180,
  },
};

export const KIND_ORDER: Kind[] = ["kuvert", "kasse", "palle"];

export const amount = (kind: Kind, count: number) =>
  `${count} ${count === 1 ? KINDS[kind].one : KINDS[kind].many}`;

export type Place = {
  id: string;
  name: string;
  street: string;
  zip: string;
  city: string;
  km: number;
  /** Driving time in minutes. */
  mins: number;
  signer: string;
  photo: string;
  /** The way there from the pickup, as map points. */
  route: Km[];
};

/** Boulevarden, over Limfjordsbroen and out through Nørresundby. */
const OUT: Km[] = [
  [0.12, -0.5],
  [0.1, -0.15],
  [0, 0.2],
  [0, 1.0],
  [0.25, 1.7],
];
const HJORRINGVEJ: Km[] = [
  [1.4, 3.6],
  [2.9, 6.6],
  [3.9, 10.2],
];

export const E39: Km[] = [
  [4.8, 5],
  [4.3, 8],
  [3.9, 10.2],
  [3.4, 14],
  [2.9, 19],
  [3, 24.5],
  [3.9, 32],
  [4.6, 40],
  [5.4, 45],
  [5, 52],
  [2.8, 59.5],
];
export const E45N: Km[] = [
  [4.8, 5],
  [7, 7.6],
  [10, 10],
  [16, 15],
  [22, 22],
  [28, 28],
  [33.2, 31.5],
  [35.3, 38],
  [36.6, 42.6],
];

export const PICKUP = {
  name: "Blomsterværkstedet",
  street: "Boulevarden 9",
  zip: "9000",
  city: "Aalborg",
};

export const PLACES: Place[] = [
  {
    id: "hjorring",
    name: "Vendelbo Blomster",
    street: "Østergade 30",
    zip: "9800",
    city: "Hjørring",
    km: 51,
    mins: 50,
    signer: "Mette Krogh",
    photo: "/apps/nordkaj/pod.webp",
    route: [
      ...OUT,
      ...HJORRINGVEJ,
      ...E39.slice(3, 8),
      [5.2, 43.7],
      [4.7, 45.2],
      [4.1, 45.55],
      [3.7, 45.75],
    ],
  },
  {
    id: "ostaalborg",
    name: "Atelier Nord",
    street: "Østerbro 42",
    zip: "9000",
    city: "Aalborg",
    km: 4,
    mins: 9,
    signer: "Louise Bach",
    photo: "/apps/nordkaj/pod-kontor.webp",
    route: [
      [0.12, -0.5],
      [0.5, -0.52],
      [1.3, -0.72],
      [2.2, -0.9],
      [3.0, -1.3],
      [3.6, -1.6],
    ],
  },
  {
    id: "norresundby",
    name: "Sundby Bogtryk",
    street: "Østergade 8",
    zip: "9400",
    city: "Nørresundby",
    km: 3,
    mins: 8,
    signer: "Anders Holm",
    photo: "/apps/nordkaj/pod-kontor.webp",
    route: [...OUT, [0.8, 1.82], [1.6, 1.9]],
  },
  {
    id: "frederikshavn",
    name: "Havnens Plantecenter",
    street: "Havnepladsen 14",
    zip: "9900",
    city: "Frederikshavn",
    km: 64,
    mins: 56,
    signer: "Søren Friis",
    photo: "/apps/nordkaj/pod-palle.webp",
    route: [
      ...OUT,
      [1.5, 3.3],
      [3.3, 4.9],
      [5.2, 6.1],
      ...E45N.slice(1),
      [36.9, 43.2],
      [37.3, 43.5],
    ],
  },
  {
    id: "bronderslev",
    name: "Kontorhuset Algade",
    street: "Algade 21",
    zip: "9700",
    city: "Brønderslev",
    km: 27,
    mins: 28,
    signer: "Camilla Vestergaard",
    photo: "/apps/nordkaj/pod-kontor.webp",
    route: [...OUT, ...HJORRINGVEJ, [3.4, 14], [2.9, 19], [3.0, 23.4], [2.4, 24.5], [1.4, 24.6]],
  },
];

export const findPlace = (id: string) => PLACES.find((p) => p.id === id) ?? PLACES[0];

export type Slot = {
  id: string;
  day: string;
  time: string;
  deliver: string;
  tag?: string;
  mod: number;
  /** Minutes after midnight the van leaves the pickup. */
  depart: number;
};

export const SLOTS: Slot[] = [
  { id: "w0", day: "I dag", time: "13–15", deliver: "Fremme inden 16.30", tag: "Hurtigst", mod: 60, depart: 13 * 60 + 12 },
  { id: "w1", day: "I dag", time: "15–17", deliver: "Fremme inden 18.30", mod: 0, depart: 15 * 60 + 6 },
  { id: "w2", day: "I morgen", time: "8–10", deliver: "Fremme inden 12.00", tag: "Billigst", mod: -70, depart: 8 * 60 + 14 },
];

export const basePrice = (kind: Kind, count: number, km: number) => {
  const k = KINDS[kind];
  return Math.round((k.base + km * k.perKm + (count - 1) * k.extra) / 5) * 5;
};

export const kr = (n: number) => n.toLocaleString("da-DK");
export const kr2 = (n: number) =>
  n.toLocaleString("da-DK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 13 * 60 + 12 -> "13.12", the way Danish writes a time of day. */
export const clock = (mins: number) => {
  const m = ((Math.round(mins) % 1440) + 1440) % 1440;
  return `${Math.floor(m / 60)}.${String(m % 60).padStart(2, "0")}`;
};

export type Shipment = {
  id: string;
  place: Place;
  kind: Kind;
  count: number;
  price: number;
  /** Shown in lists: "I dag", "11. dec." */
  date: string;
  status: "planned" | "active" | "delivered";
  slot: string;
  pickedAt: string;
  deliveredAt: string;
};

export const HISTORY: Shipment[] = [
  {
    id: "NK-48190",
    place: findPlace("norresundby"),
    kind: "kasse",
    count: 4,
    price: 100,
    date: "I morgen",
    status: "planned",
    slot: "I morgen 8–10",
    pickedAt: "",
    deliveredAt: "",
  },
  {
    id: "NK-48102",
    place: findPlace("frederikshavn"),
    kind: "palle",
    count: 1,
    price: 775,
    date: "11. dec.",
    status: "delivered",
    slot: "11. dec. 9–11",
    pickedAt: "9.24",
    deliveredAt: "10.41",
  },
  {
    id: "NK-48057",
    place: findPlace("hjorring"),
    kind: "kasse",
    count: 8,
    price: 435,
    date: "9. dec.",
    status: "delivered",
    slot: "9. dec. 13–15",
    pickedAt: "13.05",
    deliveredAt: "13.58",
  },
  {
    id: "NK-47983",
    place: findPlace("bronderslev"),
    kind: "kasse",
    count: 2,
    price: 255,
    date: "4. dec.",
    status: "delivered",
    slot: "4. dec. 10–12",
    pickedAt: "10.18",
    deliveredAt: "10.49",
  },
  {
    id: "NK-47911",
    place: findPlace("ostaalborg"),
    kind: "kuvert",
    count: 1,
    price: 80,
    date: "2. dec.",
    status: "delivered",
    slot: "2. dec. 15–17",
    pickedAt: "15.11",
    deliveredAt: "15.22",
  },
];

export const DRIVER = { name: "Jonas", full: "Jonas Lund", van: "Hvid varevogn", plate: "DK 48 213" };

export const INVOICES = [
  { id: "F-2026-1184", month: "November", count: 17, total: 7480 },
  { id: "F-2026-1071", month: "Oktober", count: 14, total: 6115 },
  { id: "F-2026-0962", month: "September", count: 11, total: 4890 },
];
