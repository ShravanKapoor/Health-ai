/** Shown on the privacy and terms pages. Set NEXT_PUBLIC_CONTACT_EMAIL in Vercel to give people an address. */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "";
export const CONTACT_URL = CONTACT_EMAIL ? `mailto:${CONTACT_EMAIL}` : "https://github.com/ShravanKapoor/Health-ai/issues";
export const CONTACT_LABEL = CONTACT_EMAIL || "our GitHub issues page";
export const LEGAL_UPDATED = "7 December 2026";
