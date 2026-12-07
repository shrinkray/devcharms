import { createClient } from "@sanity/client";
import type { Loader } from "astro/loaders";
import { checkPosts } from "./checkPosts";

const client = createClient({
  projectId: "b8pbhvji",
  dataset: "production",
  apiVersion: "2026-12-01",
  useCdn: false, // a build right after publishing must see the new content
  perspective: "published",
});

const query = `*[_type == "post"]{
  title,
  "slug": slug.current,
  author,
  datetime,
  description,
  tags,
  "featured": coalesce(featured, false),
  "ogImage": coalesce(ogUpload.asset->url, ogImage),
  "series": series->title,
  seriesPart,
  body
}`;

export const sanityPosts = (): Loader => ({
  name: "sanity-posts",
  load: async ({ store, parseData, renderMarkdown }) => {
    const posts = await client.fetch(query).catch((error) => {
      throw new Error(`Could not fetch posts from Sanity: ${error.message}`);
    });
    checkPosts(posts);

    store.clear();
    for (const { body, ...post } of posts) {
      // GROQ returns null for unset fields; the schema expects them left out.
      const set = Object.entries(post).filter(([, value]) => value);
      const data = await parseData({
        id: post.slug,
        data: { ...Object.fromEntries(set), featured: post.featured },
      });
      store.set({ id: post.slug, data, rendered: await renderMarkdown(body) });
    }
  },
});
