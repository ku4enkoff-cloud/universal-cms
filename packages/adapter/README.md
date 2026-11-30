# @universal-cms/adapter

Typed Template Adapter for Universal CMS public API.

## Install (workspace)

```ts
import { createCmsAdapter, sortBlocks, resolveBlockComponent } from '@universal-cms/adapter';

const cms = createCmsAdapter({
  baseUrl: import.meta.env.VITE_CMS_API ?? 'http://localhost:3000/api/v1',
});

const page = await cms.getPage('/services');
for (const block of sortBlocks(page.blocks)) {
  const component = resolveBlockComponent(block.type);
  // map component → React element; unknown types → null/fallback
}
```

## Vite / Next.js wiring

1. Point `baseUrl` at your CMS Core public API (`/api/v1`).
2. Map each `block.type` to a local component (see `defaultBlockComponentMap`).
3. Unknown types must not throw — render `null` or a debug placeholder.
4. Use `submitForm(slug, payload)` for contact forms.
5. Optionally call `matchRedirect(path)` in middleware / edge.

## Demo

See `apps/web-demo` for a Vite React site that renders pages only through this adapter.
