import Link from "next/link";

import {
  CONTACT_EMAIL,
  CONTACT_PHONE,
  CONTACT_PHONE_DIGITS,
  SITE_NAME,
  SITE_TAGLINE,
} from "@/lib/site";

const iconClass = "h-4 w-4 shrink-0";

const SHOP_LINKS = [
  { href: "/#shop", label: "All products" },
  { href: "/cart", label: "Cart" },
  { href: "/checkout", label: "Checkout" },
  { href: "/track-order", label: "Track order" },
];

const PROMISES = [
  { title: "100% natural", text: "Pure, no additives" },
  { title: "Free delivery", text: "All over Pakistan" },
  { title: "Cash on delivery", text: "Or JazzCash / Easypaisa" },
];

export default function Footer() {
  return (
    <footer className="bg-stone-950 text-stone-300">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <ul className="grid grid-cols-1 gap-3 border-b border-white/10 py-8 sm:grid-cols-3">
          {PROMISES.map((p) => (
            <li key={p.title} className="flex items-center gap-3 rounded-2xl bg-white/5 px-4 py-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-lime-400/15 text-lime-400">✓</span>
              <span>
                <span className="block text-sm font-semibold text-white">{p.title}</span>
                <span className="block text-xs text-stone-400">{p.text}</span>
              </span>
            </li>
          ))}
        </ul>

        <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 md:grid-cols-4">
          <div className="col-span-2">
            <p className="text-3xl font-semibold tracking-[-0.04em] text-white">
              {SITE_NAME}
              <span className="text-lime-400">.</span>
            </p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-stone-400">{SITE_TAGLINE}</p>
            <a
              href={`https://wa.me/${CONTACT_PHONE_DIGITS}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              <svg viewBox="0 0 24 24" className={`${iconClass} fill-current`} aria-hidden>
                <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 2 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.2Z" />
              </svg>
              Chat on WhatsApp
            </a>
          </div>

          <div>
            <p className="text-xs font-medium tracking-[0.24em] text-lime-400 uppercase">Shop</p>
            <ul className="mt-4 flex flex-col gap-3 text-sm">
              {SHOP_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="transition-colors hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-medium tracking-[0.24em] text-lime-400 uppercase">Contact</p>
            <ul className="mt-4 flex flex-col gap-3 text-sm">
              <li>
                <a href={`tel:+${CONTACT_PHONE_DIGITS}`} className="flex items-center gap-2 hover:text-white">
                  <svg viewBox="0 0 24 24" className={`${iconClass} fill-none stroke-current stroke-2`} aria-hidden>
                    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />
                  </svg>
                  {CONTACT_PHONE}
                </a>
              </li>
              <li>
                <a href={`mailto:${CONTACT_EMAIL}`} className="flex items-center gap-2 break-all hover:text-white">
                  <svg viewBox="0 0 24 24" className={`${iconClass} fill-none stroke-current stroke-2`} aria-hidden>
                    <path d="M3 6h18v12H3z M3 7l9 6 9-6" />
                  </svg>
                  {CONTACT_EMAIL}
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-6 py-5 pb-20 text-xs text-stone-500 sm:flex-row sm:pb-5 lg:px-8">
          <p>© {new Date().getFullYear()} {SITE_NAME}. All rights reserved.</p>
          <p>Made with care in Pakistan 🇵🇰</p>
        </div>
      </div>
    </footer>
  );
}
