# Sanity Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Write and publish DevCharms posts in a Sanity Studio, in Markdown, with the site still built statically by Astro.

**Architecture:** A Studio in `studio/` owns a `post` document type. An Astro content loader fetches published posts at build time and renders them with Astro's Markdown renderer. `src/utils/allPosts.ts` adapts the collection to the shape the pages already use.

**Tech Stack:** Astro 7.4, Sanity Studio 6, `sanity-plugin-markdown`, `@sanity/client`, pnpm 11, `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-07-sanity-migration-design.md`

## Global Constraints

- Sanity project `b8pbhvji`, organization `o0jqf4quu`, dataset `production`.
- Studio folder is `studio/`, with its own `package.json`, lockfile and `pnpm-workspace.yaml`.
- Never loosen the pnpm security settings to make an install pass. Review each blocked build script; stop and ask on a trust-policy failure.
- Post URLs and appearance don't change.
- No token is committed or stored in the repo.
- `src/contents/` is not deleted or edited.
- Stage files by name. Never `git add -A`: `.cursor/`, `.pnpm-store/` and `AGENTS.md` are untracked and stay out.

---

### Task 1: Branch and baseline

**Files:**

- Modify: `.gitignore`

**Interfaces:**

- Produces: `.migration-baseline/`, a copy of `dist/` from the Markdown site.

- [x] **Step 1: Domain posts.** The three are not ready to go live and are marked `draft: true`. Leave them and their files in `public/` uncommitted.

- [ ] **Step 2: Branch**

```bash
git switch -c feat/sanity-cms
```

- [ ] **Step 3: Ignore migration and Studio output.** Append to `.gitignore`:

```gitignore

.pnpm-store/
.migration-baseline/
studio/node_modules/
studio/dist/
studio/.sanity/
```

- [ ] **Step 4: Commit the spec and plan**

```bash
git add .gitignore docs/superpowers
git commit -m "docs: plan the Sanity migration"
```

- [ ] **Step 5: Build and keep the baseline**

```bash
pnpm build
```

```bash
cp -R dist .migration-baseline
```

Expected: build succeeds and `.migration-baseline/rss.xml` exists.

---

### Task 2: Studio and `post` schema

**Files:**

- Create: `studio/` (scaffold), `studio/pnpm-workspace.yaml`, `studio/schemaTypes/post.ts`
- Modify: `studio/schemaTypes/index.ts`, `studio/sanity.config.ts`, `tsconfig.json`, `.prettierignore`

**Interfaces:**

- Produces: document type `post` with `title`, `slug.current`, `author`, `datetime`, `description`, `tags`, `featured`, `ogImage`, `ogUpload`, `body`.

- [ ] **Step 1: Scaffold outside the repo, with the same pnpm protections**

```bash
export SCAFFOLD="$(mktemp -d)"
cp pnpm-workspace.yaml "$SCAFFOLD/"
(cd "$SCAFFOLD" && pnpm create sanity@latest --project b8pbhvji --dataset production --template clean --typescript --output-path studio)
```

The command is interactive and needs a Sanity login with access to organization `o0jqf4quu`. If it stops on a blocked build script, review the package, add it to `allowBuilds` in `$SCAFFOLD/pnpm-workspace.yaml` and rerun.

- [ ] **Step 2: Move it in.** Run in the same shell as Step 1.

```bash
rsync -a --exclude node_modules --exclude pnpm-lock.yaml "$SCAFFOLD/studio/" studio/
```

- [ ] **Step 3: Give the Studio its own workspace file.** Create `studio/pnpm-workspace.yaml`:

```yaml
minimumReleaseAge: 1440
minimumReleaseAgeStrict: true
minimumReleaseAgeIgnoreMissingTime: false
blockExoticSubdeps: true
trustPolicy: no-downgrade
trustLockfile: false
strictDepBuilds: true
verifyDepsBeforeRun: error
engineStrict: true

allowBuilds:
  esbuild: true # Vite bundling; validates its platform binary
```

- [ ] **Step 4: Install**

```bash
pnpm --dir studio install
```

```bash
pnpm --dir studio add sanity-plugin-markdown easymde gray-matter
```

