import groq from "groq";

import { client } from "./client";
import type { BrandGroup, Product } from "./types";

const brandGroupsQuery = groq`*[_type == "brand"] | order(name asc) {
  _id,
  name,
  "slug": slug.current,
  logo,
  "products": *[_type == "product" && isPublished == true && brand._ref == ^._id]
    | order(name asc) {
      _id,
      name,
      "slug": slug.current,
      price,
      category,
      "colors": colors[] {
        name,
        images
      },
      frontImage,
      backImage,
      sizes
    }
}`;

const productBySlugQuery = groq`*[_type == "product" && slug.current == $slug][0] {
  ...,
  "slug": slug.current
}`;

const allSlugsQuery = groq`*[_type == "product" && isPublished == true].slug.current`;

export async function fetchBrandGroups(): Promise<BrandGroup[]> {
  if (!client) return [];
  try {
    return await client.fetch<BrandGroup[]>(brandGroupsQuery);
  } catch {
    return [];
  }
}

export async function fetchProductBySlug(
  slug: string
): Promise<Product | null> {
  if (!client) return null;
  try {
    return await client.fetch<Product | null>(productBySlugQuery, { slug });
  } catch {
    return null;
  }
}

export async function fetchAllSlugs(): Promise<string[]> {
  if (!client) return [];
  try {
    return await client.fetch<string[]>(allSlugsQuery);
  } catch {
    return [];
  }
}

const brandBySlugQuery = groq`*[_type == "brand" && slug.current == $slug][0] {
  _id,
  name,
  "slug": slug.current,
  logo,
  "products": *[_type == "product" && isPublished == true && brand._ref == ^._id]
    | order(name asc) {
      _id,
      name,
      "slug": slug.current,
      price,
      category,
      "colors": colors[] {
        name,
        images
      },
      frontImage,
      backImage,
      sizes
    }
}`;

const allBrandSlugsQuery = groq`*[_type == "brand"].slug.current`;

export async function fetchBrandBySlug(
  slug: string
): Promise<BrandGroup | null> {
  if (!client) return null;
  try {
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