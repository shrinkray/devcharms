import matter from 'gray-matter'

export function toDocument(source: string) {
  const {data, content} = matter(source)
  const id = `post-${data.slug}`

  return {
    _id: data.draft ? `drafts.${id}` : id,
    _type: 'post',
    title: data.title as string,
    slug: {_type: 'slug', current: data.slug as string},
    author: data.author as string,
    datetime: new Date(data.datetime).toISOString().replace('.000Z', 'Z'),
    description: data.description as string,
    tags: data.tags as string[],
    featured: Boolean(data.featured),
    ogImage: data.ogImage as string,
    body: content,
  }
}
