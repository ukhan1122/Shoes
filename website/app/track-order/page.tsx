"use client";

import {useState} from "react";

import {formatPrice} from "@/lib/format";

interface TrackedOrder {
  orderId: string;
  customerName: string;
  items: Array<{
    productName: string;
    color?: string;
    size: string;
    price: number;
    quantity: number;
  }>;
  subtotal: number;
  status: "new" | "confirmed" | "shipped" | "delivered" | "cancelled";
  createdAt: string;
  paymentMethod: string;
}

const inputClass =
  "w-full border-b border-neutral-300 bg-transparent py-3 text-base placeholder:text-neutral-400 focus:border-foreground focus:outline-none";

const statusLabels: Record<TrackedOrder["status"], string> = {
  new: "New",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default function TrackOrderPage() {
  const [orderId, setOrderId] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setOrder(null);
    setIsLoading(true);
    try {
      const response = await fetch("/api/orders/lookup", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({orderId, phone}),
      });
      const result = (await response.json()) as {
        error?: string;
        order?: TrackedOrder;
      };
      if (!response.ok || !result.order) {
        throw new Error(
          result.error ||
            "We couldn't find that order — check your Order ID and phone number.",
        );
      }
      setOrder(result.order);
    } catch (lookupError) {
      setError(
        lookupError instanceof Error
          ? lookupError.message
          : "We couldn't find that order — check your Order ID and phone number.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-6 pt-12 pb-24 lg:px-8 lg:pt-16">
      <h1 className="text-3xl font-semibold tracking-tight">Track your order</h1>
      <p className="mt-4 text-neutral-600">
        Enter the Order ID from your confirmation and the phone number used at checkout.
      </p>

      <form onSubmit={handleSubmit} className="mt-10 max-w-xl space-y-6">
        <input
          required
          aria-label="Order ID"
          placeholder="Order ID"
          value={orderId}
          onChange={(event) => setOrderId(event.target.value)}
          className={inputClass}
        />
        <input
          required
          type="tel"
          aria-label="Phone number"
          placeholder="Phone number"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          className={inputClass}
        />
        <button
          type="submit"
          disabled={isLoading}
          className="rounded-full bg-foreground px-8 py-4 text-sm font-medium text-background transition-opacity hover:opacity-85 disabled:opacity-50"
        >
          {isLoading ? "Checking…" : "Check order status"}
        </button>
      </form>

      {error ? (
        <p className="mt-8 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {order ? (
        <section className="mt-12 border border-neutral-200 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm text-neutral-500">Order ID</p>
              <h2 className="mt-1 text-xl font-semibold">#{order.orderId}</h2>
            </div>
            <span className="rounded-full bg-neutral-100 px-4 py-2 text-sm font-medium">
              {statusLabels[order.status]}
            </span>
          </div>
          <p className="mt-6 text-sm text-neutral-500">
            Placed {new Date(order.createdAt).toLocaleString()}
          </p>
          <ul className="mt-6 divide-y divide-neutral-200 border-y border-neutral-200">
            {order.items.map((item, index) => (
              <li key={`${item.productName}-${item.size}-${index}`} className="flex justify-between gap-4 py-4 text-sm">
                <span>
                  {item.productName}
                  {item.color ? ` · ${item.color}` : ""} · {item.size} × {item.quantity}
                </span>
                <span className="font-medium">
                  {formatPrice(item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex justify-between text-base font-semibold">
            <span>Total</span>
            <span>{formatPrice(order.subtotal)}</span>
          </div>
        </section>
      ) : null}
    </div>
  );
}
