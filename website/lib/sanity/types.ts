export interface ProductImage {
  _type: "image";
  asset: {
    _ref: string;
  };
}

export interface SizeOption {
  size: string;
  stock: number;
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