import { z } from 'zod';
import { BLOCK_TYPES, isKnownBlockType } from './registry';

const uuid = z.string().uuid();
const uuidOrNull = z.union([uuid, z.null()]).optional();
const anchor = z.string().max(64).optional();

export const heroBlockSchema = z
  .object({
    heading: z.string().max(200),
    subheading: z.string().max(500).optional(),
    ctaLabel: z.string().max(80).optional(),
    ctaHref: z.string().max(500).optional(),
    secondaryCtaLabel: z.string().max(80).optional(),
    secondaryCtaHref: z.string().max(500).optional(),
    backgroundImageId: uuidOrNull,
    backgroundVideoUrl: z.string().url().optional(),
    align: z.enum(['left', 'center', 'right']).default('center').optional(),
    theme: z.enum(['light', 'dark', 'auto']).default('auto').optional(),
    anchor,
  })
  .strict();

export const textBlockSchema = z
  .object({
    heading: z.string().optional(),
    body: z.string().min(1),
    columns: z.enum(['1', '2']).default('1').optional(),
    anchor,
  })
  .strict();

export const imageBlockSchema = z
  .object({
    imageId: uuid,
    alt: z.string().optional(),
    caption: z.string().optional(),
    linkHref: z.string().optional(),
    aspectRatio: z.string().optional(),
    size: z.enum(['sm', 'md', 'lg', 'full']).optional(),
    anchor,
  })
  .strict();

export const galleryBlockSchema = z
  .object({
    heading: z.string().optional(),
    items: z
      .array(
        z.object({
          imageId: uuid,
          alt: z.string().optional(),
          caption: z.string().optional(),
        }),
      )
      .min(1),
    layout: z.enum(['grid', 'carousel']).default('grid').optional(),
    columns: z.number().int().min(2).max(6).default(3).optional(),
    anchor,
  })
  .strict();

export const videoBlockSchema = z
  .object({
    heading: z.string().optional(),
    provider: z.enum(['youtube', 'vimeo', 'file']),
    url: z.string().min(1),
    posterImageId: uuidOrNull,
    autoplay: z.boolean().default(false).optional(),
    anchor,
  })
  .strict();

export const servicesBlockSchema = z
  .object({
    heading: z.string().optional(),
    intro: z.string().optional(),
    items: z.array(
      z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        icon: z.string().optional(),
        imageId: uuidOrNull,
        href: z.string().optional(),
      }),
    ),
    columns: z.number().int().min(2).max(4).default(3).optional(),
    anchor,
  })
  .strict();

export const featuresBlockSchema = z
  .object({
    heading: z.string().optional(),
    items: z.array(
      z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        icon: z.string().optional(),
      }),
    ),
    layout: z.enum(['list', 'grid']).optional(),
    anchor,
  })
  .strict();

export const faqBlockSchema = z
  .object({
    heading: z.string().optional(),
    items: z.array(
      z.object({
        question: z.string().min(1),
        answer: z.string().min(1),
      }),
    ),
    anchor,
  })
  .strict();

export const ctaBlockSchema = z
  .object({
    heading: z.string().min(1),
    text: z.string().optional(),
    buttonLabel: z.string().min(1),
    buttonHref: z.string().min(1),
    variant: z.enum(['primary', 'secondary', 'outline']).optional(),
    backgroundImageId: uuidOrNull,
    anchor,
  })
  .strict();

export const testimonialsBlockSchema = z
  .object({
    heading: z.string().optional(),
    items: z.array(
      z.object({
        quote: z.string().min(1),
        author: z.string().min(1),
        role: z.string().optional(),
        company: z.string().optional(),
        avatarId: uuidOrNull,
      }),
    ),
    layout: z.enum(['carousel', 'grid']).optional(),
    anchor,
  })
  .strict();

export const logosBlockSchema = z
  .object({
    heading: z.string().optional(),
    items: z.array(
      z.object({
        imageId: uuid,
        href: z.string().optional(),
        alt: z.string().optional(),
      }),
    ),
    anchor,
  })
  .strict();

export const statsBlockSchema = z
  .object({
    heading: z.string().optional(),
    items: z.array(
      z.object({
        value: z.string().min(1),
        label: z.string().min(1),
        suffix: z.string().optional(),
      }),
    ),
    anchor,
  })
  .strict();

export const pricingBlockSchema = z
  .object({
    heading: z.string().optional(),
    items: z.array(
      z.object({
        name: z.string().min(1),
        price: z.string().min(1),
        period: z.string().optional(),
        features: z.array(z.string()).optional(),
        ctaLabel: z.string().optional(),
        ctaHref: z.string().optional(),
        highlighted: z.boolean().optional(),
      }),
    ),
    anchor,
  })
  .strict();

export const contactBlockSchema = z
  .object({
    heading: z.string().optional(),
    text: z.string().optional(),
    formSlug: z.string().optional(),
    showPhone: z.boolean().optional(),
    showEmail: z.boolean().optional(),
    showAddress: z.boolean().optional(),
    anchor,
  })
  .strict();

export const mapBlockSchema = z
  .object({
    heading: z.string().optional(),
    lat: z.number(),
    lng: z.number(),
    zoom: z.number().int().default(14).optional(),
    markerLabel: z.string().optional(),
    embedUrl: z.string().url().optional(),
    anchor,
  })
  .strict();

export const columnsBlockSchema = z
  .object({
    columns: z
      .array(
        z.object({
          heading: z.string().optional(),
          body: z.string().min(1),
          imageId: uuidOrNull,
        }),
      )
      .min(2)
      .max(4),
    anchor,
  })
  .strict();

export const htmlBlockSchema = z
  .object({
    html: z.string().min(1),
    cssClass: z.string().optional(),
    anchor,
  })
  .strict();

export const spacerBlockSchema = z
  .object({
    size: z.enum(['sm', 'md', 'lg']),
    anchor,
  })
  .strict();

export const dividerBlockSchema = z
  .object({
    style: z.enum(['line', 'dashed', 'none']),
    label: z.string().optional(),
    anchor,
  })
  .strict();

export const blockSchemas = {
  hero: heroBlockSchema,
  text: textBlockSchema,
  image: imageBlockSchema,
  gallery: galleryBlockSchema,
  video: videoBlockSchema,
  services: servicesBlockSchema,
  features: featuresBlockSchema,
  faq: faqBlockSchema,
  cta: ctaBlockSchema,
  testimonials: testimonialsBlockSchema,
  logos: logosBlockSchema,
  stats: statsBlockSchema,
  pricing: pricingBlockSchema,
  contact: contactBlockSchema,
  map: mapBlockSchema,
  columns: columnsBlockSchema,
  html: htmlBlockSchema,
  spacer: spacerBlockSchema,
  divider: dividerBlockSchema,
} as const;

export type ValidatedBlockData = z.infer<(typeof blockSchemas)[keyof typeof blockSchemas]>;

export function validateBlockData(
  type: string,
  data: unknown,
): { success: true; data: unknown; warning?: string } | { success: false; errors: string[] } {
  if (!isKnownBlockType(type)) {
    // Unknown types are allowed (custom / template-specific) without strict validation.
    return {
      success: true,
      data,
      warning: `Unknown block type "${type}" — stored without schema validation`,
    };
  }

  const schema = blockSchemas[type];
  const result = schema.safeParse(data);
  if (!result.success) {
    return {
      success: false,
      errors: result.error.issues.map((i) => `${i.path.join('.') || 'data'}: ${i.message}`),
    };
  }
  return { success: true, data: result.data };
}

export { BLOCK_TYPES, isKnownBlockType };
