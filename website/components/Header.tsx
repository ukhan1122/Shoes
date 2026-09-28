"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { SITE_NAME } from "@/lib/site";

import { useCart } from "./CartProvider";

export default function Header() {
  const { count } = useCart();
  const pathname = usePathname();

  const linkClass = (href: string) =>
    `text-sm tracking-wide transition-colors ${
      pathname === href
        ? "text-foreground"
        : "text-neutral-500 hover:text-foreground"
    }`;

  return (
    <header className="border-b border-neutral-200/70">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 lg:px-8">
        <Link href="/" className="-tracking-[0.04em] text-lg font-semibold">
          {SITE_NAME}
        </Link>
        <nav className="flex items-center gap-8">
          <Link href="/" className={linkClass("/")}>
            Shop
          </Link>
          <Link href="/cart" className={linkClass("/cart")}>
            Cart
            {count > 0 && (
              <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-foreground px-1.5 text-[11px] font-medium text-background">
                {count}
              </span>
            )}
          </Link>
          <Link href="/track-order" className={linkClass("/track-order")}>
            Track order
          </Link>
        </nav>
      </div>
    </header>
  );
}