Expected: `studio/pnpm-lock.yaml` is created and the root `pnpm-lock.yaml` is unchanged.

- [ ] **Step 5: Create `studio/schemaTypes/post.ts`**

```ts
import { defineField, defineType } from "sanity";

export const post = defineType({
  name: "post",
  title: "Post",
  type: "document",
  fields: [
    defineField({
      name: "title",
      type: "string",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "slug",
      type: "slug",
      options: { source: "title" },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "author",
      type: "string",
      initialValue: "Greg Miller",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "datetime",
      title: "Publish date",
      type: "datetime",
      initialValue: () => new Date().toISOString(),
      validation: (r) => r.required(),
    }),
    defineField({
      name: "description",
      type: "text",
      rows: 3,
      validation: (r) => r.required(),
    }),
    defineField({
      name: "tags",
      type: "array",
      of: [{ type: "string" }],
      options: { layout: "tags" },
      validation: (r) => r.required().min(1),
    }),
    defineField({ name: "featured", type: "boolean", initialValue: false }),
    defineField({
      name: "ogImage",
      title: "Social image path",
      type: "string",
      description: "A file in the site's public folder, such as /assets/x.png",
    }),
    defineField({
      name: "ogUpload",
      title: "Social image upload",
      type: "image",
      description: "Used instead of the path when set",
    }),
    defineField({
      name: "body",
      type: "markdown",
      validation: (r) => r.required(),
    }),
  ],
  orderings: [
    {
      title: "Newest",
      name: "newest",
      by: [{ field: "datetime", direction: "desc" }],
    },
  ],
});
```

- [ ] **Step 6: Replace `studio/schemaTypes/index.ts`**

```ts
import { post } from "./post";

export const schemaTypes = [post];
```

- [ ] **Step 7: Add the plugin in `studio/sanity.config.ts`.** Add these imports:

```ts
import { markdownSchema } from "sanity-plugin-markdown";
import "easymde/dist/easymde.min.css";
```

and change the `plugins` line to:

```ts
  plugins: [structureTool(), visionTool(), markdownSchema()],
```

- [ ] **Step 8: Keep the Studio out of the site's tooling.** In `tsconfig.json`, add next to `compilerOptions`:

```json
  "exclude": ["studio", "dist"]
```

Append to `.prettierignore`:

```
# Studio build output and lockfile
studio/dist/
studio/.sanity/
studio/pnpm-lock.yaml
```

- [ ] **Step 9: Verify**

```bash
pnpm --dir studio exec sanity build
```

```bash
pnpm build
```

Expected: both succeed. Then run `pnpm --dir studio dev`, open the printed URL and confirm a new Post shows every field and a Markdown editor.

- [ ] **Step 10: Commit**

```bash
git add studio tsconfig.json .prettierignore
git commit -m "feat(studio): add Sanity Studio with a post type"
```

---

### Task 3: Import the Markdown posts

**Files:**

- Create: `studio/scripts/toDocument.ts`, `studio/scripts/toDocument.test.ts`, `studio/scripts/importPosts.ts`

**Interfaces:**

- Consumes: the `post` type from Task 2.
- Produces: `toDocument(source: string)` returning a Sanity document with `_id` `post-<slug>` or `drafts.post-<slug>`.

- [ ] **Step 1: Write the failing test** in `studio/scripts/toDocument.test.ts`:

```ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { toDocument } from "./toDocument.ts";

const source = (draft: boolean) => `---
author: Greg Miller
datetime: 2026-10-28T12:30:00Z
title: "A title"
slug: a-title
featured: true
draft: ${draft}
tags:
  - email
ogImage: "/assets/a.png"
description: About it.
---

<img src="/assets/a.png" />
`;

test("maps frontmatter and keeps the body unchanged", () => {
  assert.deepEqual(toDocument(source(false)), {
    _id: "post-a-title",
    _type: "post",
    title: "A title",
    slug: { _type: "slug", current: "a-title" },
    author: "Greg Miller",
    datetime: "2026-10-28T12:30:00Z",
    description: "About it.",
    tags: ["email"],
    featured: true,
    ogImage: "/assets/a.png",
    body: '\n<img src="/assets/a.png" />\n',
  });
});

test("a draft file becomes a Sanity draft", () => {
  assert.equal(toDocument(source(true))._id, "drafts.post-a-title");
});
```

