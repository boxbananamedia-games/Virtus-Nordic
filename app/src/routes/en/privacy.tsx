import { createFileRoute } from "@tanstack/react-router";
import { extra } from "../../lib/extra-content";
import { Privacy } from "../privatliv";

/** /en/privacy — English edition of /privatliv. Same component, English metadata. */
export const Route = createFileRoute("/en/privacy")({
  head: () => ({
    meta: [
      { title: extra.en.privacy.metaTitle },
      { name: "description", content: extra.en.privacy.metaDescription },
    ],
  }),
  component: Privacy,
});
