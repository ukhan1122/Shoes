/**
 * ONE-OFF SCRIPT — SHOHRAT Comfort Clog
 *
 * Real product data, not dummy/placeholder. This script:
 *   1. Ensures the SHOHRAT brand exists (slug "shohrat", no logo).
 *   2. Uploads the two local product photos (black-side, black-top) as assets.
 *   3. Creates the "SHOHRAT Comfort Clog" product with those photos listed
 *      under a single "Black" color entry, and sizes 7–18 (stock 10 each).
 *
 * Re-running is safe: it reuses the existing brand and re-creates the product
 * (deleting any previous version of it plus its uploaded assets first).
 *
 * Run from studio/ with:
 *   npx sanity exec add-product-shohrat.ts --with-user-token
 *
 * PATTERN FOR FUTURE PRODUCTS: copy this file, then change BRAND and PRODUCT
 * (name, slug, price, category, images, sizes, description). Uploaded photos
 * are stored in a "colors" entry; the website renders colors[0].images.
 */
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'

import {getCliClient} from 'sanity/cli'

const client = getCliClient({apiVersion: '2024-01-01'})

const BRAND = {
  name: 'SHOHRAT',
  slug: 'shohrat',
} as const

const PRODUCT = {
  name: 'SHOHRAT Comfort Clog',
  slug: 'shohrat-comfort-clog',
  price: 1099,
  category: 'men',
  description: 'Everyday comfort clog in black, sized for the whole range.',
  colors: [
    {
      name: 'Black',
images: [
            {
              path: 'product-photos/shohrat/black-side.png.png',
              filename: 'shohrat-comfort-clog-black-side.png',
            },
            {
              path: 'product-photos/shohrat/black-top.png.png',
              filename: 'shohrat-comfort-clog-black-top.png',
            },
          ],
    },
  ],
  sizes: Array.from({length: 12}, (_, i) => ({size: `${i + 7}`, stock: 10})),
  isPublished: true,
} as const

function hexId(seed: string): string {
  return createHash('sha1').update(seed).digest('hex').slice(0, 8)
}

async function uploadImage(path: string, filename: string): Promise<string> {
  const buffer = readFileSync(join(process.cwd(), path))
  const contentType =
    buffer[0] === 0xff && buffer[1] === 0xd8 ? 'image/jpeg' : 'image/png'
  const asset = await client.assets.upload('image', buffer, {
    filename,
    contentType,
  })
  return asset._id
}

async function ensureBrand(): Promise<string> {
  const existing = await client.fetch<{_id: string} | null>(
    '*[_type == "brand" && slug.current == $slug][0] {_id}',
    {slug: BRAND.slug},
  )
  if (existing) {
    console.log(`Brand ${BRAND.name} already exists -> ${existing._id}`)
    return existing._id
  }
  const created = await client.create({
    _type: 'brand',
    name: BRAND.name,
    slug: {_type: 'slug', current: BRAND.slug},
  })
  console.log(`Created brand ${BRAND.name} -> ${created._id}`)
  return created._id
}

async function imageRefsOf(doc: {
  colors?: Array<{images?: Array<{asset?: {_ref?: string}}>}>
  frontImage?: {asset?: {_ref?: string}}
  backImage?: {asset?: {_ref?: string}}
}): Promise<string[]> {
  const refs: string[] = []
  for (const color of doc.colors ?? []) {
    for (const img of color.images ?? []) {
      if (img.asset?._ref) refs.push(img.asset._ref)
    }
  }
  if (doc.frontImage?.asset?._ref) refs.push(doc.frontImage.asset._ref)
  if (doc.backImage?.asset?._ref) refs.push(doc.backImage.asset._ref)
  return refs
}

async function deleteExistingProduct(): Promise<void> {
  const existing = await client.fetch<
    Array<{
      _id: string
      colors?: Array<{images?: Array<{asset?: {_ref?: string}}>}>
      frontImage?: {asset?: {_ref?: string}}
      backImage?: {asset?: {_ref?: string}}
    }>
  >('*[_type == "product" && slug.current == $slug]', {slug: PRODUCT.slug})
  for (const doc of existing) {
    const refs = await imageRefsOf(doc)
    await client.delete(doc._id)
    for (const ref of refs) {
      await client.delete(ref).catch(() => {})
    }
    console.log(`Deleted previous product ${doc._id} (and its images)`)
  }
}

