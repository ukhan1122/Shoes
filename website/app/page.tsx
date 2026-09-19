import BrandRow from "@/components/BrandRow";
import ProductCard from "@/components/ProductCard";
import { imageUrlFor } from "@/lib/sanity/client";
import { fetchBrandGroups } from "@/lib/sanity/queries";
import { SITE_TAGLINE } from "@/lib/site";

export const revalidate = 60;

export default async function HomePage() {
  const brands = (await fetchBrandGroups()).filter(
    (brand) => brand.products.length > 0
  );

  return (
    <div>
      <section className="mx-auto max-w-7xl px-6 pt-16 pb-8 lg:px-8 lg:pt-20">
        <p className="text-xs font-medium tracking-[0.28em] text-neutral-400 uppercase">
          The collection
        </p>
        <h1 className="mt-6 max-w-2xl text-4xl leading-[1.05] font-semibold tracking-tight md:text-5xl">
          Footwear, considered.
        </h1>
        <p className="mt-5 max-w-md text-base leading-relaxed text-neutral-500">
          {SITE_TAGLINE}
        </p>
      </section>

      {brands.length > 0 ? (
        <div className="flex flex-col gap-16 pt-4 pb-24 lg:gap-20 lg:pb-32">
          {brands.map((brand) => (
            <BrandRow
              key={brand._id}
              name={brand.name}
              slug={brand.slug}
              logoUrl={imageUrlFor(brand.logo)}
            >
              {brand.products.map((product) => (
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
        <section className="mx-auto max-w-7xl px-6 pb-24 lg:px-8">
          <div className="border border-dashed border-neutral-300 px-6 py-24 text-center">
            <p className="text-sm text-neutral-500">
              The shop is empty for now. Add a brand and some products in
              Sanity Studio and they will appear here.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}