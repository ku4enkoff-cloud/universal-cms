import type {
  EntryDTO,
  ListQuery,
  MenuDTO,
  PageDTO,
  Paginated,
  SettingDTO,
  SubmitResult,
} from './types';

export type AdapterOptions = {
  /** Public API base, e.g. http://localhost:3000/api/v1 */
  baseUrl: string;
  fetch?: typeof fetch;
};

function toQuery(params?: Record<string, string | number | undefined>) {
  if (!params) return '';
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === '') continue;
    q.set(k, String(v));
  }
  const s = q.toString();
  return s ? `?${s}` : '';
}

export class CmsAdapter {
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: AdapterOptions) {
    this.baseUrl = options.baseUrl.replace(/\/$/, '');
    this.fetchImpl = options.fetch ?? fetch.bind(globalThis);
  }

  private async get<T>(path: string): Promise<T> {
    const res = await this.fetchImpl(`${this.baseUrl}${path}`);
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`CMS GET ${path} failed (${res.status}): ${text}`);
    }
    return res.json() as Promise<T>;
  }

  private async post<T>(path: string, body: unknown): Promise<T> {
    const res = await this.fetchImpl(`${this.baseUrl}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`CMS POST ${path} failed (${res.status}): ${text}`);
    }
    return res.json() as Promise<T>;
  }

  getPage(slugOrPath: string, opts?: { previewToken?: string; locale?: string }): Promise<PageDTO> {
    void opts?.locale;
    const path = slugOrPath.startsWith('/') ? slugOrPath : `/${slugOrPath}`;
    if (opts?.previewToken) {
      return this.get<PageDTO>(
        `/preview/pages${path === '/' ? '/' : path}${toQuery({ previewToken: opts.previewToken })}`,
      );
    }
    return this.get<PageDTO>(`/pages${path === '/' ? '/' : path}`);
  }

  getPageById(id: string): Promise<PageDTO> {
    return this.get<PageDTO>(`/pages/by-id/${id}`);
  }

  listPages(query?: ListQuery & { tree?: boolean }): Promise<Paginated<PageDTO> | { data: unknown[] }> {
    return this.get(
      `/pages${toQuery({
        page: query?.page,
        pageSize: query?.pageSize,
        sort: query?.sort,
        tree: query?.tree ? 1 : undefined,
      })}`,
    );
  }

  getMenu(location: string): Promise<MenuDTO> {
    return this.get<MenuDTO>(`/menus/${encodeURIComponent(location)}`);
  }

  getEntries(type: string, query?: ListQuery): Promise<Paginated<EntryDTO>> {
    return this.get(
      `/content/${encodeURIComponent(type)}${toQuery({
        page: query?.page,
        pageSize: query?.pageSize,
        sort: query?.sort,
        q: query?.q,
      })}`,
    );
  }

  getEntry(type: string, slug: string): Promise<EntryDTO> {
    return this.get<EntryDTO>(`/content/${encodeURIComponent(type)}/${encodeURIComponent(slug)}`);
  }

  getSettings(group?: string): Promise<SettingDTO[]> {
    return this.get<SettingDTO[]>(`/settings${toQuery({ group })}`);
  }

  getSetting(key: string): Promise<SettingDTO> {
    return this.get<SettingDTO>(`/settings/${encodeURIComponent(key)}`);
  }

  getMediaUrl(asset: { url?: string; storageKey?: string } | string, _variant?: string): string {
    void _variant;
    if (typeof asset === 'string') return asset;
    if (asset.url) return asset.url;
    return '';
  }

  submitForm(slug: string, payload: Record<string, unknown>): Promise<SubmitResult> {
    return this.post<SubmitResult>(`/forms/${encodeURIComponent(slug)}/submit`, payload);
  }

  matchRedirect(path: string): Promise<{ toPath: string; statusCode: number } | null> {
    return this.get<{ toPath: string; statusCode: number }>(
      `/redirects/match${toQuery({ path })}`,
    ).catch(() => null);
  }
}

export function createCmsAdapter(options: AdapterOptions) {
  return new CmsAdapter(options);
}
