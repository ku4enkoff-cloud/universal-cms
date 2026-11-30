export type MediaRef = {
  id: string;
  url: string;
  alt?: string | null;
  mimeType?: string;
  width?: number | null;
  height?: number | null;
};

export type SeoDTO = {
  metaTitle?: string | null;
  metaDescription?: string | null;
  ogImageId?: string | null;
  ogImage?: MediaRef | null;
  canonicalUrl?: string | null;
  noindex?: boolean;
  verification?: {
    googleSiteVerification?: string | null;
    yandexVerification?: string | null;
  };
  extra?: Record<string, unknown> | null;
};

export type BlockDTO = {
  id: string;
  type: string;
  sortOrder: number;
  data: Record<string, unknown>;
};

export type PageDTO = {
  id: string;
  title: string;
  slug: string;
  path: string;
  status: string;
  publishedAt?: string | null;
  templateKey?: string | null;
  seo: SeoDTO | null;
  blocks: BlockDTO[];
};

export type EntryDTO = {
  id: string;
  title: string;
  slug: string;
  status: string;
  data: Record<string, unknown>;
  publishedAt?: string | null;
  blocks: BlockDTO[];
  seo?: SeoDTO | null;
  contentType?: { key: string; name: string };
};

export type MenuDTO = {
  id: string;
  key: string;
  name: string;
  items: Array<{
    id: string;
    label: string;
    type: string;
    url?: string | null;
    target?: string | null;
    sortOrder: number;
    parentId?: string | null;
  }>;
};

export type SettingDTO = {
  id: string;
  key: string;
  group: string;
  value: unknown;
};

export type ListQuery = {
  page?: number;
  pageSize?: number;
  sort?: string;
  q?: string;
};

export type Paginated<T> = {
  data: T[];
  meta: { page: number; pageSize: number; total: number; totalPages: number };
};

export type SubmitResult = {
  ok: boolean;
  id: string;
  successMessage?: string;
};
