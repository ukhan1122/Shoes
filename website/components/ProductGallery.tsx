"use client";

import Image from "next/image";
import { useMemo, useState } from "react";

import AddToCart from "./AddToCart";
import ProductShare from "./ProductShare";
import Tilt3D from "./Tilt3D";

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
    tagline?: string | null;
    frontUrl: string | null;
    backUrl: string | null;
    colors?: ColorGroup[] | null;
    sizes?: { size: string; stock: number; price?: number | null }[] | null;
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

  const urls = useMemo(
    () => selectedColor.urls.filter((u): u is string => Boolean(u)),
    [selectedColor.urls]
  );

  const mainIndex =
    urls.length > 0 ? Math.min(activeImage, urls.length - 1) : 0;
  const mainUrl = urls.length > 0 ? urls[mainIndex] : null;

  const showColorSelector = colors.length > 1;

  return (
    <div className="flex flex-col gap-10 lg:grid lg:grid-cols-2 lg:gap-14">
      <div className="flex flex-col gap-4">
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[2rem] bg-white">
          <Tilt3D className="absolute inset-0">
            <div className="absolute inset-6">
              {mainUrl ? (
                <Image
                  src={mainUrl}
                  alt={product.name}
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  priority
                  draggable={false}
                  className="object-contain mix-blend-multiply"
                />
              ) : null}
            </div>
          </Tilt3D>
          <p className="pointer-events-none absolute bottom-4 left-0 w-full text-center text-[11px] tracking-[0.3em] text-stone-500 uppercase">
            Drag to rotate
          </p>
        </div>
        {urls.length > 1 ? (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {urls.map((u, i) => (
              <button
                key={i}
                type="button"
                aria-label={`View image ${i + 1}`}
                aria-pressed={mainIndex === i}
                onClick={() => setActiveImage(i)}
                className={`h-20 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition-colors ${
                  mainIndex === i
                    ? "border-stone-900"
                    : "border-transparent hover:border-stone-300"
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
        <p className="text-xs font-medium tracking-[0.24em] text-lime-700 uppercase">
          {product.category}
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em] md:text-5xl">
          {product.name}
        </h1>
        {product.tagline ? (
          <p className="mt-3 text-lg text-stone-500 italic">
            {product.tagline}
          </p>
        ) : null}

        {showColorSelector ? (
          <div className="mt-8">
            <p className="text-sm font-medium tracking-wide text-stone-600">
              Variant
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
                        ? "border-stone-900 bg-stone-900 text-white"
                        : "border-stone-300 hover:border-stone-900"
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="mt-8">
          <AddToCart
            product={{
              _id: product._id,
              slug: product.slug,
              name: product.name,
              price: product.price,
              frontUrl: mainUrl,
              sizes: product.sizes,
            }}
            color={selectedColor.name || null}
          />
          <ProductShare
            name={product.name}
            path={`/products/${typeof product.slug === "string" ? product.slug : product.slug.current ?? ""}`}
            price={product.price}
            category={product.category}
            variant={showColorSelector ? selectedColor.name : null}
            sizes={product.sizes}
          />
        </div>

        {product.description ? (
          <p className="mt-10 text-base leading-relaxed whitespace-pre-line text-stone-600">
            {product.description}
          </p>
        ) : null}
        <ul className="mt-8 grid grid-cols-3 gap-3 text-center text-xs text-stone-600">
          {["100% natural", "No additives", "Cash on delivery"].map((t) => (
            <li
              key={t}
              className="rounded-2xl border border-stone-200 px-2 py-3"
            >
              {t}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
