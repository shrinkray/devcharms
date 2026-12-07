import type { Frontmatter, Post } from "../types";

const getSeries = (posts: Post[], current: Frontmatter) => {
  if (!current.series || !current.seriesPart) return null;

  const parts = posts
    .map((post) => post.frontmatter)
    .filter((post) => post.series === current.series && post.seriesPart)
    .sort((a, b) => a.seriesPart! - b.seriesPart!);

  return {
    title: current.series,
    parts,
    // The highest published number, so a gap never reads "Part 3 of 2".
    total: Math.max(...parts.map((post) => post.seriesPart!)),
  };
};

export { getSeries };
