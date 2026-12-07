import assert from 'node:assert/strict'
import {test} from 'node:test'
import {toDocument} from './toDocument.ts'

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
`

test('maps frontmatter and keeps the body unchanged', () => {
  assert.deepEqual(toDocument(source(false)), {
    _id: 'post-a-title',
    _type: 'post',
    title: 'A title',
    slug: {_type: 'slug', current: 'a-title'},
    author: 'Greg Miller',
    datetime: '2026-10-28T12:30:00Z',
    description: 'About it.',
    tags: ['email'],
    featured: true,
    ogImage: '/assets/a.png',
    body: '\n<img src="/assets/a.png" />\n',
  })
})

test('a draft file becomes a Sanity draft', () => {
  assert.equal(toDocument(source(true))._id, 'drafts.post-a-title')
})
