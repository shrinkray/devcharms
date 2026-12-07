import {defineField, defineType} from 'sanity'

export const series = defineType({
  name: 'series',
  title: 'Series',
  type: 'document',
  fields: [defineField({name: 'title', type: 'string', validation: (r) => r.required()})],
})
