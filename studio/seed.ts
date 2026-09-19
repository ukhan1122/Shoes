/**
 * SEED SCRIPT — DUMMY / PLACEHOLDER DATA FOR PREVIEW ONLY.
 *
 * This script generates solid-color placeholder PNGs locally, uploads them to
 * Sanity, and creates 3 dummy brands + 9 dummy products so the homepage can be
 * previewed with content.
 *
 * ALL data created by this script is temporary and should be deleted once real
 * photos/names are available. See the DUMMY DATA list printed at the end of the
 * run (and at the bottom of this file).
 *
 * Run from studio/ with:
 *   npx sanity exec seed.ts --with-user-token
 */
import {createHash} from 'node:crypto'
import {deflateSync} from 'node:zlib'

import {getCliClient} from 'sanity/cli'

const client = getCliClient({apiVersion: '2024-01-01'})

/* ---------------------------------------------------------------- PNG utils */

let crcTable: Int32Array | null = null

function crc32(buf: Buffer): number {
  if (!crcTable) {
    crcTable = new Int32Array(256)
    for (let n = 0; n < 256; n++) {
      let c = n
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
      crcTable[n] = c
    }
  }
  let crc = -1
  for (let i = 0; i < buf.length; i++) {
    crc = (crc >>> 8) ^ crcTable[(crc ^ buf[i]) & 0xff]
  }
  return (crc ^ -1) >>> 0
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const typeBuf = Buffer.from(type, 'ascii')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0)
  return Buffer.concat([len, typeBuf, data, crc])
}

function solidPng(width: number, height: number, hex: string): Buffer {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  const stride = width * 3 + 1
  const raw = Buffer.alloc(height * stride)
  for (let y = 0; y < height; y++) {
    const rowStart = y * stride
    raw[rowStart] = 0 // filter: none
    for (let x = 0; x < width; x++) {
      const p = rowStart + 1 + x * 3
      raw[p] = r
      raw[p + 1] = g
      raw[p + 2] = b
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 2 // color type: truecolor
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0)),
  ])
}

async function uploadPng(buffer: Buffer, filename: string): Promise<string> {
  const asset = await client.assets.upload('image', buffer, {
    filename,
    contentType: 'image/png',
  })
  return asset._id
}

function hexId(seed: string): string {
  return createHash('sha1').update(seed).digest('hex').slice(0, 8)
}

/* ---------------------------------------------------------------- dummy data */
/* NOTE: everything here is placeholder. Delete these documents from Sanity
   Studio once real products exist. */

const DUMMY_BRANDS = [
  {name: 'Run Series', slug: 'run-series', logoColor: '#1e3a8a'},
  {name: 'Comfort Walk', slug: 'comfort-walk', logoColor: '#0f766e'},
  {name: 'AJM Style', slug: 'ajm-style', logoColor: '#b45309'},
] as const

const placeholderNote =
  'DUMMY DATA — placeholder product. Delete this document and replace with the real product once photos are available.'

const SIZE_SETS = {
  six: [
    {size: 'UK 7', stock: 4},
    {size: 'UK 8', stock: 7},
    {size: 'UK 9', stock: 12},
    {size: 'UK 10', stock: 6},
    {size: 'UK 11', stock: 3},
    {size: 'UK 12', stock: 8},
  ],
  seven: [
    {size: 'UK 7', stock: 3},
    {size: 'UK 8', stock: 6},
    {size: 'UK 9', stock: 9},
    {size: 'UK 10', stock: 5},
    {size: 'UK 11', stock: 7},
    {size: 'UK 12', stock: 2},
    {size: 'UK 13', stock: 4},
  ],
  women: [
    {size: 'UK 4', stock: 8},
    {size: 'UK 5', stock: 12},
    {size: 'UK 6', stock: 10},
    {size: 'UK 7', stock: 7},
    {size: 'UK 8', stock: 5},
    {size: 'UK 9', stock: 2},
  ],
} as const

const DUMMY_PRODUCTS = [
  {
    brandSlug: 'run-series',
    name: 'Pulse Tempo Runner',
    slug: 'pulse-tempo-runner',
    price: 4999,
    category: 'sports',
    frontColor: '#1e293b',
    backColor: '#0f172a',
    sizes: SIZE_SETS.six,
    description: `${placeholderNote} Lightweight daily trainer with a responsive midsole.`,
  },
  {
    brandSlug: 'run-series',
    name: 'Stride Air Zoom',
    slug: 'stride-air-zoom',
    price: 5999,
    category: 'sports',
    frontColor: '#7f1d1d',
    backColor: '#450a0a',
    sizes: SIZE_SETS.seven,
    description: `${placeholderNote} Fast-feeling road shoe built for tempo miles.`,
  },
  {
    brandSlug: 'run-series',
    name: 'Trail Blaze GTX',
    slug: 'trail-blaze-gtx',
    price: 6499,
    category: 'sports',
    frontColor: '#14532d',
    backColor: '#052e16',
    sizes: SIZE_SETS.seven,
    description: `${placeholderNote} Grip-first trail runner for off-road days.`,
  },
  {
    brandSlug: 'comfort-walk',
    name: 'Cloud Step Walker',
    slug: 'cloud-step-walker',
    price: 2999,
    category: 'women',
    frontColor: '#78716c',
    backColor: '#57534e',
    sizes: SIZE_SETS.women,
    description: `${placeholderNote} All-day cushioning for long walks.`,
  },
  {
    brandSlug: 'comfort-walk',
    name: 'All-Day Soft Walker',
    slug: 'all-day-soft-walker',
    price: 3499,
    category: 'men',
    frontColor: '#1e3a8a',
    backColor: '#172554',
    sizes: SIZE_SETS.six,
    description: `${placeholderNote} Flexible everyday comfort from morning to night.`,
  },
  {
    brandSlug: 'comfort-walk',
    name: 'Feather Street Step',
    slug: 'feather-street-step',
    price: 2599,
    category: 'women',
    frontColor: '#0f766e',
    backColor: '#115e59',
    sizes: SIZE_SETS.women,
    description: `${placeholderNote} Featherlight casual wear with soft soles.`,
  },
  {
    brandSlug: 'ajm-style',
    name: 'Grand Court Low',
    slug: 'grand-court-low',
    price: 4299,
    category: 'men',
    frontColor: '#b91c1c',
    backColor: '#7f1d1d',
    sizes: SIZE_SETS.six,
    description: `${placeholderNote} Classic court silhouette in clean leather.`,
  },
  {
    brandSlug: 'ajm-style',
    name: 'Metro Suede Classic',
    slug: 'metro-suede-classic',
    price: 5299,
    category: 'men',
    frontColor: '#92400e',
    backColor: '#78350f',
    sizes: SIZE_SETS.six,
    description: `${placeholderNote} Suede low-tops with a laid-back finish.`,
  },
  {
    brandSlug: 'ajm-style',
    name: 'Downtown Loafer Crew',
    slug: 'downtown-loafer-crew',
    price: 4799,
    category: 'women',
    frontColor: '#27272a',
    backColor: '#18181b',
    sizes: SIZE_SETS.women,
    description: `${placeholderNote} Sleek loafer styling for everyday outfit pairing.`,
  },
] as const