- [ ] **Step 2: Run it**

```bash
node --test studio/scripts/toDocument.test.ts
```

Expected: FAIL, cannot find `toDocument.ts`.

- [ ] **Step 3: Create `studio/scripts/toDocument.ts`**

```ts
import matter from "gray-matter";

export function toDocument(source: string) {
  const { data, content } = matter(source);
  const id = `post-${data.slug}`;

  return {
    _id: data.draft ? `drafts.${id}` : id,
    _type: "post",
    title: data.title as string,
    slug: { _type: "slug", current: data.slug as string },
    author: data.author as string,
    datetime: new Date(data.datetime).toISOString().replace(".000Z", "Z"),
    description: data.description as string,
    tags: data.tags as string[],
    featured: Boolean(data.featured),
    ogImage: data.ogImage as string,
    body: content,
  };
}
```

- [ ] **Step 4: Run the test again.** Expected: 2 pass.

- [ ] **Step 5: Create `studio/scripts/importPosts.ts`**

```ts
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { getCliClient } from "sanity/cli";
import { toDocument } from "./toDocument";

// `sanity exec` runs from the Studio folder.
const contents = path.resolve(process.cwd(), "../src/contents");
const write = process.argv.includes("--write");

const documents = readdirSync(contents)
  .filter((file) => file.endsWith(".md"))
  .map((file) => toDocument(readFileSync(path.join(contents, file), "utf8")));

const ids = new Set(documents.map((doc) => doc._id));
if (ids.size !== documents.length) throw new Error("Two files share a slug");

for (const doc of documents) console.log(doc._id);
console.log(`${documents.length} posts`);

if (write) {
  const client = getCliClient({ apiVersion: "2026-12-01" });
  const transaction = client.transaction();
  for (const doc of documents) transaction.createOrReplace(doc);
  await transaction.commit();
  console.log("Written.");
} else {
  console.log("Dry run. Pass --write to import.");
}
```

- [ ] **Step 6: Dry run**

```bash
pnpm --dir studio exec sanity exec scripts/importPosts.ts --with-user-token
```

Expected: 18 IDs, three of them starting `drafts.`, then `18 posts` and `Dry run.`

- [ ] **Step 7: Import.** This writes to `production`; confirm with Greg first.

```bash
pnpm --dir studio exec sanity exec scripts/importPosts.ts --with-user-token -- --write
```

Expected: `Written.` Open the Studio and spot-check a post with HTML in its body.

- [ ] **Step 8: Commit**

```bash
git add studio/scripts
git commit -m "feat(studio): import Markdown posts"
```

---

### Task 4: Content loader

**Files:**

- Create: `src/loaders/checkPosts.ts`, `src/loaders/sanityPosts.ts`, `src/content.config.ts`, `tests/checkPosts.test.ts`
- Modify: `package.json`

**Interfaces:**

- Consumes: `post` documents from Task 3.
- Produces: collection `posts`; entry `data` is `{ title, slug, author, datetime, description, tags, featured, ogImage? }` and `rendered` holds `html` and `metadata.headings`.

- [ ] **Step 1: Check the dataset is public**

```bash
pnpm --dir studio exec sanity datasets visibility get production
```

Expected: `public`. If it is `private`, stop and ask Greg: the build then needs a read token in an environment variable.

- [ ] **Step 2: Install the client**

```bash
pnpm add @sanity/client
```

- [ ] **Step 3: Write the failing test** in `tests/checkPosts.test.ts`:

```ts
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
```

- [ ] **Step 4: Run it**

```bash
node --test tests/checkPosts.test.ts
```

Expected: FAIL, cannot find `checkPosts.ts`.

- [ ] **Step 5: Create `src/loaders/checkPosts.ts`**

```ts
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
```

- [ ] **Step 6: Run the test again.** Expected: 4 pass.

- [ ] **Step 7: Create `src/loaders/sanityPosts.ts`**

```ts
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
```

- [ ] **Step 8: Create `src/content.config.ts`**

