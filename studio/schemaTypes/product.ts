import {defineField, defineType} from 'sanity'

export const product = defineType({
  name: 'product',
  title: 'Product',
  type: 'document',
  fieldsets: [
    {
      name: 'more',
      title: 'More options (optional)',
      description: 'Collection, tagline, extra photos and other details.',
      options: {collapsible: true, collapsed: true},
    },
  ],
  fields: [
    // ── The basics ─────────────────────────────────────────────
    defineField({
      name: 'image',
      title: 'Product photo',
      type: 'image',
      description:
        'One clear photo of the product. A transparent PNG (no background) looks best in the 3D showcase, but any photo works.',
      options: {hotspot: true},
    }),
    defineField({
      name: 'name',
      title: 'Name',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'price',
      title: 'Price (PKR)',
      type: 'number',
      description: 'Main price. If you add quantity options below, each option uses its own price.',
      validation: (rule) => rule.required().positive(),
    }),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'text',
      rows: 4,
      description: 'Shown on the product page when a customer clicks "View product".',
    }),

    defineField({
      name: 'sizes',
      title: 'Quantity options',
      type: 'array',
      description: 'Optional. Add each quantity you sell with its own price, e.g. 500 ml → Rs 3000, 1 L → Rs 5500, 2 L → Rs 10500. Leave empty if there is only one.',
      of: [
        {
          type: 'object',
          fields: [
            defineField({
              name: 'size',
              title: 'Quantity',
              type: 'string',
              description: 'e.g. "1 L", "2 L", "500 ml" or "1 kg"',
            }),
            defineField({
              name: 'price',
              title: 'Price (PKR)',
              type: 'number',
            }),
            defineField({
              name: 'stock',
              title: 'Stock',
              type: 'number',
              initialValue: 20,
            }),
          ],
          preview: {
            select: {title: 'size', price: 'price', stock: 'stock'},
            prepare: ({title, price, stock}) => ({
              title: title || 'Quantity',
              subtitle: `Rs ${price ?? '—'} · ${stock ?? 0} in stock`,
            }),
          },
        },
      ],
    }),
    // ── More options ───────────────────────────────────────────
    defineField({
      name: 'tagline',
      title: 'Tagline',
      type: 'string',
      fieldset: 'more',
      description: 'Short line under the name, e.g. "The king of honeys".',
    }),
    defineField({
      name: 'category',
      title: 'Category',
      type: 'string',
      fieldset: 'more',
      options: {
        list: [
          {title: 'Honey', value: 'honey'},
          {title: 'Olive oil', value: 'olive oil'},
          {title: 'Oils', value: 'oils'},
          {title: 'Ghee', value: 'ghee'},
          {title: 'Herbs & spices', value: 'herbs'},
          {title: 'Other', value: 'other'},
        ],
      },
    }),
    defineField({
      name: 'brand',
      title: 'Collection',
      type: 'reference',
      to: [{type: 'brand'}],
      fieldset: 'more',
      description:
        'Optional. Groups products on the home page (e.g. "Pure Honey"). Products without one appear under "All products".',
    }),
    defineField({
      name: 'slug',
      title: 'Web address (slug)',
      type: 'slug',
      fieldset: 'more',
      description:
        'Optional. Click Generate for a nice link like /products/sidr-honey. Lowercase letters, numbers and hyphens only.',
      options: {source: 'name', maxLength: 96},
      validation: (rule) =>
        rule.custom((slug) => {
          const value = slug?.current
          if (!value || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) return true
          return 'Use lowercase letters, numbers and hyphens only, e.g. "sidr-honey".'
        }),
    }),
    defineField({
      name: 'colors',
      title: 'Extra photos / variants',
      type: 'array',
      fieldset: 'more',
      description: 'Optional extra photos, grouped by variant (e.g. "Glass jar", "Tin").',
      of: [
        {
          type: 'object',
          fields: [
            defineField({name: 'name', title: 'Variant name', type: 'string'}),
            defineField({
              name: 'images',
              title: 'Images',
              type: 'array',
              of: [{type: 'image', options: {hotspot: true}}],
            }),
          ],
        },
      ],
    }),
    defineField({
      name: 'isPublished',
      title: 'Show on website',
      type: 'boolean',
      fieldset: 'more',
      description: 'Turn off to hide this product without deleting it.',
      initialValue: true,
    }),
    // Legacy fields from the old store, kept so old data still loads.
    defineField({name: 'frontImage', type: 'image', hidden: true}),
    defineField({name: 'backImage', type: 'image', hidden: true}),
  ],
  preview: {
    select: {title: 'name', price: 'price', media: 'image', fallback: 'colors.0.images.0'},
    prepare: ({title, price, media, fallback}) => ({
      title: title || 'Untitled product',
      subtitle: price ? `Rs ${price}` : 'No price yet',
      media: media || fallback,
    }),
  },
})
