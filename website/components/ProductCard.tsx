import Image from "next/image";
import Link from "next/link";

import { imageUrlFor, resolveProductImages } from "@/lib/sanity/client";
import type { ProductSummary } from "@/lib/sanity/types";
import { formatPrice } from "@/lib/format";

interface ProductCardProps {
  product: ProductSummary;
  priority?: boolean;
}

export default function ProductCard({
  product,
  priority = false,
}: ProductCardProps) {
  const { front, back } = resolveProductImages(product);
  const frontUrl = imageUrlFor(front);
  const backUrl = imageUrlFor(back);

  return (
    <Link href={`/shoes/${product.slug}`} className="group block">
      <div
        data-card-image
        className="relative aspect-[4/5] overflow-hidden bg-white"
      >
        <div className="absolute inset-0">
          {frontUrl ? (
            <Image
              src={frontUrl}
              alt={product.name}
              fill
              sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
              className="object-contain transition-[opacity,transform] duration-500 ease-out group-hover:scale-[1.03] group-hover:opacity-0"
              priority={priority}
            />
          ) : null}
        </div>
        {backUrl ? (
          <div className="absolute inset-0 opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100">
            <Image
              src={backUrl}
              alt={`${product.name} — back view`}
              fill
              sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
              className="object-contain"
            />
          </div>
        ) : null}
      </div>
      <div className="mt-4 flex flex-col gap-1">
        <h3 className="text-sm font-medium tracking-wide">{product.name}</h3>
        <p className="text-sm capitalize text-neutral-500">
          {product.category}
        </p>
        <p className="text-sm font-medium">{formatPrice(product.price)}</p>
      </div>
    </Link>
  );
}