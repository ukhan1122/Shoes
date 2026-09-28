import Link from "next/link";

import { SITE_NAME } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="border-t border-neutral-200/70">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-10 md:flex-row md:items-center md:justify-between lg:px-8">
        <p className="text-sm text-neutral-500">
          © {new Date().getFullYear()} {SITE_NAME}. All rights reserved.
        </p>
        <div className="flex items-center gap-6 text-sm text-neutral-500">
          <Link href="/" className="transition-colors hover:text-foreground">
            Shop
          </Link>
          <Link
            href="/cart"
            className="transition-colors hover:text-foreground"
          >
            Cart
          </Link>
          <Link
            href="/checkout"
            className="transition-colors hover:text-foreground"
          >
            Checkout
          </Link>
          <Link
            href="/track-order"
            className="transition-colors hover:text-foreground"
          >
            Track your order
          </Link>
        </div>
      </div>
    </footer>
  );
}