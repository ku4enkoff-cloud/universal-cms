import { BLOCK_TYPES } from '@universal-cms/schemas';

export type FieldDef =
  | { name: string; label: string; kind: 'text' | 'textarea' | 'url' | 'uuid' | 'number' }
  | { name: string; label: string; kind: 'enum'; options: string[] }
  | { name: string; label: string; kind: 'boolean' }
  | { name: string; label: string; kind: 'json'; hint?: string };

export const blockFieldMap: Record<string, FieldDef[]> = {
  hero: [
    { name: 'heading', label: 'Heading', kind: 'text' },
    { name: 'subheading', label: 'Subheading', kind: 'textarea' },
    { name: 'ctaLabel', label: 'CTA label', kind: 'text' },
    { name: 'ctaHref', label: 'CTA href', kind: 'text' },
    { name: 'backgroundImageId', label: 'Background image ID', kind: 'uuid' },
    { name: 'align', label: 'Align', kind: 'enum', options: ['left', 'center', 'right'] },
    { name: 'theme', label: 'Theme', kind: 'enum', options: ['light', 'dark', 'auto'] },
  ],
  text: [
    { name: 'heading', label: 'Heading', kind: 'text' },
    { name: 'body', label: 'Body (Markdown)', kind: 'textarea' },
    { name: 'columns', label: 'Columns', kind: 'enum', options: ['1', '2'] },
  ],
  image: [
    { name: 'imageId', label: 'Image ID', kind: 'uuid' },
    { name: 'alt', label: 'Alt', kind: 'text' },
    { name: 'caption', label: 'Caption', kind: 'text' },
    { name: 'size', label: 'Size', kind: 'enum', options: ['sm', 'md', 'lg', 'full'] },
  ],
  gallery: [
    { name: 'heading', label: 'Heading', kind: 'text' },
    { name: 'items', label: 'Items JSON', kind: 'json', hint: '[{ imageId, alt?, caption? }]' },
    { name: 'layout', label: 'Layout', kind: 'enum', options: ['grid', 'carousel'] },
    { name: 'columns', label: 'Columns', kind: 'number' },
  ],
  video: [
    { name: 'heading', label: 'Heading', kind: 'text' },
    { name: 'provider', label: 'Provider', kind: 'enum', options: ['youtube', 'vimeo', 'file'] },
    { name: 'url', label: 'URL', kind: 'url' },
    { name: 'posterImageId', label: 'Poster image ID', kind: 'uuid' },
  ],
  services: [
    { name: 'heading', label: 'Heading', kind: 'text' },
    { name: 'intro', label: 'Intro', kind: 'textarea' },
    { name: 'items', label: 'Items JSON', kind: 'json', hint: '[{ title, description?, icon?, href? }]' },
    { name: 'columns', label: 'Columns', kind: 'number' },
  ],
  features: [
    { name: 'heading', label: 'Heading', kind: 'text' },
    { name: 'items', label: 'Items JSON', kind: 'json' },
    { name: 'layout', label: 'Layout', kind: 'enum', options: ['list', 'grid'] },
  ],
  faq: [
    { name: 'heading', label: 'Heading', kind: 'text' },
    { name: 'items', label: 'Items JSON', kind: 'json', hint: '[{ question, answer }]' },
  ],
  cta: [
    { name: 'heading', label: 'Heading', kind: 'text' },
    { name: 'text', label: 'Text', kind: 'textarea' },
    { name: 'buttonLabel', label: 'Button label', kind: 'text' },
    { name: 'buttonHref', label: 'Button href', kind: 'text' },
    { name: 'variant', label: 'Variant', kind: 'enum', options: ['primary', 'secondary', 'outline'] },
  ],
  testimonials: [
    { name: 'heading', label: 'Heading', kind: 'text' },
    { name: 'items', label: 'Items JSON', kind: 'json' },
    { name: 'layout', label: 'Layout', kind: 'enum', options: ['carousel', 'grid'] },
  ],
  logos: [
    { name: 'heading', label: 'Heading', kind: 'text' },
    { name: 'items', label: 'Items JSON', kind: 'json' },
  ],
  stats: [
    { name: 'heading', label: 'Heading', kind: 'text' },
    { name: 'items', label: 'Items JSON', kind: 'json', hint: '[{ value, label, suffix? }]' },
  ],
  pricing: [
    { name: 'heading', label: 'Heading', kind: 'text' },
    { name: 'items', label: 'Items JSON', kind: 'json' },
  ],
  contact: [
    { name: 'heading', label: 'Heading', kind: 'text' },
    { name: 'text', label: 'Text', kind: 'textarea' },
    { name: 'formSlug', label: 'Form slug', kind: 'text' },
  ],
  map: [
    { name: 'heading', label: 'Heading', kind: 'text' },
    { name: 'lat', label: 'Latitude', kind: 'number' },
    { name: 'lng', label: 'Longitude', kind: 'number' },
    { name: 'zoom', label: 'Zoom', kind: 'number' },
  ],
  columns: [
    { name: 'columns', label: 'Columns JSON', kind: 'json', hint: '[{ heading?, body, imageId? }]' },
  ],
  html: [
    { name: 'html', label: 'HTML', kind: 'textarea' },
    { name: 'cssClass', label: 'CSS class', kind: 'text' },
  ],
  spacer: [{ name: 'size', label: 'Size', kind: 'enum', options: ['sm', 'md', 'lg'] }],
  divider: [
    { name: 'style', label: 'Style', kind: 'enum', options: ['line', 'dashed', 'none'] },
    { name: 'label', label: 'Label', kind: 'text' },
  ],
};

export const knownBlockTypes = [...BLOCK_TYPES];

export function defaultBlockData(type: string): Record<string, unknown> {
  switch (type) {
    case 'hero':
      return { heading: 'New hero', align: 'center' };
    case 'text':
      return { body: 'Write something…' };
    case 'cta':
      return { heading: 'Call to action', buttonLabel: 'Learn more', buttonHref: '/' };
    case 'faq':
      return { items: [{ question: 'Question?', answer: 'Answer.' }] };
    case 'spacer':
      return { size: 'md' };
    case 'divider':
      return { style: 'line' };
    case 'image':
      return { imageId: '00000000-0000-4000-8000-000000000000' };
    case 'map':
      return { lat: 55.75, lng: 37.61, zoom: 14 };
    case 'gallery':
    case 'services':
    case 'features':
    case 'testimonials':
    case 'logos':
    case 'stats':
    case 'pricing':
      return { items: [] };
    case 'columns':
      return { columns: [{ body: 'Column A' }, { body: 'Column B' }] };
    case 'html':
      return { html: '<p></p>' };
    case 'video':
      return { provider: 'youtube', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' };
    default:
      return {};
  }
}
