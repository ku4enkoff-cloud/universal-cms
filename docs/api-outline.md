# REST API Outline — `/api/v1`

Два контура:

- **Public** — чтение опубликованного контента + submit форм (для Template / сайта).
- **Admin** — полный CRUD под JWT + RBAC.

Base URL: `/api/v1`  
Admin prefix: `/api/v1/admin`  
Content-Type: `application/json` (кроме multipart media).

---

## 1. Конвенции

### Пагинация

Query:

| Параметр | Default | Описание |
|----------|---------|----------|
| `page` | 1 | 1-based |
| `pageSize` | 20 | max 100 |
| `sort` | `-updatedAt` | поле; `-` = desc |

Ответ списка:

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 42,
    "totalPages": 3
  }
}
```

### Фильтры

- `status=published|draft|scheduled|archived`
- `q=` — полнотекст/ILIKE по title/slug
- `parentId=` / `parentId=null` — корень
- `type=` — block type или content type key
- `folderId=` — media
- `from=` / `to=` — ISO dates для submissions

### Ошибки

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "details": [{ "path": "slug", "message": "required" }]
}
```

Коды: 400 validation, 401 unauthorized, 403 forbidden, 404 not found, 409 conflict (slug), 429 rate limit.

### Auth (admin)

- `POST /api/v1/admin/auth/login` → `{ accessToken, refreshToken, user }`
- `POST /api/v1/admin/auth/refresh`
- `POST /api/v1/admin/auth/logout`
- Header: `Authorization: Bearer <accessToken>`

---

## 2. Public endpoints

| Method | Path | Описание |
|--------|------|----------|
| GET | `/pages` | Список опубликованных (плоский или `?tree=1`) |
| GET | `/pages/*path` | Страница по path + blocks + seo (`*` catch-all) |
| GET | `/pages/by-id/:id` | Опционально |
| GET | `/content/:type` | Записи CPT (`services`, `news`, …) |
| GET | `/content/:type/:slug` | Одна запись + blocks + seo |
| GET | `/menus/:location` | Меню по key (`header`) |
| GET | `/settings` | Публичные settings (`?group=site`) |
| GET | `/settings/:key` | Один ключ |
| GET | `/media/:id` | Метаданные + URLs variants |
| GET | `/seo/sitemap.xml` | Sitemap |
| GET | `/seo/robots.txt` | Robots |
| GET | `/redirects/match?path=` | Резолв редиректа (или middleware на edge) |
| GET | `/forms/:slug` | Публичная схема формы (поля без notifyEmail) |
| POST | `/forms/:slug/submit` | Отправка заявки |
| GET | `/preview/pages/*path` | Draft по `previewToken` query |

Публичные GET не отдают draft/scheduled без валидного preview token.

---

## 3. Admin endpoints

### Auth & users

| Method | Path | Roles |
|--------|------|-------|
| POST | `/admin/auth/login` | public |
| POST | `/admin/auth/refresh` | public |
| GET | `/admin/me` | any auth |
| GET/POST | `/admin/users` | Super Admin, Administrator |
| PATCH/DELETE | `/admin/users/:id` | Super Admin, Administrator |

### Pages

| Method | Path | Описание |
|--------|------|----------|
| GET | `/admin/pages` | Список + фильтры (все статусы) |
| GET | `/admin/pages/:id` | Страница + blocks |
| POST | `/admin/pages` | Создать |
| PATCH | `/admin/pages/:id` | Обновить meta/slug/status |
| DELETE | `/admin/pages/:id` | Soft-delete |
| POST | `/admin/pages/:id/publish` | Publish now |
| POST | `/admin/pages/:id/schedule` | Body: `{ scheduledAt }` |
| POST | `/admin/pages/:id/duplicate` | |
| POST | `/admin/pages/:id/preview-token` | Выдать token |
| PUT | `/admin/pages/:id/blocks` | Заменить упорядоченный массив блоков |
| PATCH | `/admin/pages/:id/blocks/reorder` | DnD: `{ ids: [] }` |

### Blocks (точечно)

| Method | Path |
|--------|------|
| POST | `/admin/blocks` |
| PATCH | `/admin/blocks/:id` |
| DELETE | `/admin/blocks/:id` |

### Content types & entries

| Method | Path |
|--------|------|
| GET/POST | `/admin/content-types` |
| PATCH/DELETE | `/admin/content-types/:id` |
| GET/POST | `/admin/content-types/:key/entries` |
| GET/PATCH/DELETE | `/admin/content-types/:key/entries/:id` |
| PUT | `/admin/content-types/:key/entries/:id/blocks` |
| POST | `…/publish` \| `…/schedule` \| `…/preview-token` |

