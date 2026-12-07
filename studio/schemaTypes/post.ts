import {defineField, defineType} from 'sanity'

export const post = defineType({
  name: 'post',
  title: 'Post',
  type: 'document',
  fields: [
    defineField({name: 'title', type: 'string', validation: (r) => r.required()}),
    defineField({
      name: 'slug',
      type: 'slug',
      options: {source: 'title'},
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'author',
      type: 'string',
      initialValue: 'Greg Miller',
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'datetime',
      title: 'Publish date',
      type: 'datetime',
      initialValue: () => new Date().toISOString(),
      validation: (r) => r.required(),
    }),
    defineField({name: 'description', type: 'text', rows: 3, validation: (r) => r.required()}),
    defineField({
      name: 'tags',
      type: 'array',
      of: [{type: 'string'}],
      options: {layout: 'tags'},
      validation: (r) => r.required().min(1),
    }),
    defineField({name: 'series', type: 'reference', to: [{type: 'series'}]}),
    defineField({
      name: 'seriesPart',
      title: 'Part number',
      type: 'number',
      hidden: ({document}) => !document?.series,
      validation: (r) =>
        r
          .integer()
          .min(1)
          .custom((part, {document}) => (document?.series && !part ? 'Add the part number' : true)),
    }),
    defineField({name: 'featured', type: 'boolean', initialValue: false}),
    defineField({
      name: 'ogImage',
      title: 'Social image path',
      type: 'string',
      description: "A file in the site's public folder, such as /assets/x.png",
    }),
    defineField({
      name: 'ogUpload',
      title: 'Social image upload',
      type: 'image',
      description: 'Used instead of the path when set',
    }),
    defineField({name: 'body', type: 'markdown', validation: (r) => r.required()}),
  ],
  preview: {
    select: {title: 'title', series: 'series.title', part: 'seriesPart'},
    prepare: ({title, series, part}) => ({
      title,
      subtitle: series ? `${series} · Part ${part ?? '?'}` : undefined,
    }),
  },
  orderings: [{title: 'Newest', name: 'newest', by: [{field: 'datetime', direction: 'desc'}]}],
})
