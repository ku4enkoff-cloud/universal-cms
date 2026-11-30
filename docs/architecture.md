# Архитектура универсальной CMS

Документ Stage 1. Источник требований: `docs/tz-cms.md`. Целевой репозиторий пока **не выбран** (open decision).

## 1. Обзор системы

Система состоит из двух независимых слоёв:

| Слой | Назначение | Зависимости |
|------|------------|-------------|
| **CMS Core** | Контент, медиа, SEO, формы, пользователи, настройки, REST API | PostgreSQL, объектное хранилище (S3-совместимое) |
| **Frontend Template** | Публичный сайт / лендинг | Только публичный API Core; без прямого доступа к БД |

**Инвариант:** Core не знает о дизайне, CSS и компонентах шаблона. Блоки — JSON-данные с типом и полями; шаблон сам выбирает рендерер по `type`.

```
┌──────────────┐     REST /api/v1      ┌─────────────────┐
│ Admin (React)│◄─────────────────────►│  CMS Core API   │
└──────────────┘      JWT / session    │  (NestJS)       │
                                       └────────┬────────┘
┌──────────────┐     public read API           │ Prisma
│ Site Template│◄─────────────────────►        ▼
└──────────────┘                       ┌─────────────────┐
                                       │   PostgreSQL    │
                                       └─────────────────┘
                                               +
                                       ┌─────────────────┐
                                       │ S3 / local disk │
                                       │ (media blobs)   │
                                       └─────────────────┘
```

## 2. Модули Core

| # | Модуль | Ответственность |
|---|--------|-----------------|
| 1 | **Pages** | CRUD, дерево (parent/children), slug, статусы draft/published/scheduled, preview-токен, SEO per-page |
| 2 | **Blocks** | Универсальные блоки на сущности (page / CPT entry); порядок, JSON `data`, валидация по JSON Schema |
| 3 | **Content Types (CPT)** | Динамические типы записей (услуги, кейсы, новости…); схема полей; записи + блоки + SEO |
| 4 | **Menus** | Локации меню, древовидные пункты, DnD-порядок, ссылки на page/CPT/external/custom |
| 5 | **Media** | Upload, папки, метаданные, WebP/thumbs, soft-delete |
| 6 | **SEO** | Глобальные defaults, per-entity overrides, sitemap.xml, robots.txt, redirects 301/302 |
| 7 | **Forms** | Определение форм (поля), публичный submit, заявки (submissions), уведомления |
| 8 | **Settings** | Ключ-значение / typed groups (site name, contacts, social, scripts) |
| 9 | **Users & Roles** | Auth, RBAC: Super Admin, Administrator, Editor, Content Manager |
| 10 | **API & Adapter** | REST v1, OpenAPI, `AI_INTEGRATION.md`, Template Adapter contract |

**Вне скоупа:** корзина, оплата, склад, заказы, маркетплейсы, visual page-builder уровня Webflow.

## 3. Рекомендуемый monorepo layout

Целевой стек (greenfield): **NestJS + Prisma + PostgreSQL + React/Vite + Tailwind + shadcn/ui**.

```
/
├── apps/
│   ├── api/                 # NestJS CMS Core
│   │   ├── src/
│   │   │   ├── modules/     # pages, blocks, media, seo, forms, …
│   │   │   ├── common/      # guards, filters, pagination
│   │   │   └── main.ts
│   │   ├── prisma/
│   │   │   └── schema.prisma
│   │   └── test/
│   └── admin/               # React + Vite admin UI
│       ├── src/
│       │   ├── features/    # pages, media, menus, …
│       │   ├── components/  # shadcn + domain UI
│       │   └── lib/         # api client, auth
│       └── …
├── packages/
│   ├── schemas/             # Zod / JSON Schema: blocks, forms, settings
│   │   ├── blocks/
│   │   ├── content-types/
│   │   └── index.ts
│   └── adapter/             # Template Adapter: typed client + helpers
│       ├── src/
│       │   ├── client.ts    # fetch wrappers for public API
│       │   ├── types.ts
│       │   └── mappers.ts
│       └── README.md
├── docs/                    # (в репо) OpenAPI, AI_INTEGRATION.md
├── pnpm-workspace.yaml
├── package.json
└── turbo.json               # или nx — на усмотрение Stage 2
```

**Пакеты:**
- `packages/schemas` — единый источник правды для валидации блоков (и API, и admin form builder).
- `packages/adapter` — тонкий SDK для шаблонов (Next.js / Vite / любой SSR/SSG); не тянет Nest/Prisma.

## 4. Модель данных (сводка)

Подробности — в `docs/database-schema.md`.

