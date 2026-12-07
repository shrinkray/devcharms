# Move the DevCharms blog to Sanity

Date: 2026-12-07

## Goal

Write and publish blog posts in a Sanity Studio, in Markdown. The site stays a static Astro build, with the same appearance and post URLs.

- Sanity project: `b8pbhvji` (organization `o0jqf4quu`), name "DevCharms Blog"
- Dataset: `production`
- Studio folder: `studio/`

## Out of scope

- Portable Text
- `about.md` and `charms.md`, which stay in `src/pages/`
- Live preview, visual editing and server rendering
- Moving existing images into Sanity
- Design changes

## Studio

`studio/` is created with:

```bash
pnpm create sanity@latest --project b8pbhvji --dataset production --template clean --typescript --output-path studio
```

It has its own `package.json`, lockfile and `pnpm-workspace.yaml`. Without its own workspace file, pnpm would pick up the root one. The Studio's file carries the same security settings as the root, with its own reviewed `allowBuilds` list. Don't loosen the root settings to make the install pass.

The root `tsconfig.json` excludes `studio/`, and `.gitignore` covers its build output.

### `post` document

All 18 current files use all of the frontmatter fields below except the body.

| Field         | Sanity type      | Required | Notes                                  |
| ------------- | ---------------- | -------- | -------------------------------------- |
| `title`       | string           | yes      |                                        |
| `slug`        | slug             | yes      | unique                                 |
| `author`      | string           | yes      | defaults to "Greg Miller"              |
| `datetime`    | datetime         | yes      | used for sorting                       |
| `description` | text             | yes      |                                        |
| `tags`        | array of strings | yes      | tag input                              |
| `featured`    | boolean          | yes      | defaults to false                      |
| `ogImage`     | string           | no       | a path such as `/assets/x.png`         |
| `ogUpload`    | image            | no       | takes precedence over `ogImage`        |
| `body`        | markdown         | yes      | `sanity-plugin-markdown`               |

There is no `draft` field. Sanity's Draft and Publish replaces it.

## Site

- A content collection `posts` with a custom loader fetches published posts using `@sanity/client`.
- The loader renders each body with the loader context's `renderMarkdown`, so the settings in `astro.config.mjs` (table of contents, collapse, Shiki) apply.
- Project ID and dataset are public values, kept in one config module. The build needs no token if the dataset is public. Confirm that first; if it is private, use a read token from an environment variable and never commit it.
- Pages, layouts, components, utilities and `rss.xml.ts` that use `MarkdownInstance` or `allPosts` switch to the collection. `draft` filtering is removed.
- Slugs still pass through `slugifyStr`, so URLs don't change.

### Errors

The build fails, with a message naming the cause, if the request fails, returns no posts, returns a post without a required field, or returns two posts with the same slug.

## Content import

A script in the repo reads `src/contents/*.md` and writes to `production`.

- Document IDs are derived from the slug, so a rerun updates rather than duplicates.
- A rerun overwrites edits made in the Studio. It is for the migration only.
- `draft: true` files are created as drafts. The three domain posts have it.
- The body is copied unchanged, including inline HTML.
- It has a dry run that lists what it would write.
- It uses the signed-in Sanity CLI session, so no token is stored.

The three untracked domain posts are not ready to go live. They are imported as drafts. Their Markdown, images and download stay uncommitted for now, because files in `public/` are deployed even when a post is a draft. Commit those images and the download before publishing the posts. The three link to each other, so publish them together.

## Verification

1. Before any change, build the site and keep a copy of `dist/`.
2. After switching, build again and compare the list of URLs, each post's article HTML, tag pages, pagination and `rss.xml`. Explain every difference.
3. Check in the browser: a post with a table of contents, one with code blocks, and one with light and dark images.
4. Publish a test edit in the Studio and confirm a rebuild shows it, then undo it.

## Rollout

1. Create the Studio and schema.
2. Import the content.
3. Switch the site to Sanity and verify.
4. Deploy the Studio to a `*.sanity.studio` address.
5. Add a Sanity webhook that triggers a rebuild on the site's host.

`src/contents/` stays until the live site is confirmed. Removing it is a later change.

## Series (added during implementation)

- A `series` document has a title. A post can reference one and give a part number.
- Post pages in a series show "Part N of M" and link to the published parts. M is the highest published part number. The RSS feed does not include the box.
- "Domain names" has three parts, all drafts. "Email security" has two: forwarding, then spoofing.
- Series are set in Sanity only. Rerunning the import would remove them from posts.
