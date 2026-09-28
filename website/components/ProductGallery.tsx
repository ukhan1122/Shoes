"use client";

import Image from "next/image";
import { useMemo, useState } from "react";

import AddToCart from "./AddToCart";
import { formatPrice } from "@/lib/format";

interface ColorGroup {
  name: string;
  urls: (string | null)[];
}

interface ProductGalleryProps {
  product: {
    _id: string;
    slug: string | { current?: string | null };
    name: string;
    price: number;
    category: string;
    description?: string | null;
    frontUrl: string | null;
    backUrl: string | null;
    colors?: ColorGroup[] | null;
    sizes?: { size: string; stock: number }[] | null;
  };
}

export default function ProductGallery({ product }: ProductGalleryProps) {
  const colors = useMemo(() => product.colors ?? [], [product.colors]);
  const [colorIndex, setColorIndex] = useState(0);
  const [activeImage, setActiveImage] = useState(0);

  const hasColors = colors.length > 0;
  const selectedColor =
    hasColors && colors.length > colorIndex
      ? colors[colorIndex]
      : { name: "", urls: [product.frontUrl, product.backUrl] };

  const urls = useMemo(() => {
    const list = selectedColor.urls;
    return list.filter((u): u is string => Boolean(u));
  }, [selectedColor.urls]);

  const mainIndex =
    urls.length > 0 ? Math.min(activeImage, urls.length - 1) : 0;
  const mainUrl = urls.length > 0 ? urls[mainIndex] : null;
  const hoverIndex =
    urls.length > 1 ? (mainIndex === 0 ? 1 : 0) : mainIndex;
  const hoverUrl = urls.length > 0 ? urls[hoverIndex] : null;

  const showColorSelector = colors.length > 1;

  const addToCartProduct = {
    _id: product._id,
    slug: product.slug,
    name: product.name,
    price: product.price,
    frontUrl: mainUrl,
    sizes: product.sizes,
  };

  return (
    <div className="flex flex-col gap-10 lg:grid lg:grid-cols-2 lg:gap-14">
      <div className="flex flex-col gap-4 lg:pr-0">
        <div className="group relative aspect-[4/5] w-full overflow-hidden bg-white">
          {mainUrl ? (
            <>
              <Image
                src={mainUrl}
                alt={product.name}
                width={900}
                height={1125}
                sizes="(min-width: 1024px) 50vw, 100vw"
                priority
                className="absolute inset-0 h-full w-full object-contain transition-[opacity,transform] duration-500 ease-out group-hover:opacity-0 group-hover:scale-[1.03]"
              />
              {hoverUrl && hoverUrl !== mainUrl ? (
                <div className="absolute inset-0 opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100">
                  <Image
                    src={hoverUrl}
                    alt={`${product.name} - alternate view`}
                    fill
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    className="h-full w-full object-contain"
                  />
                </div>
              ) : null}

            </>
          ) : (
            <div className="h-full w-full" />
          )}
        </div>
        {mainUrl && urls.length > 2 ? (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {urls.map((u, i) => (
              <button
                key={i}
                type="button"
                aria-label={`View angle ${i + 1}`}
                aria-pressed={mainIndex === i}
                onClick={() => setActiveImage(i)}
                className={`h-20 w-16 shrink-0 overflow-hidden rounded border-2 bg-white transition-colors ${
                  mainIndex === i
                    ? "border-foreground"
                    : "border-transparent hover:border-neutral-300"
                }`}
              >
                <Image
                  src={u}
                  alt=""
                  width={64}
                  height={80}
                  className="h-full w-full object-contain"
                />
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="lg:pt-6">
        <p className="text-xs font-medium tracking-[0.24em] text-neutral-400 uppercase">
          {product.category}
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">
          {product.name}
        </h1>
        <p className="mt-4 text-xl font-medium">{formatPrice(product.price)}</p>
        {product.description ? (
          <p className="mt-8 text-base leading-relaxed block whitespace-pre-line text-neutral-600">
            {product.description}
          </p>
        ) : null}

        {showColorSelector ? (
          <div className="mt-8">
            <p className="text-sm font-medium tracking-wide text-neutral-500">
              Color
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {colors.map((c, i) => {
                const active = colorIndex === i;
                return (
                  <button
                    key={c.name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setColorIndex(i);
                      setActiveImage(0);
                    }}
                    className={`h-11 min-w-11 rounded-full border px-4 text-sm transition-colors ${
                      active
                        ? "border-foreground bg-foreground text-background"
                        : "border-neutral-300 hover:border-foreground"
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="mt-10">
          <AddToCart
            product={addToCartProduct}
            color={selectedColor.name || null}
          />
        </div>
      </div>
    </div>
  );
}
