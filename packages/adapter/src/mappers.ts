import type { BlockDTO } from './types';

/** Map CMS block.type → React/Vue component name or registry key. */
export const defaultBlockComponentMap: Record<string, string> = {
  hero: 'HeroBlock',
  text: 'TextBlock',
  image: 'ImageBlock',
  gallery: 'GalleryBlock',
  video: 'VideoBlock',
  services: 'ServicesBlock',
  features: 'FeaturesBlock',
  faq: 'FaqBlock',
  cta: 'CtaBlock',
  testimonials: 'TestimonialsBlock',
  logos: 'LogosBlock',
  stats: 'StatsBlock',
  pricing: 'PricingBlock',
  contact: 'ContactBlock',
  map: 'MapBlock',
  columns: 'ColumnsBlock',
  html: 'HtmlBlock',
  spacer: 'SpacerBlock',
  divider: 'DividerBlock',
};

export function resolveBlockComponent(
  type: string,
  map: Record<string, string> = defaultBlockComponentMap,
): string | null {
  return map[type] ?? null;
}

export function sortBlocks(blocks: BlockDTO[]): BlockDTO[] {
  return [...blocks].sort((a, b) => a.sortOrder - b.sortOrder);
}

/**
 * Unknown block types should not crash the template.
 * Return null so the host can skip or render a debug placeholder.
 */
export function safeBlockRenderKey(block: BlockDTO): string | null {
  return resolveBlockComponent(block.type);
}
