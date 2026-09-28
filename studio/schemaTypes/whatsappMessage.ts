import {defineField, defineType} from 'sanity'

export const whatsappMessage = defineType({
  name: 'whatsappMessage',
  title: 'WhatsApp message',
  type: 'document',
  fields: [
    defineField({name: 'phone', title: 'Phone', type: 'string', validation: (rule) => rule.required()}),
    defineField({name: 'message', title: 'Message', type: 'text', validation: (rule) => rule.required()}),
    defineField({
      name: 'direction',
      title: 'Direction',
      type: 'string',
      options: {list: [{title: 'Incoming', value: 'in'}, {title: 'Outgoing', value: 'out'}]},
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'timestamp',
      title: 'Timestamp',
      type: 'datetime',
      readOnly: true,
      initialValue: () => new Date().toISOString(),
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: {title: 'phone', subtitle: 'message', direction: 'direction', timestamp: 'timestamp'},
    prepare: ({title, subtitle, direction, timestamp}) => ({
      title: `${direction === 'in' ? 'Incoming' : 'Outgoing'} — ${title}`,
      subtitle: `${timestamp ? new Date(timestamp).toLocaleString() : ''} · ${subtitle}`,
    }),
  },
})
