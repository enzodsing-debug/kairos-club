import { optionalUrl } from "./forms";

export function legalEdition() {
  const version = process.env.LEGAL_VERSION?.trim();
  const terms = optionalUrl.safeParse(process.env.TERMS_URL ?? "");
  const privacy = optionalUrl.safeParse(process.env.PRIVACY_URL ?? "");
  if (version && version.length <= 100 && terms.success && terms.data && privacy.success && privacy.data) {
    return { version, terms: terms.data, privacy: privacy.data };
  }
  const local = process.env.NODE_ENV !== "production" || process.env.KAIROS_LOCAL_PREVIEW === "1";
  return local ? { version: "desarrollo-v1", terms: "/legal/desarrollo", privacy: "/legal/desarrollo" } : null;
}
