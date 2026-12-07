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
  orderings: [{title: 'Newest', name: 'newest', by: [{field: 'datetime', direction: 'desc'}]}],
})