async function main(): Promise<void> {
  const brandId = await ensureBrand()

  const uploaded = await Promise.all(
    PRODUCT.colors.flatMap((color) =>
      color.images.map(async (img) => {
        const assetId = await uploadImage(img.path, img.filename)
        console.log(`Uploaded ${img.filename} -> ${assetId}`)
        return {color, img, assetId}
      }),
    ),
  )

  await deleteExistingProduct()

  const sizes = PRODUCT.sizes.map((s) => ({
    _key: `${PRODUCT.slug}-size-${s.size}`,
    size: s.size,
    stock: s.stock,
  }))

  const colors = PRODUCT.colors.map((color) => ({
    _key: `${PRODUCT.slug}-color-${hexId(color.name)}`,
    name: color.name,
    images: color.images.map((img) => ({
      _key: `${PRODUCT.slug}-${hexId(img.filename)}`,
      _type: 'image',
      asset: {
        _type: 'reference',
        _ref: uploaded.find((u) => u.img === img)!.assetId,
      },
    })),
  }))

  const product = await client.create({
    _type: 'product',
    name: PRODUCT.name,
    slug: {_type: 'slug', current: PRODUCT.slug},
    price: PRODUCT.price,
    category: PRODUCT.category,
    description: PRODUCT.description,
    colors,
    sizes,
    brand: {_type: 'reference', _ref: brandId},
    isPublished: PRODUCT.isPublished,
  })
  console.log(`Created product ${PRODUCT.name} -> ${product._id}`)

  /* ------------------------------------------------------------- verify */
  const verified = await client.fetch<{
    _id: string
    name: string
    price: number
    category: string
    isPublished: boolean
    'slug': string
    sizes: Array<{size: string; stock: number}>
    colors: Array<{name: string; images: Array<{asset: {_ref: string}}>}>
    brand: {name: string; 'slug': string}
  }>(
    `*[_type == "product" && slug.current == $slug][0] {
      _id,
      name,
      price,
      category,
      isPublished,
      "slug": slug.current,
      sizes,
      colors[] { name, images },
      brand-> { name, "slug": slug.current }
    }`,
    {slug: PRODUCT.slug},
  )
  if (!verified) throw new Error('Verification failed: product not found')

  const expected = PRODUCT.sizes.map((s) => s.size).join(',')
  const actual = verified.sizes.map((s) => s.size).join(',')
  const sizeCountOk =
    verified.sizes.length === PRODUCT.sizes.length && expected === actual
  const priceOk = verified.price === PRODUCT.price
  const categoryOk = verified.category === PRODUCT.category
  const publishedOk = verified.isPublished === PRODUCT.isPublished
  const colorOk =
    verified.colors.length === 1 &&
    verified.colors[0].name === PRODUCT.colors[0].name &&
    verified.colors[0].images.length === PRODUCT.colors[0].images.length
  const brandOk = verified.brand.slug === BRAND.slug

  console.log('')
  console.log('=== VERIFICATION ===')
  console.log(`brand:    ${verified.brand.name} (slug: ${verified.brand.slug}) (ok: ${brandOk})`)
  console.log(`product:  ${verified.name} (${verified._id})`)
  console.log(`price:    ${verified.price} (ok: ${priceOk})`)
  console.log(`category: ${verified.category} (ok: ${categoryOk})`)
  console.log(`sizes:    ${actual}  (ok: ${sizeCountOk})`)
  console.log(`colors:   ${verified.colors.map((c) => c.name).join(',')} with ${verified.colors[0].images.length} image(s) (ok: ${colorOk})`)
  console.log(`published: ${verified.isPublished} (ok: ${publishedOk})`)
  console.log(`Asset refs: ${verified.colors[0].images.map((i) => i.asset._ref).join(', ')}`)

  if (!(brandOk && sizeCountOk && priceOk && categoryOk && publishedOk && colorOk)) {
    throw new Error('Verification failed — see output above')
  }
  console.log('All checks passed. SHOHRAT Comfort Clog is live.')
}

main()
  .then(() => {
    console.log('Done.')
    process.exit(0)
  })
  .catch((err) => {
    console.error('add-product-shohrat failed:', err)
    process.exit(1)
  })