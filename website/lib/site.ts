export const SITE_NAME = "Zenvora";
export const SITE_TAGLINE =
  "Pure honey, cold-pressed zaytun oil and natural goods — straight from the source.";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://example.com";
export const CONTACT_EMAIL = "zenvorapk.info@gmail.com";
export const CONTACT_PHONE = "+92 346 0912701";
/** Digits only, for tel: and WhatsApp links. */
export const CONTACT_PHONE_DIGITS = "923460912701";

/**
 * Mobile-wallet payment accounts shown at checkout.
 * TODO: confirm these are the correct account numbers and titles.
 */
export const PAYMENT_ACCOUNTS = {
  jazzcash: { label: "JazzCash", number: "0346 0912701", title: "Zenvora" },
  easypaisa: { label: "Easypaisa", number: "0346 0912701", title: "Zenvora" },
} as const;

export type PaymentMethod = "cash-on-delivery" | "jazzcash" | "easypaisa";

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  "cash-on-delivery": "Cash on Delivery",
  jazzcash: "JazzCash",
  easypaisa: "Easypaisa",
};
