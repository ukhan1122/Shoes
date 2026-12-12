import groq from "groq";

import { client } from "./client";
import type { BrandGroup, Product } from "./types";

// "brand" documents are shown on the site as product collections.
const productProjection = groq`{
  _id,
  name,
  "slug": coalesce(slug.current, _id),
  price,
  category,
  tagline,
  image,
  "cutout": coalesce(image.asset->metadata.hasAlpha, false),
  "colors": colors[] { name, images },
  frontImage,
  backImage,
  sizes
}`;

const brandGroupsQuery = groq`*[_type == "brand"] | order(name asc) {
  _id,
  name,
  "slug": slug.current,
  logo,
  "products": *[_type == "product" && isPublished != false && (defined(image) || defined(colors[0].images[0]) || defined(frontImage)) && brand._ref == ^._id]
    | order(name asc) ${productProjection}
}`;

const ungroupedQuery = groq`*[_type == "product" && isPublished != false && (defined(image) || defined(colors[0].images[0]) || defined(frontImage)) && !defined(brand)] | order(_createdAt desc) ${productProjection}`;

const productBySlugQuery = groq`*[_type == "product" && (slug.current == $slug || _id == $slug)][0] {
  ...,
  "slug": coalesce(slug.current, _id),
  "cutout": coalesce(image.asset->metadata.hasAlpha, false)
}`;

const allSlugsQuery = groq`*[_type == "product" && isPublished != false && (defined(image) || defined(colors[0].images[0]) || defined(frontImage))]{ "slug": coalesce(slug.current, _id) }`;

const brandBySlugQuery = groq`*[_type == "brand" && slug.current == $slug][0] {
  _id,
  name,
  "slug": slug.current,
  logo,
  "products": *[_type == "product" && isPublished != false && (defined(image) || defined(colors[0].images[0]) || defined(frontImage)) && brand._ref == ^._id]
    | order(name asc) ${productProjection}
}`;

const allBrandSlugsQuery = groq`*[_type == "brand"].slug.current`;

export async function fetchBrandGroups(): Promise<BrandGroup[]> {
  if (!client) return [];
  try {
    const [groups, ungrouped] = await Promise.all([
      client.fetch<BrandGroup[]>(brandGroupsQuery),
      client.fetch<BrandGroup["products"]>(ungroupedQuery),
    ]);
    return ungrouped.length > 0
      ? [{ _id: "ungrouped", name: "All products", slug: "all", products: ungrouped }, ...groups]
      : groups;
  } catch {
    return [];
  }
}

export async function fetchProductBySlug(
  slug: string
): Promise<Product | null> {
  if (!client) return null;
  try {
    return (
      await client.fetch<Product | null>(productBySlugQuery, { slug })
    );
  } catch {
    return null;
  }
}

export async function fetchAllSlugs(): Promise<string[]> {
  if (!client) return [];
  try {
    const rows = await client.fetch<{ slug: string }[]>(allSlugsQuery);
    return rows.map((r) => r.slug);
  } catch {
    return [];
  }
}

export async function fetchBrandBySlug(
  slug: string
): Promise<BrandGroup | null> {
  if (!client) return null;
  try {
    if (slug === "all") {
      const products = await client.fetch<BrandGroup["products"]>(ungroupedQuery);
      return { _id: "ungrouped", name: "All products", slug: "all", products };
    }
    return await client.fetch<BrandGroup | null>(brandBySlugQuery, { slug });
  } catch {
    return null;
  }
}

export async function fetchAllBrandSlugs(): Promise<string[]> {
  if (!client) return [];
  try {
    return await client.fetch<string[]>(allBrandSlugsQuery);
  } catch {
    return [];
  }
}
