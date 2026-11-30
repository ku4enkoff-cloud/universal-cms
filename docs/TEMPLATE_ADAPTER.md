# Connecting a new frontend template

Universal CMS Core is template-agnostic. Frontends consume the **public** REST API (or `@universal-cms/adapter`) and map `block.type` → local components.

## 1. Point at the API

```ts
import { createCmsAdapter } from '@universal-cms/adapter';

export const cms = createCmsAdapter({
  baseUrl: process.env.CMS_API_URL ?? 'http://localhost:3000/api/v1',
});
```

## 2. Fetch a page

```ts
const page = await cms.getPage('/services');
// page.seo, page.blocks[]
```

Preview drafts:

```ts
await cms.getPage('/services', { previewToken });
```

## 3. Map blocks

Use `resolveBlockComponent(type)` or your own registry. Unknown types must not crash — return `null` / placeholder.

See `apps/web-demo/src/blocks/registry.tsx` for a complete sample registry covering all standard block types.

## 4. Menus, settings, forms

```ts
await cms.getMenu('header');
await cms.getSettings('site');
await cms.submitForm('contact', { email: 'a@b.c', message: 'Hi' });
```

## 5. SEO / redirects

- Prefer `page.seo` from the page DTO (includes OG + verification hints).
- Edge/middleware: `cms.matchRedirect(pathname)` → 301/302.
- Or fetch `GET /api/v1/seo/sitemap.xml` and `robots.txt` from Core.

## Demo

```bash
pnpm --filter @universal-cms/web-demo dev
# http://localhost:5174
```
