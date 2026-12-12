"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { formatPrice } from "@/lib/format";

import { useCart } from "./CartProvider";

interface SizeOption {
  size: string;
  stock: number;
  price?: number | null;
}

interface AddToCartProps {
  product: {
    _id: string;
    slug: string | { current?: string | null };
    name: string;
    price: number;
    frontUrl: string | null;
    sizes?: SizeOption[] | null;
  };
  color?: string | null;
}

const ONE_SIZE = "Standard";

export default function AddToCart({ product, color = null }: AddToCartProps) {
  const { addItem } = useCart();
  const sizes = useMemo<SizeOption[]>(
    () =>
      product.sizes && product.sizes.length > 0
        ? product.sizes
        : [{ size: ONE_SIZE, stock: 1 }],
    [product.sizes]
  );
  const firstAvailable = sizes.find((s) => s.stock > 0)?.size ?? null;
  const [selectedSize, setSelectedSize] = useState<string | null>(
    firstAvailable
  );
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const selected = sizes.find((s) => s.size === selectedSize) ?? null;
  const unitPrice = selected?.price ?? product.price;
  const slug =
    typeof product.slug === "string" ? product.slug : product.slug.current;
  const showSizes = !(sizes.length === 1 && sizes[0].size === ONE_SIZE);

  return (
    <div>
      <p className="text-3xl font-semibold tracking-tight">
        {formatPrice(unitPrice * quantity)}
      </p>

      {showSizes && (
        <>
          <p className="mt-8 text-sm font-medium tracking-wide text-stone-600">
            Quantity
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {sizes.map((s) => {
              const out = s.stock <= 0;
              const active = selectedSize === s.size;
              return (
                <button
                  key={s.size}
                  type="button"
                  disabled={out}
                  onClick={() => {
                    setSelectedSize(s.size);
                    setAdded(false);
                  }}
                  aria-pressed={active}
                  className={`flex min-w-24 flex-col items-center rounded-2xl border px-4 py-2.5 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                    active
                      ? "border-stone-900 bg-stone-900 text-white"
                      : "border-stone-300 hover:border-stone-900"
                  }`}
                >
                  <span className="font-medium">{s.size}</span>
                  <span className="text-xs opacity-70">
                    {out ? "Sold out" : formatPrice(s.price ?? product.price)}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {!firstAvailable ? (
        <p className="mt-6 text-sm text-stone-500">
          This product is currently sold out.
        </p>
      ) : (
        <div className="mt-8 flex items-center gap-3 lg:max-w-md">
          <div className="flex h-14 w-32 shrink-0 items-center justify-between rounded-full border border-stone-300 px-1.5 sm:w-36">
            <button
              type="button"
              aria-label="Decrease quantity"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="h-10 w-10 rounded-full text-lg hover:bg-stone-100"
            >
              −
            </button>
            <span className="text-sm font-medium">{quantity}</span>
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => setQuantity((q) => q + 1)}
              className="h-10 w-10 rounded-full text-lg hover:bg-stone-100"
            >
              +
            </button>
          </div>
          <button
            type="button"
            disabled={!selectedSize}
            onClick={() => {
              if (!selectedSize) return;
              addItem(
                {
                  _id: product._id,
                  slug: slug || "",
                  name: product.name,
                  price: unitPrice,
                  color,
                  size: selectedSize,
                  image: product.frontUrl ?? "",
                },
                quantity
              );
              setAdded(true);
            }}
            className={`h-14 min-w-0 flex-1 rounded-full px-4 text-sm font-medium transition-colors ${
              added
                ? "bg-lime-100 text-stone-900"
                : "bg-stone-900 text-white hover:bg-lime-800"
            }`}
          >
            {added ? "Added to cart ✓" : "Add to cart"}
          </button>
        </div>
      )}
      {added && (
        <Link
          href="/cart"
          className="mt-4 inline-block text-sm font-medium underline underline-offset-4"
        >
          View cart →
        </Link>
      )}
    </div>
  );
}
