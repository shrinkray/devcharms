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
    series: z.string().optional(),
    seriesPart: z.number().optional(),
  }),
});

export const collections = { posts };
