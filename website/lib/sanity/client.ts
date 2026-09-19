import { createClient } from "@sanity/client";
import { createImageUrlBuilder } from "@sanity/image-url";

import type { ProductImage, ProductSummary } from "./types";

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID?.trim();
const dataset =
  process.env.NEXT_PUBLIC_SANITY_DATASET?.trim() || "production";

export const client = projectId
  ? createClient({
      projectId,
      dataset,
      apiVersion: "2024-01-01",
      useCdn: true,
    })
  : null;

export const sanityConfigured = Boolean(client);

const builder = client ? createImageUrlBuilder(client) : null;

export function resolveProductImages(
  product: Pick<ProductSummary, "colors" | "frontImage" | "backImage">
): { front?: ProductImage; back?: ProductImage } {
  const images = product.colors?.[0]?.images;
  if (images && images.length > 0) {
    return {
      front: images[0],
      back: images[1] ?? images[0],
    };
  }
  return { front: product.frontImage, back: product.backImage };
}

export function imageUrlFor(
  image?: ProductImage | null
): string | null {
  if (!image || !builder) return null;
  try {
    return builder.image(image).auto("format").url();
  } catch {
    return null;
  }
}

export function blurImageUrlFor(
  image?: ProductImage | null
): string | null {
  if (!image || !builder) return null;
  try {
    return builder
      .image(image)
      .width(32)
      .height(40)
      .blur(24)
      .quality(20)
      .url();
  } catch {
    return null;
  }
}