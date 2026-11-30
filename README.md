# Universal CMS

Monorepo for a template-agnostic CMS Core (NestJS + Prisma + PostgreSQL) and a React admin.

## Stack

- **API:** NestJS, Prisma, PostgreSQL, JWT + RBAC, Swagger
- **Schemas:** shared Zod block validators (`packages/schemas`)
- **Admin:** Vite + React + Tailwind + shadcn-style UI, RHF, TanStack Query, dnd-kit

## Quick start

### 1. Postgres

```bash
docker compose up -d postgres
```

Default connection (also in `.env.example`):

```
postgresql://cms:cms@localhost:5432/universal_cms
```

### 2. Install & migrate

```bash
pnpm install
cp .env.example apps/api/.env   # edit secrets if needed
pnpm db:generate
pnpm --filter @universal-cms/api exec prisma migrate dev --name init
pnpm db:seed
```

### 3. Run API + Admin

```bash
pnpm dev:api
# in another terminal:
pnpm --filter @universal-cms/admin dev
# or:
pnpm dev:admin
```

- API base: `http://localhost:3000/api/v1`
- Swagger UI: `http://localhost:3000/api/v1/docs`
- OpenAPI JSON: `http://localhost:3000/api/v1/openapi.json`
- Admin UI: `http://localhost:5173` (proxies `/api` and `/uploads` to the API)

### Seed login

| Field    | Value             |
|----------|-------------------|
| Email    | `admin@example.com` |
| Password | `ChangeMe123!`    |
| Role     | Super Admin       |

Override via `SEED_ADMIN_*` env vars before `pnpm db:seed`.

## Workspace layout

```
apps/api          NestJS CMS Core
apps/admin        React admin (Stage 3)
packages/schemas  Zod block schemas + registry
docker-compose.yml
```

### Admin features

- Login + JWT session (localStorage) with refresh
- RBAC-aware nav (Users hidden for Content Manager / Editor)
- Dashboard stats, Pages editor with SEO + block DnD, CPT entries
- Menus DnD, Media upload/library, Forms + submissions, SEO/redirects, Settings

## Auth & roles

| Role             | Notes |
|------------------|-------|
| SUPER_ADMIN      | Full access incl. users |
| ADMINISTRATOR    | Content + settings; users except Super Admin |
| EDITOR           | Pages/CPT/blocks; publish |
| CONTENT_MANAGER  | Create/edit content; no publish / users / settings writes |

Admin routes require `Authorization: Bearer <accessToken>`.

Login:

```bash
curl -s http://localhost:3000/api/v1/admin/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"ChangeMe123!"}'
```

## Useful admin endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/admin/auth/login` | JWT login |
| GET | `/admin/me` | Current user |
| CRUD | `/admin/users` | User management |
| CRUD | `/admin/pages` | Pages (+ publish / schedule / duplicate) |
| PUT | `/admin/pages/:id/blocks` | Replace ordered blocks |
| CRUD | `/admin/blocks` | Single-block ops |
| CRUD | `/admin/content-types` | CPT definitions |
| CRUD | `/admin/content-types/:key/entries` | CPT entries |
| GET/PUT | `/admin/settings` | Site settings |

## Public endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/pages` | Published pages |
| GET | `/pages/*path` | Page by path + blocks + SEO |
| GET | `/content/:type` | Published CPT list |
| GET | `/content/:type/:slug` | Published entry |
| GET | `/menus/:location` | Menu tree |
| GET | `/settings` | Public settings |
| GET | `/preview/pages/*path?previewToken=` | Draft preview |

## Scripts

| Script | Description |
|--------|-------------|
| `pnpm dev:api` | Nest watch mode |
| `pnpm dev:admin` | Vite admin on :5173 |
| `pnpm db:up` | Start Postgres via Compose |
| `pnpm db:migrate` | `prisma migrate deploy` |
| `pnpm db:seed` | Seed Super Admin + defaults |
| `pnpm build` | Build all packages |

## Stage scope

**Stages 2–3:** CMS Core API + Admin UI. Out of scope: Template Adapter demo, advanced media WebP/thumbs queue.
