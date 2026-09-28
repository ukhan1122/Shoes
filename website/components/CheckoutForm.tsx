"use client";

import Link from "next/link";
import { useState } from "react";

import { formatPrice } from "@/lib/format";
import { useCart } from "./CartProvider";

interface Order {
  items: ReturnType<typeof useCart>["items"];
  customer: {
    name: string;
    email: string;
    phone: string;
    address: string;
    note?: string;
  };
  paymentMethod: "cash-on-delivery";
  subtotal: number;
  placedAt: string;
}

interface PlacedOrder extends Order {
  orderId: string;
}

const inputClass =
  "w-full border-b border-neutral-300 bg-transparent py-3 text-base placeholder:text-neutral-400 focus:border-foreground focus:outline-none";

export default function CheckoutForm() {
  const { items, subtotal, clearCart } = useCart();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [placedOrder, setPlacedOrder] = useState<PlacedOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (items.length === 0 && !placedOrder) {
    return (
      <div className="mx-auto max-w-7xl px-6 pt-16 pb-24 lg:px-8">
        <h1 className="text-3xl font-semibold tracking-tight">Checkout</h1>
        <p className="mt-4 text-neutral-500">
          Your cart is empty — add a pair before checking out.
        </p>
        <Link
          href="/"
          className="mt-8 inline-block text-sm font-medium underline underline-offset-4"
        >
          Browse the shop →
        </Link>
      </div>
    );
  }

  if (placedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-6 pt-16 pb-24 lg:px-8 lg:pt-20">
        <h1 className="text-3xl font-semibold tracking-tight">
          Order received
        </h1>
        <div className="mt-8 rounded-2xl border border-neutral-200 bg-neutral-50 p-6">
          <p className="text-sm font-medium tracking-wide text-neutral-500 uppercase">
            Order ID
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight">
            #{placedOrder.orderId}
          </p>
          <p className="mt-3 text-sm text-neutral-600">
            Save this Order ID to check your order status.
          </p>
        </div>
        <p className="mt-4 leading-relaxed text-neutral-600">
          Thanks {placedOrder.customer.name.split(" ")[0] || "there"} — your
          order for{" "}
          <span className="font-medium">
            {formatPrice(placedOrder.subtotal)}
          </span>{" "}
          has been placed. Pay with cash on delivery. A confirmation has been
          logged by our team.
        </p>
        <Link
          href="/"
          className="mt-8 inline-block rounded-full bg-foreground px-8 py-4 text-sm font-medium text-background transition-opacity hover:opacity-85"
        >
          Back to shop
        </Link>
      </div>
    );
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    const order: Order = {
      items,
      customer: { name, email, phone, address, note: note || undefined },
      paymentMethod: "cash-on-delivery",
      subtotal,
      placedAt: new Date().toISOString(),
    };
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(order),
      });
      const result = (await response.json()) as {error?: string; orderId?: string};
      if (!response.ok || !result.orderId) {
        throw new Error(result.error || "We couldn't place your order.");
      }
      setPlacedOrder({...order, orderId: result.orderId});
      clearCart();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "We couldn't place your order. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-6 pt-12 pb-24 lg:px-8 lg:pt-16">
      <h1 className="text-3xl font-semibold tracking-tight">Checkout</h1>

      <form
        onSubmit={handleSubmit}
        className="mt-10 grid gap-12 lg:grid-cols-[1fr_320px]"
      >
        <div className="max-w-xl">
          <h2 className="text-sm font-medium tracking-wide uppercase text-neutral-500">
            Delivery details
          </h2>
          <div className="mt-6 space-y-6">
            <div>
              <label htmlFor="email" className="sr-only">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="name" className="sr-only">
                Full name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                autoComplete="name"
                placeholder="Full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="phone" className="sr-only">
                Phone number
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                required
                autoComplete="tel"
                placeholder="Phone number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="address" className="sr-only">
                Delivery address
              </label>
              <input
                id="address"
                name="address"
                type="text"
                required
                autoComplete="street-address"
                placeholder="Delivery address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="note" className="sr-only">
                Order note (optional)
              </label>
              <input
                id="note"
                name="note"
                type="text"
                placeholder="Order note (optional)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <h2 className="mt-14 text-sm font-medium tracking-wide uppercase text-neutral-500">
            Payment
          </h2>
          <label className="mt-6 flex cursor-pointer items-center justify-between rounded-2xl border border-neutral-300 p-5">
            <div>
              <p className="text-sm font-medium">Cash on Delivery</p>
              <p className="mt-1 text-sm text-neutral-500">
                Pay when your order arrives
              </p>
            </div>
            <input
              type="radio"
              name="payment"
              checked
              readOnly
              className="h-4 w-4 accent-foreground"
            />
          </label>
        </div>

        <aside className="h-fit border border-neutral-200 p-6 lg:sticky lg:top-6">
          <h2 className="text-sm font-medium tracking-wide uppercase text-neutral-500">
            Summary
          </h2>
          <ul className="mt-6 space-y-3 text-sm">
            {items.map((item) => (
              <li key={`${item.slug}__${item.color ?? ""}__${item.size}`} className="flex justify-between gap-4">
                <span className="text-neutral-600">
                  {item.name} · {item.color ? `${item.color}, ${item.size}` : item.size} × {item.quantity}
                </span>
                <span className="font-medium">
                  {formatPrice(item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
          <dl className="mt-6 space-y-3 border-t border-neutral-200 pt-4 text-sm">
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
          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-8 w-full rounded-full bg-foreground py-4 text-sm font-medium text-background transition-opacity hover:opacity-85"
          >
            {isSubmitting ? "Placing order…" : `Place order · ${formatPrice(subtotal)}`}
          </button>
          {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}
          <p className="mt-4 text-center text-xs text-neutral-500">
            Payment: Cash on Delivery
          </p>
        </aside>
      </form>
    </div>
  );
}