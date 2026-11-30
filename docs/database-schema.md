# Схема БД (Prisma-oriented)

Целевая СУБД: **PostgreSQL**. ORM: **Prisma**. JSONB для гибких полей блоков и CPT.

Соглашения:
- `id` — `uuid` (`@id @default(uuid())`)
- timestamps: `createdAt`, `updatedAt`
- soft-delete где указано: `deletedAt DateTime?`
- уникальность slug — в рамках родителя / типа
- enum'ы Prisma или PostgreSQL enums

---

## ER-обзор (текстом)

```
User ──< AuditLog
Role (enum on User)

Page ──< Block (entityType=page)
Page ──< Revision
Page ── SeoMeta (polymorphic)
Page (self-ref parentId) ── дерево

ContentType ──< ContentEntry ──< Block (entityType=entry)
ContentEntry ── SeoMeta / Revision

Menu ──< MenuItem (self-ref parentId)

MediaFolder (self-ref) ──< MediaAsset

Form ──< FormField
Form ──< FormSubmission

Setting (key unique)
Redirect
SeoMeta (global row или group=site)
```

---

## Enums

```prisma
enum UserRole {
  SUPER_ADMIN
  ADMINISTRATOR
  EDITOR
  CONTENT_MANAGER
}

enum PublishStatus {
  DRAFT
  PUBLISHED
  SCHEDULED
  ARCHIVED
}

enum BlockEntityType {
  PAGE
  ENTRY
}

enum MenuItemType {
  PAGE
  ENTRY
  CUSTOM
  EXTERNAL
}

enum RedirectType {
  PERMANENT   // 301
  TEMPORARY   // 302
}

enum MediaStatus {
  PROCESSING
  READY
  FAILED
  DELETED
}
```

---

## User

| Поле | Тип | Примечание |
|------|-----|------------|
| id | Uuid | PK |
| email | String @unique | |
| passwordHash | String | argon2/bcrypt |
| name | String | |
| role | UserRole | |
| isActive | Boolean | default true |
| lastLoginAt | DateTime? | |
| createdAt / updatedAt | DateTime | |

Связи: `revisions` (optional author), `auditLogs`, `submissions` (handledBy?).

---

## Page

| Поле | Тип | Примечание |
|------|-----|------------|
| id | Uuid | |
| parentId | Uuid? | FK → Page, дерево |
| title | String | |
| slug | String | сегмент URL |
| path | String @unique | денормализованный полный путь `/a/b` |
| status | PublishStatus | |
| publishedAt | DateTime? | |
| scheduledAt | DateTime? | |
| templateKey | String? | подсказка шаблону, не обязательна |
| sortOrder | Int | среди siblings |
| createdById / updatedById | Uuid? | |
| deletedAt | DateTime? | soft |
| createdAt / updatedAt | DateTime | |

Индексы: `parentId`, `status`, `path`, `scheduledAt`.

Связи: `parent`, `children`, `blocks`, `seo`, `revisions`.

---

## Block

| Поле | Тип | Примечание |
|------|-----|------------|
| id | Uuid | |
| entityType | BlockEntityType | PAGE \| ENTRY |
| entityId | Uuid | полиморфный FK (без DB FK или с check в app) |
| type | String | `hero`, `text`, `gallery`, … |
| data | Json | валидируется JSON Schema / Zod |
| sortOrder | Int | |
| isVisible | Boolean | default true |
| createdAt / updatedAt | DateTime | |

Индекс: `@@index([entityType, entityId, sortOrder])`.

---

## ContentType (CPT)

| Поле | Тип | Примечание |
|------|-----|------------|
| id | Uuid | |
| key | String @unique | `services`, `cases`, `news` |
| name | String | отображаемое |
| description | String? | |
| fieldsSchema | Json | JSON Schema полей записи |
| hasBlocks | Boolean | default true |
| hasSeo | Boolean | default true |
| isHierarchical | Boolean | default false |
| createdAt / updatedAt | DateTime | |

---

## ContentEntry

| Поле | Тип | Примечание |
|------|-----|------------|
| id | Uuid | |
| contentTypeId | Uuid | FK |
| parentId | Uuid? | если hierarchical |
| title | String | |
| slug | String | unique per type: `@@unique([contentTypeId, slug])` |
| status | PublishStatus | |
| publishedAt / scheduledAt | DateTime? | |
| data | Json | значения fieldsSchema |
| sortOrder | Int | |
| deletedAt | DateTime? | |
| createdAt / updatedAt | DateTime | |

Связи: `contentType`, `blocks`, `seo`, `revisions`.

---

## Menu / MenuItem

**Menu**

| Поле | Тип |
|------|-----|
| id | Uuid |
| key | String @unique | `header`, `footer`, … |
| name | String |
| createdAt / updatedAt | DateTime |

**MenuItem**

