import assert from "node:assert/strict";
import { test } from "node:test";
import { getSeries } from "../src/utils/getSeries.ts";

const post = (slug: string, series?: string, seriesPart?: number) =>
  ({
    frontmatter: { slug, title: slug, series, seriesPart },
    html: "",
    headings: [],
  }) as any;

test("lists the published parts of one series in order", () => {
  const posts = [post("c", "D", 3), post("x", "Other", 1), post("a", "D", 1)];
  const result = getSeries(posts, posts[0].frontmatter);
  assert.deepEqual(
    result?.parts.map((part) => part.slug),
    ["a", "c"],
  );
  assert.equal(result?.total, 3);
});

test("a post outside a series has none", () => {
  assert.equal(getSeries([post("a")], post("a").frontmatter), null);
});
