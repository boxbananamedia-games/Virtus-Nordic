import { createFileRoute } from "@tanstack/react-router";
import { findApplication } from "../lib/applications";

/**
 * /plate?screen=<id> — one concept's screen, alone, at its native 390x844.
 *
 * A tooling route, not a page: art-source/bake.mjs screenshots it to produce
 * the screen textures the hero's 3D phones wear (public/lab-textures/). It is
 * all that remains of the old /lab/orbit prototype bench. Not linked from
 * anywhere and marked noindex.
 */
export const Route = createFileRoute("/plate")({
  validateSearch: (raw: Record<string, unknown>): { screen?: string } =>
    typeof raw.screen === "string" ? { screen: raw.screen } : {},
  head: () => ({ meta: [{ name: "robots", content: "noindex" }] }),
  component: Plate,
});

function Plate() {
  const { screen } = Route.useSearch();
  const app = findApplication(screen ?? "");
  return (
    <div
      id="ol-screen-plate"
      style={{
        // Pinned above the site's fixed nav, which otherwise bakes its logo
        // and language switcher straight into the top of every texture.
        position: "fixed",
        top: 0,
        left: 0,
        zIndex: 99999,
        width: 390,
        height: 844,
        overflow: "hidden",
        // The --app-* theme normally rides on the phone chassis; with no
        // chassis here it has to be applied directly or the screen is unthemed.
        ...app.theme,
      }}
    >
      <app.Screen />
    </div>
  );
}