| Поле | Тип | Примечание |
|------|-----|------------|
| id | Uuid | |
| menuId | Uuid | |
| parentId | Uuid? | дерево |
| label | String | |
| type | MenuItemType | |
| pageId | Uuid? | |
| entryId | Uuid? | |
| url | String? | custom/external |
| target | String? | `_blank` |
| sortOrder | Int | |
| isVisible | Boolean | |

---

## MediaFolder / MediaAsset

**MediaFolder:** id, parentId?, name, createdAt/updatedAt.

**MediaAsset**

| Поле | Тип | Примечание |
|------|-----|------------|
| id | Uuid | |
| folderId | Uuid? | |
| filename | String | original name |
| storageKey | String | path in S3/disk |
| mimeType | String | |
| size | Int | bytes |
| width / height | Int? | |
| alt | String? | |
| title | String? | |
| status | MediaStatus | |
| variants | Json? | `{ webp, thumbs: { sm, md, lg } }` |
| uploadedById | Uuid? | |
| deletedAt | DateTime? | |
| createdAt / updatedAt | DateTime | |

---

## Form / FormField / FormSubmission

**Form:** id, slug @unique, name, successMessage?, notifyEmail?, isActive, createdAt/updatedAt.

**FormField:** id, formId, key, label, fieldType (`text|email|phone|textarea|select|checkbox|file`), options Json?, validation Json?, sortOrder, isRequired.

**FormSubmission:** id, formId, payload Json, meta Json? (ip, ua), status (`new|read|archived`), createdAt.

---

## Setting

| Поле | Тип | Примечание |
|------|-----|------------|
| id | Uuid | |
| key | String @unique | `site.name`, `contacts.phone` |
| group | String | `site`, `contacts`, `social`, `scripts` |
| value | Json | |
| updatedAt | DateTime | |

---

## Redirect

| Поле | Тип |
|------|-----|
| id | Uuid |
| fromPath | String @unique |
| toPath | String |
| type | RedirectType |
| isActive | Boolean |
| createdAt / updatedAt | DateTime |

---

## SeoMeta

Полиморфная таблица:

| Поле | Тип | Примечание |
|------|-----|------------|
| id | Uuid | |
| entityType | String | `page` \| `entry` \| `global` |
| entityId | Uuid? | null для global |
| metaTitle | String? | |
| metaDescription | String? | |
| ogImageId | Uuid? | FK MediaAsset |
| canonicalUrl | String? | |
| noindex | Boolean | default false |
| extra | Json? | JSON-LD fragments, etc. |

`@@unique([entityType, entityId])`.

---

## Revision

| Поле | Тип | Примечание |
|------|-----|------------|
| id | Uuid | |
| entityType | String | `page` \| `entry` |
| entityId | Uuid | |
| snapshot | Json | полная копия + blocks |
| label | String? | `publish`, `autosave` |
| createdById | Uuid? | |
| createdAt | DateTime | |

Индекс: `[entityType, entityId, createdAt]`.

---

## AuditLog (рекомендуется)

id, actorId?, action, entityType, entityId?, diff Json?, ip?, createdAt.

---

## Связи (Prisma sketch)

```prisma
model Page {
  id           String        @id @default(uuid())
  parentId     String?
  parent       Page?         @relation("PageTree", fields: [parentId], references: [id])
  children     Page[]        @relation("PageTree")
  title        String
  slug         String
  path         String        @unique
  status       PublishStatus @default(DRAFT)
  publishedAt  DateTime?
  scheduledAt  DateTime?
  templateKey  String?
  sortOrder    Int           @default(0)
  deletedAt    DateTime?
  createdAt    DateTime      @default(now())
  updatedAt    DateTime      @updatedAt
}

// Block, ContentType, ContentEntry, Menu, MenuItem,
// MediaFolder, MediaAsset, Form, FormField, FormSubmission,
// Setting, Redirect, SeoMeta, Revision, User — по таблицам выше.
```

Полный `schema.prisma` появляется в Stage 2 (CMS Core), в `apps/api/prisma/schema.prisma`.

---

## Миграции и сиды

1. Initial schema + enums  
2. Seed: Super Admin user, default menus (`header`, `footer`), global SeoMeta, base Settings, demo ContentTypes (`services`, `news`)  
3. Индексы под list/filter API  

---

## Замечания по целостности

- Полиморфные `Block` / `SeoMeta` / `Revision` — целостность на уровне сервиса NestJS (или отдельные таблицы `PageBlock` / `EntryBlock`, если захотим жёсткие FK; **рекомендация Stage 1:** одна таблица Block + app-level cascade delete).
- Пересчёт `Page.path` при rename/move — транзакция + обновление потомков.
- Уникальность `Menu.key`, `ContentType.key`, `Form.slug`, `Setting.key`, `Redirect.fromPath`.
