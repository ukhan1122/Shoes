export interface ProductImage {
  _type: "image";
  asset: {
    _ref: string;
  };
}

export interface SizeOption {
  size: string;
  stock: number;
  /** Optional price for this pack size; falls back to the product price. */
  price?: number | null;
}

export interface ColorOption {
  name: string;
  images: ProductImage[];
}

export interface Product {
  _id: string;
  name: string;
  slug: string;
  price: number;
  description?: string;
  category: string;
  tagline?: string;
  /** Main product photo. */
  image?: ProductImage;
  /** True when the photo has a transparent background. */
  cutout?: boolean;
  frontImage?: ProductImage;
  backImage?: ProductImage;
  colors?: ColorOption[];
  sizes?: SizeOption[] | null;
  isPublished?: boolean;
}

export interface ProductSummary {
  _id: string;
  name: string;
  slug: string;
  price: number;
  category: string;
  tagline?: string;
  /** Main product photo. */
  image?: ProductImage;
  /** True when the photo has a transparent background. */
  cutout?: boolean;
  frontImage?: ProductImage;
  backImage?: ProductImage;
  colors?: ColorOption[];
  sizes?: SizeOption[] | null;
}

export interface BrandGroup {
  _id: string;
  name: string;
  slug: string;
  logo?: ProductImage;
  products: ProductSummary[];
}
