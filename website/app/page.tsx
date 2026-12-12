import BrandRow from "@/components/BrandRow";
import ProductCard, { lowestPrice } from "@/components/ProductCard";
import Showcase3D, { type ShowcaseItem } from "@/components/Showcase3D";
import { imageUrlFor, productImageUrls } from "@/lib/sanity/client";
import { fetchBrandGroups } from "@/lib/sanity/queries";

export const revalidate = 60;

export default async function HomePage() {
  const collections = (await fetchBrandGroups()).filter(
    (c) => c.products.length > 0
  );
  const allProducts = collections.flatMap((c) => c.products);

  const showcase: ShowcaseItem[] = allProducts.map((p) => ({
    slug: p.slug,
    name: p.name,
    category: p.category,
    tagline: p.tagline,
    price: lowestPrice(p),
    hasVariants: (p.sizes?.length ?? 0) > 1,
    imageUrl: productImageUrls(p).front,
    cutout: p.cutout,
  }));

  return (
    <div className="-mt-24">
      <Showcase3D items={showcase} />

      <div id="shop" className="scroll-mt-24 bg-[#f3f1ec]">
        <div className="mx-auto flex max-w-7xl items-end justify-between gap-6 px-6 pt-24 lg:px-10">
          <h2 className="text-4xl font-semibold tracking-[-0.04em] md:text-6xl">
            Shop all
            <span className="font-serif font-normal italic"> products</span>
          </h2>
          <p className="hidden max-w-xs text-sm text-stone-500 md:block">
            Every product is natural, pure and delivered to your door — pay
            cash on delivery.
          </p>
        </div>
        {collections.length > 0 ? (
          <div className="flex flex-col gap-16 pt-12 pb-24 lg:gap-20 lg:pb-32">
            {collections.map((c) => (
              <BrandRow
                key={c._id}
                name={c.name}
                slug={c.slug}
                logoUrl={imageUrlFor(c.logo)}
              >
                {c.products.map((product) => (
                  <div
                    key={product._id}
                    className="w-64 shrink-0 sm:w-72 lg:w-80"
                  >
                    <ProductCard product={product} />
                  </div>
                ))}
              </BrandRow>
            ))}
          </div>
        ) : (
          <p className="mx-auto max-w-7xl px-6 py-24 text-stone-500 lg:px-10">
            No products yet — add some in Sanity Studio.
          </p>
        )}
      </div>
    </div>
  );
}
