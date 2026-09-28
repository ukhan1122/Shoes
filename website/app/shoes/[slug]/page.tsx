import type { Metadata } from "next";
import { notFound } from "next/navigation";

import ProductGallery from "@/components/ProductGallery";
import { imageUrlFor, resolveProductImages } from "@/lib/sanity/client";
import {
  fetchAllSlugs,
  fetchProductBySlug,
} from "@/lib/sanity/queries";

export const revalidate = 60;

function normalizeSlug(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (
    value &&
    typeof value === "object" &&
    "current" in value &&
    typeof value.current === "string"
  ) {
    return value.current;
  }
  return null;
}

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
  const productSlug = normalizeSlug(product.slug);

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
    alternates: productSlug
      ? { canonical: `/shoes/${productSlug}` }
      : undefined,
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
  const productSlug = normalizeSlug(product.slug);
  if (!productSlug) notFound();
  const frontUrl = imageUrlFor(front);
  const backUrl = imageUrlFor(back);
  const colors = product.colors?.map((color) => ({
    name: color.name,
    urls: color.images.map((image) => imageUrlFor(image)),
  }));

  return (
    <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8 lg:py-16">
      <ProductGallery
        product={{
          _id: product._id,
          slug: productSlug,
          name: product.name,
          price: product.price,
          category: product.category,
          description: product.description,
          frontUrl,
          backUrl,
          colors,
          sizes: product.sizes,
        }}
      />
    </div>
  );
}