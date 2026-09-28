"use client";

import Image from "next/image";
import Link from "next/link";

import { formatPrice } from "@/lib/format";
import { useCart } from "./CartProvider";

export default function CartView() {
  const { items, subtotal, removeItem, updateQuantity } = useCart();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-6 pt-16 pb-24 lg:px-8">
        <h1 className="text-3xl font-semibold tracking-tight">Your cart</h1>
        <p className="mt-4 text-neutral-500">Your cart is empty.</p>
        <Link
          href="/"
          className="mt-8 inline-block text-sm font-medium underline underline-offset-4"
        >
          Browse the shop →
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-6 pt-12 pb-24 lg:px-8 lg:pt-16">
      <h1 className="text-3xl font-semibold tracking-tight">Your cart</h1>

      <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_320px]">
        <ul className="divide-y divide-neutral-200">
          {items.map((item) => {
            const key = `${item.slug}__${item.color ?? ""}__${item.size}`;
            return (
              <li key={key} className="flex gap-6 py-6">
                {item.image ? (
                  <div className="h-28 w-24 shrink-0 overflow-hidden bg-neutral-100">
                    <Image
                      src={item.image}
                      alt={item.name}
                      width={96}
                      height={112}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="h-28 w-24 shrink-0 bg-neutral-100" />
                )}
                <div className="flex flex-1 flex-col justify-between">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <Link
                        href={`/shoes/${item.slug}`}
                        className="text-sm font-medium hover:underline"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-1 text-sm text-neutral-500">
                        {item.color ? `${item.color}, ${item.size}` : `Size ${item.size}`}
                      </p>
                    </div>
                    <p className="text-sm font-medium">
                      {formatPrice(item.price)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center rounded-full border border-neutral-300">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() =>
                          updateQuantity(key, item.quantity - 1)
                        }
                        className="h-8 w-8 text-sm transition-colors hover:bg-neutral-100"
                      >
                        −
                      </button>
                      <span className="w-8 text-center text-sm">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() =>
                          updateQuantity(key, item.quantity + 1)
                        }
                        className="h-8 w-8 text-sm transition-colors hover:bg-neutral-100"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(key)}
                      className="text-sm text-neutral-500 underline underline-offset-4 hover:text-foreground"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <aside className="h-fit border border-neutral-200 p-6 lg:sticky lg:top-6">
          <h2 className="text-sm font-medium tracking-wide uppercase text-neutral-500">
            Summary
          </h2>
          <dl className="mt-6 space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-neutral-500">Subtotal</dt>
              <dd className="font-medium">{formatPrice(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-500">Delivery</dt>
              <dd className="font-medium">Free</dd>
            </div>
            <div className="flex justify-between border-t border-neutral-200 pt-3 text-base">
              <dt className="font-medium">Total</dt>
              <dd className="font-semibold">{formatPrice(subtotal)}</dd>
            </div>
          </dl>
          <Link
            href="/checkout"
            className="mt-8 block w-full rounded-full bg-foreground py-4 text-center text-sm font-medium text-background transition-opacity hover:opacity-85"
          >
            Proceed to checkout
          </Link>
          <Link
            href="/"
            className="mt-4 block text-center text-sm text-neutral-500 underline underline-offset-4 hover:text-foreground"
          >
            Continue shopping
          </Link>
        </aside>
      </div>
    </div>
  );
}