/**
 * Facts about the company that only its owner can supply.
 *
 * Every value here starts EMPTY on purpose. An empty value is simply not
 * rendered: no "[CVR]" or dead link ever reaches a visitor. Fill one in and the
 * place that uses it appears on the next deploy. Nothing else needs to change.
 */
export const COMPANY = {
  /** CVR number, digits only, e.g. "12345678". Shown in the footer and on the
   *  privacy page. Danish businesses are expected to state it on their site. */
  CVR: "",
  /** Full profile URLs, e.g. "https://www.linkedin.com/in/…". Shown on /om. */
  LINKEDIN: "",
  GITHUB: "",
  /** App Store page for Unruled, e.g. "https://apps.apple.com/app/id…". Until
   *  it is set, the case study links to the app's support page only. */
  UNRULED_APP_STORE: "",
} as const;
