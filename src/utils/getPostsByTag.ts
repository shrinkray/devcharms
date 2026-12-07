import { slufigyAll } from "./slugify";
import type { Post } from "../types";

const getPostsByTag = (posts: Post[], tag: string) =>
  posts.filter((post) => slufigyAll(post.frontmatter.tags).includes(tag));

export default getPostsByTag;
