import {defineField, defineType} from 'sanity'

export const paymentProof = defineType({
  name: 'paymentProof',
  title: 'Payment screenshot',
  type: 'document',
  fields: [
    defineField({name: 'customerName', title: 'Customer name', type: 'string'}),
    defineField({name: 'phone', title: 'Phone', type: 'string'}),
    defineField({name: 'orderId', title: 'Order ID', type: 'string'}),
    defineField({name: 'note', title: 'Note', type: 'text', rows: 2}),
    defineField({name: 'screenshot', title: 'Screenshot', type: 'image'}),
    defineField({
      name: 'status',
      title: 'Status',
      type: 'string',
      initialValue: 'pending',
      options: {
        list: [
          {title: 'Pending check', value: 'pending'},
          {title: 'Verified', value: 'verified'},
          {title: 'Rejected', value: 'rejected'},
        ],
        layout: 'radio',
      },
    }),
    defineField({name: 'createdAt', title: 'Received', type: 'datetime', readOnly: true}),
  ],
  orderings: [{title: 'Newest', name: 'newest', by: [{field: 'createdAt', direction: 'desc'}]}],
  preview: {
    select: {name: 'customerName', phone: 'phone', status: 'status', media: 'screenshot'},
    prepare: ({name, phone, status, media}) => ({
      title: name || phone || 'Payment screenshot',
      subtitle: `${status ?? 'pending'} · ${phone ?? ''}`,
      media,
    }),
  },
})
