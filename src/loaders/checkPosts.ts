import { slug as slugger } from "github-slugger";

const required = [
  "title",
  "slug",
  "author",
  "datetime",
  "description",
  "tags",
  "body",
] as const;

export function checkPosts(posts: Record<string, any>[]) {
  if (posts.length === 0) throw new Error("Sanity returned no posts");

  const seen = new Set<string>();
  for (const post of posts) {
    const missing = required.filter((field) => !post[field]?.length);
    if (missing.length) {
      throw new Error(
        `Post "${post.slug ?? post.title}" is missing: ${missing.join(", ")}`,
      );
    }
    const url = slugger(post.slug);
    if (seen.has(url)) throw new Error(`Two posts have the same slug: ${url}`);
    seen.add(url);
  }
}