Ключевые сущности:

- **User**, **Role** (enum или таблица) — RBAC
- **Page** — иерархия, slug path, status, publishedAt, scheduledAt
- **Block** — `entityType` + `entityId`, `type`, `data` (JSONB), `sortOrder`
- **ContentType**, **ContentEntry** — CPT
- **Menu**, **MenuItem** — локации и дерево
- **MediaAsset**, **MediaFolder**
- **Form**, **FormField**, **FormSubmission**
- **Setting** — keyed config
- **Redirect** — from/to/code
- **SeoMeta** — polymorphic (page / entry / global)
- **Revision** — снимки сущности для rollback/preview history
- **AuditLog** (желательно с Stage 2+) — кто что менял

Версионирование контента: при publish/major-save пишется **Revision** (JSON snapshot). Черновик живёт в основной записи (`status=draft`); публикация копирует snapshot в revision и выставляет `publishedAt`.

## 5. Auth и роли

| Роль | Права (кратко) |
|------|----------------|
| **Super Admin** | Всё + управление ролями/пользователями + опасные settings |
| **Administrator** | Полный контент, медиа, SEO, формы, settings (без удаления Super Admin) |
| **Editor** | Страницы, CPT, блоки, меню, медиа; без users/settings критичных |
| **Content Manager** | Создание/редактирование контента и медиа; без publish schedule / SEO global / redirects (настраиваемо) |

Механизм:
- Admin API: JWT (access + refresh) или httpOnly cookie session.
- Публичный API: без auth для read; form submit — rate-limit + honeypot/CSRF token.
- Preview: signed short-lived token (`?previewToken=`).

Guards NestJS: `JwtAuthGuard` + `RolesGuard` на admin routes; публичные контроллеры в отдельном модуле/`Public` decorator.

## 6. Security

- Валидация всех write-payload через Zod/class-validator + JSON Schema блоков.
- Sanitize HTML-блоков (allowlist тегов) на записи.
- Upload: MIME whitelist, max size, virus-scan hook (опционально), хранение вне webroot.
- Rate limiting на `/auth/login`, `/forms/:slug/submit`, публичные read при необходимости.
- CORS: отдельный allowlist для admin origin и template origins.
- Secrets только в env; не в репозитории.
- Soft-delete для media/pages где возможно; hard-delete — роль Administrator+.

## 7. Media pipeline

1. Admin `POST /admin/media` (multipart) → API сохраняет оригинал в storage (`media/{id}/original.ext`).
2. Worker/queue (BullMQ или sync в MVP): генерация **WebP** + thumbs (`sm`/`md`/`lg`).
3. Метаданные в `MediaAsset` (width, height, mime, alt, folderId).
4. Публичный URL: CDN или signed URL; в API отдаётся объект `{ id, url, variants[], alt }`.
5. Удаление: soft-delete → GC job чистит blobs.

MVP Stage 2: sync processing; Stage 5+: очередь.

## 8. Versioning и preview

- **Draft / Published / Scheduled** на Page и ContentEntry.
- `scheduledAt` + cron/worker публикует по времени.
- **Preview:** непубликованная версия доступна по signed URL; Template Adapter умеет `getPage(slug, { previewToken })`.
- **Revisions:** append-only; UI «восстановить» создаёт новый draft из snapshot.

## 9. Template Adapter

Контракт (`packages/adapter`):

```ts
getPage(slug: string, opts?: { previewToken?: string; locale?: string }): Promise<PageDTO>
getMenu(location: string): Promise<MenuDTO>
getEntries(type: string, query?: ListQuery): Promise<Paginated<EntryDTO>>
getSettings(group?: string): Promise<SettingsDTO>
getMediaUrl(asset: MediaRef, variant?: string): string
submitForm(slug: string, payload: Record<string, unknown>): Promise<SubmitResult>
```

Шаблон мапит `block.type` → React/Vue/HTML component. Неизвестный тип — graceful fallback (null / debug placeholder).

Сопроводительные артефакты Stage 5–6:
- OpenAPI (`/api/v1/openapi.json`)
- `AI_INTEGRATION.md` — как ИИ-агентам безопасно читать/писать контент через API

## 10. Связанные документы

| Файл | Содержание |
|------|------------|
| `docs/database-schema.md` | Сущности Prisma и связи |
| `docs/api-outline.md` | REST endpoints |
| `docs/block-schemas.md` | Словари полей блоков |
| `docs/implementation-plan.md` | Этапы 2–7 и acceptance |
| `docs/project-context.md` | Цели, ограничения, open decisions |
| `docs/schemas/` | Машиночитаемые JSON Schema блоков (по мере наполнения) |
