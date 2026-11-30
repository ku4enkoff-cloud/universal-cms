# План реализации (Stages 2–7)

Stage 1 (этот документ + architecture/schema/API/blocks) — **документация**. Код полного CMS здесь не пишется.

Целевой стек: NestJS + Prisma + PostgreSQL + React/Vite + Tailwind + shadcn. Репозиторий: **TBD**.

---

## Порядок этапов

| Stage | Название | Фокус |
|-------|----------|-------|
| 1 | Architecture | Docs (готово) |
| 2 | CMS Core | API + Prisma + auth + pages/blocks/CPT/media/forms/settings |
| 3 | Admin UI | React admin поверх admin API |
| 4 | SEO | Global/per-entity SEO, sitemap, robots, redirects |
| 5 | API polish | Public DTO, OpenAPI, rate limits, AI_INTEGRATION.md |
| 6 | Template Adapter | `packages/adapter` + demo template wiring |
| 7 | Testing | E2E, contract tests, load smoke |

SEO можно частично заложить в Stage 2 (модели), UI/эндпоинты — Stage 4.

---

## Stage 2 — CMS Core

**Сделать:**
- Monorepo skeleton: `apps/api`, `packages/schemas`
- Prisma schema по `database-schema.md`, миграции, seed (admin + menus + settings)
- Auth JWT + RBAC guards
- Modules: Pages, Blocks, ContentTypes/Entries, Menus, Media (upload + sync thumbs MVP), Forms/Submissions, Settings, Revisions (базово)
- Admin REST CRUD (без полировки public DX)
- Валидация блоков через Zod из `packages/schemas`

**Не делать:** полноценный admin UI, Template Adapter, e-commerce.

**Acceptance:**
- [ ] `pnpm` workspace поднимается; `api` стартует с Postgres
- [ ] Login → JWT → CRUD page + blocks
- [ ] Upload media → запись в БД + файл на disk/S3
- [ ] Form submit пишет Submission
- [ ] Роли ограничивают users/settings
- [ ] Unit/integration tests на pages + auth

### Первый PR slice (рекомендация)

Минимальный вертикальный срез после выбора репо:

1. Scaffold monorepo + NestJS + Prisma `User`/`Page`/`Block`
2. Auth login + create/get page + put blocks
3. Seed Super Admin  
4. CI: lint + test + migrate  

Название ветки (пример): `cursor/cms-core-scaffold-…`  
Не включать admin UI в первый PR.

---

## Stage 3 — Admin UI

**Сделать:**
- `apps/admin` Vite + React + Tailwind + shadcn
- Auth screens, layout, RBAC-aware nav
- Pages: tree, editor, block list DnD (dnd-kit), preview link
- CPT entries, Menus DnD, Media library, Forms + submissions inbox, Settings
- RHF + Zod (shared schemas), TanStack Query

**Acceptance:**
- [ ] Editor может создать страницу, набрать блоки, сохранить draft, publish
- [ ] DnD порядка блоков и пунктов меню работает
- [ ] Media upload + insert imageId в блок
- [ ] Content Manager не видит Users

---

## Stage 4 — SEO

**Сделать:**
- SeoMeta UI + admin/public endpoints
- Redirects CRUD + match helper
- `sitemap.xml`, `robots.txt`
- Per-page/entry SEO fields в admin
- noindex, canonical, OG image

**Acceptance:**
- [ ] Опубликованные pages/entries попадают в sitemap
- [ ] Redirect 301 работает через API match
- [ ] Meta отдаётся в public page DTO

---

## Stage 5 — API polish

**Сделать:**
- Стабильные public DTO (резолв media)
- Пагинация/фильтры единообразно
- OpenAPI (`/openapi.json`)
- Rate limits, CORS production config
- Preview token flow end-to-end
- Schedule publish worker
- `AI_INTEGRATION.md`

**Acceptance:**
- [ ] Public API покрыт OpenAPI; пример из `api-outline.md` совпадает
- [ ] Preview draft по token
- [ ] Scheduled page публикуется job'ом
- [ ] AI_INTEGRATION.md ревьюится по чеклисту безопасности

---

## Stage 6 — Template Adapter

**Сделать:**
- `packages/adapter` typed client
- README: wiring Next.js / Vite
- Demo mapping 5–7 блоков (hero, text, gallery, faq, cta, services, html)
- Опционально: пример шаблона в `apps/web-demo` (если репо позволит)

**Acceptance:**
- [ ] Demo template рендерит страницу только через Adapter
- [ ] Неизвестный block type не падает
- [ ] Form submit с шаблона проходит

---

## Stage 7 — Testing

**Сделать:**
- Contract tests public API
- E2E admin (Playwright): login → edit → publish
- Schema validation tests для всех block types
- Smoke load на GET page
- Security checklist: authz, upload MIME, HTML sanitize

**Acceptance:**
- [ ] CI green: unit + integration + e2e smoke
- [ ] Coverage критичных модулей (auth, pages, blocks) согласована с командой
- [ ] Регрессии по slug/path и RBAC закрыты тестами

---

## Зависимости и риски

| Риск | Митигация |
|------|-----------|
| Нет целевого репо | Docs в Project store; Stage 2 стартует после выбора/создания репо |
| Полиморфные FK | App-level integrity + cascade в сервисах |
| Media/CDN | MVP local/S3; CDN URL через env |
| Rich-text vs Markdown | MVP Markdown в `text`/`faq`; rich-text — отдельное решение |
| Кастомные блоки шаблона | Registry в schemas без миграций |

---

## Definition of Done проекта (после Stage 7)

- Core + Admin закрывают модули ТЗ 1–9  
- Public API + Adapter позволяют собрать многостраничный сайт без e-commerce  
- SEO: sitemap, robots, redirects  
- Документы AI_INTEGRATION + OpenAPI актуальны  
- Нет cart/checkout/payments/inventory в коде и схеме  