```ts
import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { sanityPosts } from "./loaders/sanityPosts";

const posts = defineCollection({
  loader: sanityPosts(),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    author: z.string(),
    datetime: z.string(),
    description: z.string(),
    tags: z.array(z.string()),
    featured: z.boolean(),
    ogImage: z.string().optional(),
  }),
});

export const collections = { posts };
```

- [ ] **Step 9: Add the test script** to `scripts` in `package.json`:

```json
    "test": "node --test tests/*.test.ts studio/scripts/*.test.ts",
```

- [ ] **Step 10: Verify**

```bash
pnpm test
```

```bash
pnpm build
```

Expected: 6 tests pass and the build succeeds.

- [ ] **Step 11: Commit**

```bash
git add src/loaders src/content.config.ts tests package.json pnpm-lock.yaml
git commit -m "feat: load posts from Sanity"
```

---

### Task 5: Switch the pages to Sanity

**Files:**

- Modify: `src/utils/allPosts.ts`, `src/utils/getSortedPosts.ts`, `src/utils/getUniqueTags.ts`, `src/utils/getPostsByTag.ts`, `src/types.ts`, `src/layouts/PostDetails.astro`, `src/layouts/Posts.astro`, `src/pages/posts/[slug].astro`, `src/pages/tags/[tag].astro`, `src/pages/search.astro`, `src/pages/rss.xml.ts`

**Interfaces:**

- Consumes: collection `posts` from Task 4.
- Produces: `allPosts: Post[]`, where `Post = { frontmatter: Frontmatter; html: string; headings: string[] }`.

`index.astro`, `posts/index.astro`, `tags/index.astro`, `Card.tsx` and `Search.tsx` need no change. `AboutLayout.astro` serves `about.md` and stays.

- [ ] **Step 1: Replace `src/utils/allPosts.ts`**

```ts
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
```

- [ ] **Step 2: In `src/types.ts`,** delete the `draft: boolean;` line and add below the `Frontmatter` interface:

```ts
export interface Post {
  frontmatter: Frontmatter;
  html: string;
  headings: string[];
}
```

- [ ] **Step 3: Replace `src/utils/getSortedPosts.ts`**

```ts
import type { Post } from "../types";

const getSortedPosts = (posts: Post[]) =>
  [...posts].sort(
    (a, b) =>
      Math.floor(new Date(b.frontmatter.datetime).getTime() / 1000) -
      Math.floor(new Date(a.frontmatter.datetime).getTime() / 1000),
  );

export default getSortedPosts;
```

- [ ] **Step 4: Replace `src/utils/getUniqueTags.ts`**

```ts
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
```

- [ ] **Step 5: Replace `src/utils/getPostsByTag.ts`**

```ts
import { slufigyAll } from "./slugify";
import type { Post } from "../types";

const getPostsByTag = (posts: Post[], tag: string) =>
  posts.filter((post) => slufigyAll(post.frontmatter.tags).includes(tag));

export default getPostsByTag;
```

- [ ] **Step 6: `src/layouts/PostDetails.astro`.** Replace the two type imports, `Props` and both `const` statements with:

```ts
import type { Post } from "src/types";

export interface Props {
  post: Post;
}

const { frontmatter, html } = Astro.props.post;

const { title, author, description, ogImage, datetime, tags } = frontmatter;
```

and replace `<Content />` with:

```astro
<Fragment set:html={html} />
```

- [ ] **Step 7: `src/layouts/Posts.astro`.** Replace the `MarkdownInstance` and `Frontmatter` imports with `import type { Post } from "src/types";`, and the `posts` prop type with `posts: Post[];`.

- [ ] **Step 8: `src/pages/posts/[slug].astro`.** Replace the `MarkdownInstance` and `Frontmatter` imports with `import type { Post } from "src/types";`. Set `Props.post` to `Post`, and the `post` type inside `PostResult` to `Post`. In `getStaticPaths`, replace the `filteredPosts` declaration with:

```ts
const filteredPosts = allPosts;
```

- [ ] **Step 9: `src/pages/tags/[tag].astro`.** Replace the `MarkdownInstance` and `Frontmatter` imports with `import type { Post } from "src/types";`, and `Props.post` with `post: Post;`.

