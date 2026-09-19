import {CubeIcon} from '@sanity/icons/Cube'
import {PackageIcon} from '@sanity/icons/Package'
import {TagIcon} from '@sanity/icons/Tag'
import type {StructureResolver} from 'sanity/structure'
import {BrandProductList} from './components/BrandProductList'

const API_VERSION = '2024-01-01'
const baseId = (id: string) => (id.startsWith('drafts.') ? id.slice('drafts.'.length) : id)

interface BrandRow {
  _id: string
  name: string
}

export const structure: StructureResolver = async (S, context) => {
  const client = context.getClient({apiVersion: API_VERSION})

  const [brands, products] = await Promise.all([
    client.fetch<BrandRow[]>(`*[_type == "brand"] | order(name asc) {_id, name}`),
    client.fetch<Array<{brandRef: string | null; _id: string}>>(
      `*[_type == "product"] {"brandRef": brand._ref, _id}`,
    ),
  ])

  const productSets = new Map<string, Set<string>>()
  for (const product of products) {
    if (!product.brandRef) continue
    const brandId = product.brandRef
    if (!productSets.has(brandId)) productSets.set(brandId, new Set())
    productSets.get(brandId)!.add(baseId(product._id))
  }

  const brandItems = brands.map((brand) => {
    const count = productSets.get(brand._id)?.size ?? 0
    return S.listItem()
      .id(`brand-${brand._id}`)
      .icon(CubeIcon)
      .title(count > 0 ? `${brand.name} (${count})` : brand.name)
      .child(
        S.list()
          .id(`brand-${brand._id}-group`)
          .title(brand.name)
          .items([
            S.documentListItem().id(brand._id).schemaType('brand'),
            S.divider(),
            S.listItem()
              .id(`brand-${brand._id}-products`)
              .icon(PackageIcon)
              .title('Products')
              .child(
                S.component({
                  id: `brand-${brand._id}-products-pane`,
                  title: `${brand.name} products`,
                  options: {brandId: brand._id},
                  component: BrandProductList,
                }),
              ),
          ]),
      )
  })

  return S.list()
    .id('content')
    .title('Content')
    .items([
      S.listItem()
        .id('allProducts')
        .icon(PackageIcon)
        .title('Products')
        .schemaType('product')
        .child(S.documentTypeList('product').title('All products')),
      S.divider(),
      S.listItem()
        .id('brands')
        .icon(TagIcon)
        .title('Brands')
        .child(S.list().id('brandGroup').title('Brands').items(brandItems)),
    ])
}