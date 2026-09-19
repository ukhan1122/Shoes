import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";

import AddToCart from "@/components/AddToCart";
import { imageUrlFor, resolveProductImages } from "@/lib/sanity/client";
import {
  fetchAllSlugs,
  fetchProductBySlug,
} from "@/lib/sanity/queries";
import { formatPrice } from "@/lib/format";

export const revalidate = 60;

export async function generateStaticParams() {
  const slugs = await fetchAllSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchProductBySlug(slug);
  if (!product) return {};

  const { front } = resolveProductImages(product);
  const image = imageUrlFor(front);
  const description = product.description?.slice(0, 160) || undefined;

  return {
    title: product.name,
    description,
    openGraph: {
      title: product.name,
      description,
      images: image
        ? [{ url: image, alt: product.name }]
        : undefined,
    },
    alternates: { canonical: `/shoes/${product.slug}` },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await fetchProductBySlug(slug);

  if (!product) notFound();

  const { front, back } = resolveProductImages(product);
  const frontUrl = imageUrlFor(front);
  const backUrl = imageUrlFor(back);

  return (
    <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8 lg:py-16">
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col gap-4">
          <div className="aspect-[4/5] w-full overflow-hidden bg-white">
            {frontUrl ? (
              <Image
                src={frontUrl}
                alt={product.name}
                width={900}
                height={1125}
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="h-full w-full object-contain"
                priority
              />
            ) : (
              <div className="h-full w-full" />
            )}
          </div>
          {backUrl ? (
            <div className="aspect-[4/5] w-full overflow-hidden bg-white">
              <Image
                src={backUrl}
                alt={`${product.name} — back view`}
                width={900}
                height={1125}
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="h-full w-full object-contain"
              />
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
          <p className="mt-4 text-xl font-medium">
            {formatPrice(product.price)}
          </p>
          {product.description ? (
            <p className="mt-8 text-base leading-relaxed whitespace-pre-line text-neutral-600">
              {product.description}
            </p>
          ) : null}
          <div className="mt-10">
            <AddToCart
              product={{
                _id: product._id,
                slug: product.slug,
                name: product.name,
                price: product.price,
                frontUrl,
                sizes: product.sizes,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}