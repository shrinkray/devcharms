import { slugifyStr } from "./slugify";
import type { Post } from "../types";

const getUniqueTags = (posts: Post[]) => [
  ...new Set(
    posts.flatMap((post) =>
      post.frontmatter.tags.map((tag) => slugifyStr(tag)),
    ),
  ),
];

export default getUniqueTags;