- [ ] **Step 10: `src/pages/search.astro`.** Replace the `searchList` declaration with:

```ts
const searchList = allPosts.map(({ frontmatter, headings }) => ({
  title: frontmatter.title,
  description: frontmatter.description,
  headings,
  frontmatter,
}));
```

- [ ] **Step 11: `src/pages/rss.xml.ts`.** Replace from `const items =` through the start of the `map` callback's `// Canonical` comment with:

```ts
  const items = await Promise.all(
    allPosts.map(async (post) => {
        // Canonical post URLs end with a slash. Without it the site returns
```

and replace the `content:` line with:

```ts
          content: cleanFeedHtml(post.html, postUrl),
```

Then run `pnpm exec prettier --write src/pages/rss.xml.ts`.

- [ ] **Step 12: Verify**

```bash
grep -rnE "MarkdownInstance|compiledContent|getHeadings|\.draft" src --exclude-dir=contents
```

Expected: no output.

```bash
pnpm build
```

Expected: build succeeds.

- [ ] **Step 13: Commit**

```bash
git add src/utils src/types.ts src/layouts src/pages
git commit -m "feat: render the blog from Sanity"
```

---

### Task 6: Compare with the baseline

**Files:**

- Create: `scripts/compareBuilds.mjs`

- [ ] **Step 1: Create `scripts/compareBuilds.mjs`**

```js
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import * as cheerio from "cheerio";

const [before, after] = [".migration-baseline", "dist"];

const pages = (root) =>
  readdirSync(root, { recursive: true })
    .filter((file) => /\.(html|xml)$/.test(file))
    .sort();

const read = (root, file) => {
  const text = readFileSync(path.join(root, file), "utf8");
  if (!file.endsWith(".html")) return text;
  return cheerio.load(text)("main").html() ?? "";
};

let differences = 0;
for (const file of new Set([...pages(before), ...pages(after)])) {
  const missing = [before, after].filter(
    (root) => !existsSync(path.join(root, file)),
  );
  if (missing.length) console.log(`only one build has ${file}`);
  else if (read(before, file) !== read(after, file))
    console.log(`differs: ${file}`);
  else continue;
  differences++;
}
console.log(`${differences} differences`);
```

- [ ] **Step 2: Run it**

```bash
node scripts/compareBuilds.mjs
```

Expected: no URL is in only one build. `search/index.html` may differ, because the search data no longer has `draft`. Open every other difference with `diff` and fix it or explain it to Greg.

- [ ] **Step 3: Confirm a bad fetch fails the build.** Temporarily set `dataset: "nope"` in `src/loaders/sanityPosts.ts`, run `pnpm build`, and expect a non-zero exit naming Sanity. Restore with `git restore src/loaders/sanityPosts.ts`.

- [ ] **Step 4: Check in the browser** with `pnpm build && pnpm preview`: `/posts/why-email-forwarding-broke/` (table of contents, light and dark images), `/posts/zsh-terminal-screensaver-homebrew/` (code blocks) and `/search/`.

- [ ] **Step 5: Commit**

```bash
git add scripts/compareBuilds.mjs
git commit -m "test: compare the Sanity build with the Markdown build"
```

---

### Task 7: Deploy and connect publishing

Each step changes something public. Get Greg's go-ahead for each.

- [ ] **Step 1: Deploy the Studio**

```bash
pnpm --dir studio exec sanity deploy --url devcharms
```

This uses Sanity hosting at `devcharms.sanity.studio`. Never pass `--external` or enter a full `https://` address. If the name is taken, use `devcharms-blog`. Commit any `appId` the command asks you to add to `studio/sanity.cli.ts`.

- [ ] **Step 2: Merge and deploy the site** through the usual pull request. Check that the host's install doesn't need `studio/` dependencies.

- [ ] **Step 3: Rebuild on publish.** Greg creates a deploy hook on the site's host, then a webhook in Sanity (Manage → project → API → Webhooks): dataset `production`, trigger on create, update and delete, filter `_type == "post"`, URL set to the deploy hook. The hook URL is a secret and is not committed.

- [ ] **Step 4: End-to-end check.** Publish a small edit in the Studio, confirm a rebuild starts and the change appears, then undo it.
