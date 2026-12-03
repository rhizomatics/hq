import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: docsSchema() }),
  // Product line strategies, copied from hq's strategies/ by scripts/sync-content.mjs; shown on the line pages.
  strategies: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/strategies' }),
    schema: z.object({ editUrl: z.string().optional() }),
  }),
};
