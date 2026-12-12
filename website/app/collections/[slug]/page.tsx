import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import ProductCard from "@/components/ProductCard";
import { imageUrlFor } from "@/lib/sanity/client";
import {
  fetchAllBrandSlugs,
  fetchBrandBySlug,
} from "@/lib/sanity/queries";
import { SITE_NAME } from "@/lib/site";

export const revalidate = 60;

export async function generateStaticParams() {
  const slugs = await fetchAllBrandSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const brand = await fetchBrandBySlug(slug);
  if (!brand) return {};

  return {
    title: brand.name,
    description: `Shop the full ${brand.name} collection at ${SITE_NAME}.`,
    alternates: { canonical: `/collections/${brand.slug}` },
  };
}

export default async function BrandPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const brand = await fetchBrandBySlug(slug);

  if (!brand) notFound();

  const logoUrl = imageUrlFor(brand.logo);

  return (
    <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8 lg:py-16">
      <Link
        href="/"
        className="text-sm text-neutral-500 underline-offset-4 transition-colors hover:text-foreground hover:underline"
      >
        ← Back to shop
      </Link>

      <header className="mt-8 flex items-center gap-4">
        {logoUrl ? (
          <Image
            src={logoUrl}
            alt={`${brand.name} logo`}
            width={56}
            height={56}
            className="h-14 w-14 rounded-full object-cover"
          />
        ) : null}
        <div>
          <p className="text-xs font-medium tracking-[0.24em] text-neutral-400 uppercase">
            Collection
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">
            {brand.name}
          </h1>
        </div>
      </header>

      {brand.products.length > 0 ? (
        <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-8 lg:gap-y-16">
          {brand.products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      ) : (
        <p className="mt-10 text-neutral-500">
          No products available yet — check back soon.
        </p>
      )}
    </div>
  );
}