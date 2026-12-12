import {defineField, defineType} from 'sanity'

export const brand = defineType({
  name: 'brand',
  title: 'Collection',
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
      description: 'URL identifier, e.g. "pure-honey". Auto-generated from the name.',
      options: {
        source: 'name',
        maxLength: 96,
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'logo',
      title: 'Logo',
      type: 'image',
      description: 'Shown as the section heading mark on the homepage.',
      options: {
        hotspot: true,
      },
    }),
  ],
})