### Menus

| Method | Path |
|--------|------|
| GET/POST | `/admin/menus` |
| GET/PATCH/DELETE | `/admin/menus/:id` |
| PUT | `/admin/menus/:id/items` | Полное дерево / порядок |

### Media

| Method | Path |
|--------|------|
| GET | `/admin/media` |
| POST | `/admin/media` | multipart |
| PATCH | `/admin/media/:id` | alt, folder |
| DELETE | `/admin/media/:id` |
| GET/POST | `/admin/media/folders` |
| PATCH/DELETE | `/admin/media/folders/:id` |

### SEO

| Method | Path |
|--------|------|
| GET/PATCH | `/admin/seo/global` |
| GET/PUT | `/admin/seo/:entityType/:entityId` |
| GET/POST | `/admin/redirects` |
| PATCH/DELETE | `/admin/redirects/:id` |
| POST | `/admin/seo/sitemap/rebuild` | опционально |

### Forms

| Method | Path |
|--------|------|
| GET/POST | `/admin/forms` |
| GET/PATCH/DELETE | `/admin/forms/:id` |
| PUT | `/admin/forms/:id/fields` |
| GET | `/admin/forms/:id/submissions` |
| PATCH | `/admin/forms/:id/submissions/:sid` | status |
| DELETE | `/admin/forms/:id/submissions/:sid` |

### Settings & revisions

| Method | Path |
|--------|------|
| GET | `/admin/settings` |
| PUT | `/admin/settings/:key` |
| PUT | `/admin/settings/group/:group` | batch |
| GET | `/admin/revisions?entityType=&entityId=` |
| POST | `/admin/revisions/:id/restore` |

---

## 4. Пример: страница с блоками (public GET)

`GET /api/v1/pages/services`

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "title": "Услуги",
  "slug": "services",
  "path": "/services",
  "status": "published",
  "publishedAt": "2026-11-01T10:00:00.000Z",
  "templateKey": "default",
  "seo": {
    "metaTitle": "Услуги компании — Example",
    "metaDescription": "Полный спектр услуг для бизнеса",
    "ogImage": {
      "id": "m111…",
      "url": "https://cdn.example.com/media/m111/og.webp",
      "alt": "Услуги"
    },
    "canonicalUrl": "https://example.com/services",
    "noindex": false
  },
  "blocks": [
    {
      "id": "b100…",
      "type": "hero",
      "sortOrder": 0,
      "data": {
        "heading": "Наши услуги",
        "subheading": "Решения под ключ",
        "ctaLabel": "Оставить заявку",
        "ctaHref": "/contacts",
        "backgroundImageId": "m222…",
        "backgroundImage": {
          "id": "m222…",
          "url": "https://cdn.example.com/media/m222/lg.webp",
          "alt": "Hero"
        },
        "align": "center"
      }
    },
    {
      "id": "b101…",
      "type": "services",
      "sortOrder": 1,
      "data": {
        "heading": "Направления",
        "items": [
          {
            "title": "Консалтинг",
            "description": "Стратегия и аудит",
            "icon": "briefcase",
            "href": "/services/consulting",
            "imageId": null
          },
          {
            "title": "Внедрение",
            "description": "От пилота до production",
            "icon": "rocket",
            "href": "/services/delivery",
            "imageId": null
          }
        ],
        "columns": 3
      }
    },
    {
      "id": "b102…",
      "type": "faq",
      "sortOrder": 2,
      "data": {
        "heading": "Частые вопросы",
        "items": [
          {
            "question": "Сколько длится проект?",
            "answer": "От 4 до 12 недель в зависимости от объёма."
          }
        ]
      }
    },
    {
      "id": "b103…",
      "type": "cta",
      "sortOrder": 3,
      "data": {
        "heading": "Готовы обсудить задачу?",
        "text": "Оставьте контакты — ответим в течение дня.",
        "buttonLabel": "Связаться",
        "buttonHref": "/contacts",
        "variant": "primary"
      }
    }
  ]
}
```

Шаблон рендерит `blocks[]` по `type`. Поля `backgroundImage` / resolved media — удобство Adapter'а (Core может отдавать только id; Adapter гидратирует — решение Stage 5; **рекомендация:** Core резолвит media refs в public DTO).

---

## 5. OpenAPI и AI

- Спека: `GET /api/v1/openapi.json` (Nest Swagger).
- Документ для агентов: `AI_INTEGRATION.md` в корне репо (Stage 5) — auth, безопасные write-scope, примеры create page + blocks, идемпотентность, запрет e-commerce полей.
