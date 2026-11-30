# Universal CMS

Monorepo for a template-agnostic CMS Core (NestJS + Prisma + PostgreSQL), React admin, Template Adapter, and demo site.

## Stack

- **API:** NestJS, Prisma, PostgreSQL, JWT + RBAC, Swagger/OpenAPI
- **Schemas:** Zod block + CPT field dictionaries (`packages/schemas`)
- **Admin:** Vite + React + Tailwind + shadcn-style UI, TanStack Query, dnd-kit
- **Adapter:** `@universal-cms/adapter` typed public client
- **Demo:** `apps/web-demo` Vite site consuming only the Adapter

## Quick start

### 1. Postgres

```bash
docker compose up -d postgres
```

```
postgresql://cms:cms@localhost:5432/universal_cms
```

### 2. Install & migrate

```bash
pnpm install
cp .env.example apps/api/.env
pnpm db:generate
pnpm --filter @universal-cms/api exec prisma migrate deploy
pnpm db:seed
```

### 3. Run

```bash
pnpm dev:api          # :3000
pnpm dev:admin        # :5173
pnpm dev:web-demo     # :5174
```

| Surface | URL |
|---------|-----|
| API | http://localhost:3000/api/v1 |
| Swagger | http://localhost:3000/api/v1/docs |
| OpenAPI JSON | http://localhost:3000/api/v1/openapi.json |
| Admin | http://localhost:5173 |
| Demo site | http://localhost:5174 |
| robots.txt | http://localhost:3000/api/v1/seo/robots.txt |
| sitemap.xml | http://localhost:3000/api/v1/seo/sitemap.xml |

### Seed login

| Field | Value |
|-------|-------|
| Email | `admin@example.com` |
| Password | `ChangeMe123!` |

## Workspace layout

```
apps/api              NestJS CMS Core
apps/admin            React admin
apps/web-demo         Template demo (Adapter only)
packages/schemas      Block + CPT Zod schemas
packages/adapter      Public API client + block mappers
docs/                 Architecture, API outline, JSON schemas
AI_INTEGRATION.md     Agent-safe API guide
scripts/smoke.sh      Curl smoke test
docker-compose.yml
```

## Smoke test

With API running:

```bash
./scripts/smoke.sh
# or: pnpm smoke
```

Covers: login → create page → blocks → publish → public GET → form submit → robots/sitemap/OpenAPI.

## Template Adapter

See `docs/TEMPLATE_ADAPTER.md` and `packages/adapter/README.md`.

```ts
import { createCmsAdapter, sortBlocks } from '@universal-cms/adapter';
const cms = createCmsAdapter({ baseUrl: 'http://localhost:3000/api/v1' });
const page = await cms.getPage('/services');
```

## Scripts

| Script | Description |
|--------|-------------|
| `pnpm dev:api` | Nest watch |
| `pnpm dev:admin` | Admin Vite |
| `pnpm dev:web-demo` | Demo site |
| `pnpm smoke` | API curl smoke |
| `pnpm db:up` / `db:migrate` / `db:seed` | Database |
| `pnpm build` | Build all packages/apps |

## Stages

- **2** Core API + Prisma + auth + pages/blocks
- **3** Admin UI
- **4** SEO (robots, sitemap, redirects, OG, verification)
- **5** API polish + OpenAPI + `AI_INTEGRATION.md`
- **6** Template Adapter + web-demo
- **7** light smoke script (this repo); full E2E later
