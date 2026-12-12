import Link from "next/link";

import {
  CONTACT_EMAIL,
  CONTACT_PHONE,
  CONTACT_PHONE_DIGITS,
  SITE_NAME,
  SITE_TAGLINE,
} from "@/lib/site";

export default function Footer() {
  return (
    <footer className="bg-stone-950 text-stone-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 md:grid-cols-3 lg:px-8">
        <div>
          <p className="text-2xl font-semibold tracking-[-0.04em] text-white">{SITE_NAME}</p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-stone-400">
            {SITE_TAGLINE}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium tracking-[0.24em] text-lime-400 uppercase">
            Contact us
          </p>
          <ul className="mt-4 flex flex-col gap-3 text-sm text-stone-300">
            <li>
              <a
                href={`tel:+${CONTACT_PHONE_DIGITS}`}
                className="hover:text-white hover:underline"
              >
                📞 {CONTACT_PHONE}
              </a>
            </li>
            <li>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="hover:text-white hover:underline"
              >
                ✉️ {CONTACT_EMAIL}
              </a>
            </li>
            <li>
              <a
                href={`https://wa.me/${CONTACT_PHONE_DIGITS}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 font-medium text-white transition-opacity hover:opacity-90"
              >
                Chat on WhatsApp
              </a>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-medium tracking-[0.24em] text-lime-400 uppercase">
            Shop
          </p>
          <ul className="mt-4 flex flex-col gap-3 text-sm text-stone-300">
            <li><Link href="/" className="hover:text-white">Home</Link></li>
            <li><Link href="/cart" className="hover:text-white">Cart</Link></li>
            <li><Link href="/checkout" className="hover:text-white">Checkout</Link></li>
            <li><Link href="/track-order" className="hover:text-white">Track your order</Link></li>
          </ul>
        </div>
      </div>
      <p className="border-t border-white/10 py-5 text-center text-xs text-stone-500">
        © {new Date().getFullYear()} {SITE_NAME}. All rights reserved.
      </p>
    </footer>
  );
}
