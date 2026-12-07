import assert from "node:assert/strict";
import { test } from "node:test";
import { checkPosts } from "../src/loaders/checkPosts.ts";

const good = {
  title: "A",
  slug: "a",
  author: "G",
  datetime: "2026-01-01T00:00:00Z",
  description: "d",
  tags: ["x"],
  featured: false,
  body: "text",
};

test("accepts complete posts", () => {
  assert.doesNotThrow(() => checkPosts([good]));
});

test("rejects an empty result", () => {
  assert.throws(() => checkPosts([]), /no posts/);
});

test("names a missing field", () => {
  assert.throws(() => checkPosts([{ ...good, body: null }]), /"a".*body/);
});

test("rejects slugs that make the same URL", () => {
  assert.throws(() => checkPosts([good, { ...good, slug: "A" }]), /same slug/);
});
