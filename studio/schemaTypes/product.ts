import {defineField, defineType} from 'sanity'

export const product = defineType({
  name: 'product',
  title: 'Product',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Name',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      description:
        'URL identifier: lowercase letters, numbers, and hyphens only (e.g. "classic-white-runners"). Auto-generated from the name.',
      options: {
        source: 'name',
        maxLength: 96,
      },
      validation: (rule) =>
        rule
          .required()
          .custom((slug) => {
            const value = slug?.current
            if (!value) return true
            if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) return true
            return 'Slug may only contain lowercase letters, numbers, and hyphens (no spaces, uppercase letters, or special characters). e.g. "classic-white-runners".'
          }),
    }),
    defineField({
      name: 'price',
      title: 'Price (PKR)',
      type: 'number',
      validation: (rule) => rule.required().positive(),
    }),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'text',
      rows: 5,
    }),
    defineField({
      name: 'category',
      title: 'Category',
      type: 'string',
      options: {
        list: [
          {title: 'Men', value: 'men'},
          {title: 'Women', value: 'women'},
          {title: 'Kids', value: 'kids'},
          {title: 'Sports', value: 'sports'},
        ],
      },
    }),
    defineField({
      name: 'brand',
      title: 'Brand',
      type: 'reference',
      to: [{type: 'brand'}],
      description: 'Which brand this product belongs to.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'colors',
      title: 'Colors',
      type: 'array',
      description:
        'Product colorways. Each entry lists the images for that color and is the preferred image source for the website.',
      of: [
        {
          type: 'object',
          fields: [
            defineField({
              name: 'name',
              title: 'Color name',
              type: 'string',
              description: 'e.g. "Black"',
            }),
            defineField({
              name: 'images',
              title: 'Images',
              type: 'array',
              of: [
                {
                  type: 'image',
                  options: {
                    hotspot: true,
                  },
                },
              ],
              validation: (rule) => rule.min(1),
            }),
          ],
        },
      ],
    }),
    defineField({
      name: 'frontImage',
      title: 'Front image',
      type: 'image',
      description:
        'Legacy fallback for the product card and product page. Prefer configuring images under Colors.',
      options: {
        hotspot: true,
      },
    }),
    defineField({
      name: 'backImage',
      title: 'Back image',
      type: 'image',
      description: 'Legacy fallback shown on hover (desktop) and on the product page.',
      options: {
        hotspot: true,
      },
    }),
    defineField({
      name: 'sizes',
      title: 'Sizes',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            defineField({
              name: 'size',
              title: 'Size',
              type: 'string',
              description: 'e.g. "UK 7"',
            }),
            defineField({
              name: 'stock',
              title: 'Stock',
              type: 'number',
              description: 'How many units are in stock.',
            }),
          ],
        },
      ],
    }),
    defineField({
      name: 'isPublished',
      title: 'Published',
      type: 'boolean',
      description: 'Uncheck to hide this product from the website without deleting it.',
      initialValue: true,
    }),
  ],
})