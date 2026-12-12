import Link from "next/link";

import { productImageUrls } from "@/lib/sanity/client";
import type { ProductSummary } from "@/lib/sanity/types";
import { formatPrice } from "@/lib/format";

import ProductVisual from "./ProductVisual";

interface ProductCardProps {
  product: ProductSummary;
  priority?: boolean;
}

export function lowestPrice(product: ProductSummary): number {
  const prices = (product.sizes ?? [])
    .map((s) => s.price)
    .filter((n): n is number => typeof n === "number" && n > 0);
  return prices.length ? Math.min(...prices) : product.price;
}

export default function ProductCard({
  product,
  priority = false,
}: ProductCardProps) {
  const { front: frontUrl } = productImageUrls(product);
  const hasVariants = (product.sizes?.length ?? 0) > 1;

  return (
    <Link href={`/products/${product.slug}`} className="group block">
      <div
        data-card-image
        className="relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-white transition-shadow duration-500 group-hover:shadow-[0_30px_60px_-30px_rgba(0,0,0,0.35)]"
      >
        <div className="absolute inset-3 transition-transform duration-700 ease-out group-hover:scale-[1.06] group-hover:-rotate-2">
          {frontUrl ? (
            <ProductVisual
              src={frontUrl}
              alt={product.name}
              cutout={product.cutout}
              sizes="(min-width: 1024px) 320px, 288px"
              priority={priority}
            />
          ) : null}
        </div>
        <span className="absolute right-4 bottom-4 flex h-11 w-11 translate-y-2 items-center justify-center rounded-full bg-stone-900 text-white opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          →
        </span>
      </div>
      <div className="mt-4 flex items-start justify-between gap-3 px-1">
        <div>
          <h3 className="font-medium tracking-tight text-stone-900">
            {product.name}
          </h3>
          {product.category ? (
            <p className="mt-0.5 text-sm text-stone-500 capitalize">
              {product.category}
            </p>
          ) : null}
        </div>
        <p className="shrink-0 font-semibold text-stone-900 tabular-nums">
          {hasVariants ? (
            <span className="mr-1 text-xs font-normal text-stone-500">from</span>
          ) : null}
          {formatPrice(lowestPrice(product))}
        </p>
      </div>
    </Link>
  );
}
