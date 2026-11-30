export const BLOCK_TYPES = [
  'hero',
  'text',
  'image',
  'gallery',
  'video',
  'services',
  'features',
  'faq',
  'cta',
  'testimonials',
  'logos',
  'stats',
  'pricing',
  'contact',
  'map',
  'columns',
  'html',
  'spacer',
  'divider',
] as const;

export type BlockType = (typeof BLOCK_TYPES)[number];

export function isKnownBlockType(type: string): type is BlockType {
  return (BLOCK_TYPES as readonly string[]).includes(type);
}
