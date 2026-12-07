import { getCollection } from "astro:content";
import type { Post } from "src/types";

const entries = await getCollection("posts");

export const allPosts: Post[] = entries
  .sort((a, b) => a.id.localeCompare(b.id))
  .map(({ data, rendered }) => ({
    frontmatter: data,
    html: rendered?.html ?? "",
    headings: (rendered?.metadata?.headings ?? []).map(({ text }) => text),
  }));
