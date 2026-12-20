import HomeIcon from "@material-symbols/svg-400/outlined/home-fill.svg?react";
import CasesIcon from "@material-symbols/svg-400/outlined/assignment.svg?react";
import ChatIcon from "@material-symbols/svg-400/outlined/chat_bubble.svg?react";
import PersonIcon from "@material-symbols/svg-400/outlined/person.svg?react";
import { HomeIndicator, StatusBar } from "../../ios";
import { Stack, Tabs, type DemoModule, type TourStep } from "../../kit";
import {
  CallSheet,
  CaseScreen,
  CasesScreen,
  HomeScreen,
  MessagesScreen,
  PastScreen,
  ProfileScreen,
  QuoteScreen,
  Receipt,
  ReportScreen,
  ServiceScreen,
  SlotScreen,
} from "./screens";
import { StoreProvider, useStore } from "./store";
import "./styles.css";

/**
 * Aalborg El-service: the customer's side of an electrician's day.
 * Report a fault, get a time, follow the van, approve the price, keep the
 * paperwork. One case runs through the whole app (see store.tsx).
 */

const FLOW = {
  case: CaseScreen,
  quote: QuoteScreen,
  service: ServiceScreen,
  past: PastScreen,
};

function Shell() {
  const { tab, setTab, clock, unread } = useStore();
  return (
    <>
      <StatusBar time={clock} />
      {/* Every tab stays mounted, so each keeps its place. */}
      <div className="es-tab" hidden={tab !== "hjem"}>
        <Stack
          initial="home"
          screens={{ home: HomeScreen, report: ReportScreen, slot: SlotScreen, ...FLOW }}
        />
      </div>
      <div className="es-tab" hidden={tab !== "sager"}>
        <Stack initial="cases" screens={{ cases: CasesScreen, ...FLOW }} />
      </div>
      <div className="es-tab" hidden={tab !== "beskeder"}>
        <MessagesScreen />
      </div>
      <div className="es-tab" hidden={tab !== "profil"}>
        <ProfileScreen />
      </div>
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { id: "hjem", label: "Hjem", icon: HomeIcon },
          { id: "sager", label: "Sager", icon: CasesIcon },
          { id: "beskeder", label: "Beskeder", icon: ChatIcon, badge: unread || undefined },
          { id: "profil", label: "Profil", icon: PersonIcon },
        ]}
      />
      <HomeIndicator />
      <Receipt />
      <CallSheet />
    </>
  );
}

const App = () => (
  <StoreProvider>
    <Shell />
  </StoreProvider>
);

const tour: TourStep[] = [
  { do: "chapter", id: "report" },
  { do: "wait", ms: 1300 },
  { do: "tap", target: "new-report" },
  { do: "wait", ms: 500 },
  { do: "tap", target: "cat-sikring" },
  { do: "type", target: "desc", text: "Køkkenet går ud, når opvaskeren starter." },
  { do: "wait", ms: 300 },
  { do: "tap", target: "add-photo" },
  { do: "wait", ms: 950 },
  { do: "tap", target: "shutter" },
  { do: "waitFor", target: "photo-0" },
  { do: "wait", ms: 850 },
  { do: "tap", target: "report-next" },

  { do: "chapter", id: "slot" },
  { do: "wait", ms: 800 },
  { do: "tap", target: "urg-idag" },
  { do: "wait", ms: 650 },
  { do: "tap", target: "win-10" },
  { do: "wait", ms: 350 },
  { do: "tap", target: "book" },
  { do: "waitFor", target: "follow" },
  { do: "wait", ms: 1900 },

  { do: "chapter", id: "onway" },
  { do: "tap", target: "follow" },
  { do: "waitFor", target: "quote-open", timeout: 15000 },
  { do: "wait", ms: 1100 },

  { do: "chapter", id: "quote" },
  { do: "tap", target: "quote-open" },
  { do: "wait", ms: 1900 },
  { do: "tap", target: "approve", hold: 1500 },
  { do: "waitFor", target: "work" },
  { do: "wait", ms: 900 },

  { do: "chapter", id: "report-done" },
  { do: "waitFor", target: "report-open", timeout: 9000 },
  { do: "wait", ms: 1000 },
  { do: "tap", target: "report-open" },
  { do: "wait", ms: 1000 },
  { do: "set", target: "compare", from: 0.5, to: 0.86, over: 800 },
  { do: "set", target: "compare", from: 0.86, to: 0.14, over: 1500 },
  { do: "wait", ms: 700 },
  { do: "tap", target: "star-5" },
  { do: "wait", ms: 3800 },
];

export const demo: DemoModule = {
  App,
  tour,
  sounds: {
    shutter: "/apps/el-service/sfx/shutter.mp3",
    clack: "/apps/el-service/sfx/clack.mp3",
  },
};
