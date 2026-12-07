import type { Post } from "../types";

const getSortedPosts = (posts: Post[]) =>
  [...posts].sort(
    (a, b) =>
      Math.floor(new Date(b.frontmatter.datetime).getTime() / 1000) -
      Math.floor(new Date(a.frontmatter.datetime).getTime() / 1000),
  );

export default getSortedPosts;
