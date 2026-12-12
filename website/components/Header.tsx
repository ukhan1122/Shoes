"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { SITE_NAME } from "@/lib/site";

import { useCart } from "./CartProvider";

export default function Header() {
  const { count } = useCart();
  const pathname = usePathname();

  const linkClass = (href: string) =>
    `rounded-full px-4 py-2 text-sm font-medium transition-colors ${
      pathname === href
        ? "bg-stone-900 text-white"
        : "text-stone-600 hover:bg-stone-900/5 hover:text-stone-900"
    }`;

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 px-4 pt-4">
      <div className="pointer-events-auto mx-auto flex h-14 max-w-7xl items-center justify-between rounded-full border border-white/60 bg-white/70 pr-2 pl-6 shadow-[0_10px_30px_-15px_rgba(0,0,0,0.25)] backdrop-blur-xl">
        <Link
          href="/"
          className="text-lg font-semibold tracking-[-0.04em] text-stone-900"
        >
          {SITE_NAME}
          <span className="text-lime-600">.</span>
        </Link>
        <nav className="flex items-center gap-1">
          <Link href="/#shop" className={linkClass("/shop")}>
            Shop
          </Link>
          <Link
            href="/track-order"
            className={`hidden sm:inline-flex ${linkClass("/track-order")}`}
          >
            Track order
          </Link>
          <Link
            href="/cart"
            className={`inline-flex items-center gap-2 ${linkClass("/cart")}`}
          >
            Cart
            <span
              className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold ${
                pathname === "/cart"
                  ? "bg-white text-stone-900"
                  : "bg-lime-600 text-white"
              }`}
            >
              {count}
            </span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
