import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
// English reports mirror the Chinese ones (same id, same routes under /en/), so their
// frontmatter is English copy over the same sources, tags and importance markers.
// They render through the English markdown pipeline (src/markdown.mjs).
const schema = z.object({
  title: z.string().optional(),
  summary: z.string().optional(),
  date: z.coerce.date(),
  start: z.coerce.date().optional(),
  sources: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
});
export const collections = {
  daily: defineCollection({ loader: glob({ pattern: '*.md', base: './src/content/daily' }), schema }),
  weekly: defineCollection({ loader: glob({ pattern: '*.md', base: './src/content/weekly' }), schema }),
  'en-daily': defineCollection({ loader: glob({ pattern: '*.md', base: './src/content/en/daily' }), schema }),
  'en-weekly': defineCollection({ loader: glob({ pattern: '*.md', base: './src/content/en/weekly' }), schema }),
};
