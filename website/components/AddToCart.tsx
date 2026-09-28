"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { useCart } from "./CartProvider";

interface AddToCartProps {
  product: {
    _id: string;
    slug: string | { current?: string | null };
    name: string;
    price: number;
    frontUrl: string | null;
    sizes?: { size: string; stock: number }[] | null;
  };
  color?: string | null;
}

export default function AddToCart({ product, color = null }: AddToCartProps) {
  const { addItem } = useCart();
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  const sizes = useMemo(() => product.sizes ?? [], [product.sizes]);
  const available = useMemo(
    () => sizes.filter((s) => s.stock > 0),
    [sizes]
  );
  const slug =
    typeof product.slug === "string" ? product.slug : product.slug.current;

  const label = !selectedSize
    ? "Select a size"
    : added
      ? "Added to cart"
      : "Add to cart";

  return (
    <div>
      <p className="text-sm font-medium tracking-wide">Size</p>
      {available.length === 0 ? (
        <p className="mt-3 text-sm text-neutral-500">
          This style is currently sold out.
        </p>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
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
                className={`h-11 min-w-11 rounded-full border px-3 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                  active
                    ? "border-foreground bg-foreground text-background"
                    : "border-neutral-300 hover:border-foreground"
                }`}
              >
                {s.size}
              </button>
            );
          })}
        </div>
      )}

      {available.length > 0 && (
        <div className="mt-8 lg:w-80">
          <button
            type="button"
            disabled={!selectedSize}
            onClick={() => {
              if (!selectedSize) return;
              addItem({
                _id: product._id,
                slug: slug || "",
                name: product.name,
                price: product.price,
                color,
                size: selectedSize,
                image: product.frontUrl ?? "",
              });
              setAdded(true);
            }}
            className={`w-full rounded-full py-4 text-sm font-medium transition-colors ${
              added
                ? "bg-neutral-100 text-foreground"
                : "bg-foreground text-background hover:opacity-85 disabled:bg-neutral-100 disabled:text-neutral-400"
            }`}
          >
            {label}
          </button>
          {added && (
            <Link
              href="/cart"
              className="mt-4 inline-block text-sm font-medium underline underline-offset-4"
            >
              View cart →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
