import {defineField, defineType} from 'sanity'

export const order = defineType({
  name: 'order',
  title: 'Order',
  type: 'document',
  fields: [
    defineField({
      name: 'orderId',
      title: 'Order ID',
      type: 'string',
      readOnly: true,
      initialValue: () =>
        `${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'customerName',
      title: 'Customer name',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'email',
      title: 'Email',
      type: 'email',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'phone',
      title: 'Phone',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'address',
      title: 'Address',
      type: 'text',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'note',
      title: 'Note',
      type: 'text',
    }),
    defineField({
      name: 'items',
      title: 'Items',
      type: 'array',
      validation: (rule) => rule.required().min(1),
      of: [
        {
          type: 'object',
          fields: [
            defineField({name: 'productName', title: 'Product name', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'slug', title: 'Slug', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'color', title: 'Color', type: 'string'}),
            defineField({name: 'size', title: 'Size', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'price', title: 'Unit price', type: 'number', validation: (rule) => rule.required().min(0)}),
            defineField({name: 'quantity', title: 'Quantity', type: 'number', validation: (rule) => rule.required().integer().positive()}),
          ],
          preview: {
            select: {title: 'productName', subtitle: 'size', quantity: 'quantity'},
            prepare: ({title, subtitle, quantity}) => ({
              title: `${title} × ${quantity}`,
              subtitle,
            }),
          },
        },
      ],
    }),
    defineField({
      name: 'subtotal',
      title: 'Subtotal',
      type: 'number',
      validation: (rule) => rule.required().min(0),
    }),
    defineField({
      name: 'paymentMethod',
      title: 'Payment method',
      type: 'string',
      options: {
        list: [
          {title: 'Cash on delivery', value: 'cod'},
          {title: 'JazzCash', value: 'jazzcash'},
          {title: 'Easypaisa', value: 'easypaisa'},
        ],
      },
      initialValue: 'cod',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'transactionId',
      title: 'Transaction ID (TID)',
      type: 'string',
      description: 'Sent by the customer for JazzCash / Easypaisa. Check it in your wallet app.',
      hidden: ({document}) => document?.paymentMethod === 'cod',
    }),
    defineField({
      name: 'paymentStatus',
      title: 'Payment status',
      type: 'string',
      options: {
        list: [
          {title: 'Cash on delivery', value: 'cod'},
          {title: 'Pending verification', value: 'pending'},
          {title: 'Paid (verified)', value: 'paid'},
          {title: 'Payment not found', value: 'failed'},
        ],
        layout: 'radio',
      },
      initialValue: 'cod',
    }),
    defineField({
      name: 'status',
      title: 'Status',
      type: 'string',
      options: {
        list: [
          {title: 'New', value: 'new'},
          {title: 'Confirmed', value: 'confirmed'},
          {title: 'Shipped', value: 'shipped'},
          {title: 'Delivered', value: 'delivered'},
          {title: 'Cancelled', value: 'cancelled'},
        ],
      },
      initialValue: 'new',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'createdAt',
      title: 'Created at',
      type: 'datetime',
      readOnly: true,
      initialValue: () => new Date().toISOString(),
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: {title: 'orderId', customerName: 'customerName', status: 'status', createdAt: 'createdAt'},
    prepare: ({title, customerName, status, createdAt}) => ({
      title: `${title} — ${customerName}`,
      subtitle: `${status} · ${createdAt ? new Date(createdAt).toLocaleString() : ''}`,
    }),
  },
})