/* ---------------------------------------------------------------- cleanup */
/* Delete any previously-seeded dummy documents (and their uploaded assets) so
   re-running the script always produces a clean, predictable state. */

async function deleteDummyProducts(): Promise<void> {
  const slugs = DUMMY_PRODUCTS.map((p) => p.slug)
  const docs = await client.fetch<Array<Record<string, unknown>>>(
    '*[_type == "product" && slug.current in $slugs]',
    {slugs},
  )
  for (const doc of docs) {
    const image = doc.frontImage as {asset?: {_ref?: string}} | undefined
    const back = doc.backImage as {asset?: {_ref?: string}} | undefined
    await client.delete(doc._id as string)
    for (const ref of [image?.asset?._ref, back?.asset?._ref]) {
      if (ref) await client.delete(ref).catch(() => {})
    }
  }
}

async function deleteDummyBrands(): Promise<void> {
  const slugs = DUMMY_BRANDS.map((b) => b.slug)
  const docs = await client.fetch<Array<Record<string, unknown>>>(
    '*[_type == "brand" && slug.current in $slugs]',
    {slugs},
  )
  for (const doc of docs) {
    const logo = doc.logo as {asset?: {_ref?: string}} | undefined
    await client.delete(doc._id as string)
    const ref = logo?.asset?._ref
    if (ref) await client.delete(ref).catch(() => {})
  }
}

/* ------------------------------------------------------------------- seed */

async function main(): Promise<void> {
  console.log('Cleaning up previous dummy documents...')
  await deleteDummyProducts()
  await deleteDummyBrands()

  const brandRefs = new Map<string, string>()

  console.log('Creating dummy brands...')
  for (const brand of DUMMY_BRANDS) {
    const logoBuffer = solidPng(400, 400, brand.logoColor)
    const logoAsset = await uploadPng(logoBuffer, `dummy-logo-${brand.slug}.png`)
    const created = await client.create({
      _type: 'brand',
      name: brand.name,
      slug: {_type: 'slug', current: brand.slug},
      logo: {_type: 'image', asset: {_type: 'reference', _ref: logoAsset}},
    })
    brandRefs.set(brand.slug, created._id)
    console.log(`  brand: ${brand.name} -> ${created._id}`)
  }

  console.log('Creating dummy products...')
  for (const product of DUMMY_PRODUCTS) {
    const frontBuffer = solidPng(800, 1000, product.frontColor)
    const backBuffer = solidPng(800, 1000, product.backColor)
    const frontAsset = await uploadPng(frontBuffer, `dummy-front-${product.slug}.png`)
    const backAsset = await uploadPng(backBuffer, `dummy-back-${product.slug}.png`)
    const brandRef = brandRefs.get(product.brandSlug)
    if (!brandRef) throw new Error(`Missing brand ref for ${product.slug}`)
    const created = await client.create({
      _type: 'product',
      name: product.name,
      slug: {_type: 'slug', current: product.slug},
      price: product.price,
      category: product.category,
      description: product.description,
      frontImage: {_type: 'image', asset: {_type: 'reference', _ref: frontAsset}},
      backImage: {_type: 'image', asset: {_type: 'reference', _ref: backAsset}},
      sizes: product.sizes.map((s) => ({
        _key: `${product.slug}-${hexId(s.size)}`,
        size: s.size,
        stock: s.stock,
      })),
      brand: {_type: 'reference', _ref: brandRef},
      isPublished: true,
    })
    console.log(`  product: ${product.name} (${product.brandSlug}) -> ${created._id}`)
  }

  console.log('')
  console.log('=== DUMMY DATA CREATED — DELETE THESE AFTER REAL PHOTOS EXIST ===')
  for (const b of DUMMY_BRANDS) {
    console.log(`brand: ${b.name} (slug: ${b.slug})`)
  }
  for (const p of DUMMY_PRODUCTS) {
    console.log(`product: ${p.name} (slug: ${p.slug}, brand: ${p.brandSlug}, price: ${p.price})`)
  }
}

main()
  .then(() => {
    console.log('Seed complete.')
    process.exit(0)
  })
  .catch((err) => {
    console.error('Seed failed:', err)
    process.exit(1)
  })