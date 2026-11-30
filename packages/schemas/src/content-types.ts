import { z } from 'zod';

/** Built-in CPT field dictionaries (extend without DB migrations). */
export const contentTypeFieldDictionaries = {
  services: z.object({
    summary: z.string().optional(),
    priceFrom: z.string().optional(),
  }),
  news: z.object({
    excerpt: z.string().optional(),
    coverImageId: z.union([z.string().uuid(), z.null()]).optional(),
  }),
  cases: z.object({
    client: z.string().optional(),
    industry: z.string().optional(),
    year: z.string().optional(),
  }),
} as const;

export type ContentTypeKey = keyof typeof contentTypeFieldDictionaries;
