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
    slug: string;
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

  const mainIndex = urls.length > 0 ? Math.min(activeImage, urls.length - 1) : 0;
  const mainUrl = urls.length > 0 ? urls[mainIndex] : null;
  const hoverIndex = urls.length > 1 ? (mainIndex === 0 ? 1 : 0) : mainIndex;
  const hoverUrl = urls.length > 0 ? urls[hoverIndex] : null;

  const showColorSelector = hasColors && colors.length > 1;

  const base = {
    _id: product._id,
    slug: product.slug,
    name: product.name,
    price: product.price,
    frontUrl: mainUrl,
    sizes: product.sizes,
  };

  return (
    <div className="flex flex-col gap-10 lg:grid lg:grid-cols-2 lg:gap-14">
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
              className="h-full w-full object-contain transition-[opacity,transform] duration-500 ease-out group-hover:opacity-0 group-hover:scale-[1.03]"
            />
            {hoverUrl ? (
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
            {urls.length > 2 ? (
              <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2">
                {urls.map((u, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`View angle ${i + 1}`}
                    aria-pressed={mainIndex === i}
                    onClick={() => setActiveImage(i)}
                    className={`grid h-10 w-10 place-items-center overflow-hidden rounded-full border-2 transition-colors ${
                      mainIndex === i
                        ? "border-foreground bg-foreground/10"
                        : "border-transparent bg-white/80 hover:border-neutral-300"
                    }`}
                  >
                    <span className="sr-only">{i + 1}</span>
                    <Image
                      src={u}
                      alt=""
                      width={40}
                      height={50}
                      className="h-7 w-7 object-contain"
                    />
                  </button>
                ))}
              </div>
            ) : null}
          </>
        ) : (
          <div className="h-full w-full" />
        )}
      </div>

      <div className="lg:pt-8">
        {showColorSelector ? (
          <div className="mb-8">
            <p className="text-sm font-medium tracking-wide">Color</p>
            <div className="mt-4 flex flex-wrap gap-2">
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

        <p className="text-xs font-medium tracking-[0.24em] text-neutral-400 uppercase">
          {product.category}
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">
          {product.name}
        </h1>
        <p className="mt-4 text-xl font-medium">{formatPrice(product.price)}</p>
        {product.description ? (
          <p className="mt-8 text-base leading-relaxed whitespace-pre-line text-neutral-600">
            {product.description}
          </p>
        ) : null}

        <div className="mt-10">
          <AddToCart product={base} color={showColorSelector ? selectedColor.name : null} />
        </div>
      </div>
    </div>
  );
}
