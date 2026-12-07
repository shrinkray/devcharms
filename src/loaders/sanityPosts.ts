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
    for (const { body, ogImage, ...post } of posts) {
      const data = await parseData({
        id: post.slug,
        data: ogImage ? { ...post, ogImage } : post,
      });
      store.set({ id: post.slug, data, rendered: await renderMarkdown(body) });
    }
  },
});
