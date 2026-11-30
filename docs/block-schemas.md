# Схемы стандартных блоков

Блоки **template-agnostic**: Core хранит `type` + `data` (JSON). Frontend выбирает компонент. Валидация — Zod в `packages/schemas` и зеркальные JSON Schema в `docs/schemas/`.

Общие правила:
- Неизвестные `type` не ломают API; admin показывает warning; template — fallback.
- Media ссылаются через `*ImageId` / `*Id` (uuid); public DTO может гидратировать объекты.
- HTML только в `html` блоке; sanitize на записи.
- Все блоки опционально поддерживают `anchor?: string` (id секции) — если не указано в таблице, поле всё равно разрешено в `additionalProperties` policy: **запрещены** (strict schemas).

Ниже: словарь полей в стиле JSON Schema (упрощённо).

---

## 1. `hero`

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| heading | string | yes | max 200 |
| subheading | string | no | max 500 |
| ctaLabel | string | no | |
| ctaHref | string | no | internal path or URL |
| secondaryCtaLabel | string | no | |
| secondaryCtaHref | string | no | |
| backgroundImageId | uuid \| null | no | |
| backgroundVideoUrl | string (uri) | no | |
| align | enum | no | `left` \| `center` \| `right`, default `center` |
| theme | enum | no | `light` \| `dark` \| `auto` |

---

## 2. `text`

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| heading | string | no | |
| body | string | yes | Markdown или rich-text JSON (решение: **Markdown** в MVP) |
| columns | enum | no | `1` \| `2`, default `1` |

---

## 3. `image`

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| imageId | uuid | yes | |
| alt | string | no | override asset alt |
| caption | string | no | |
| linkHref | string | no | |
| aspectRatio | string | no | e.g. `16/9` |
| size | enum | no | `sm` \| `md` \| `lg` \| `full` |

---

## 4. `gallery`

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| heading | string | no | |
| items | array | yes | min 1 |
| items[].imageId | uuid | yes | |
| items[].alt | string | no | |
| items[].caption | string | no | |
| layout | enum | no | `grid` \| `carousel`, default `grid` |
| columns | integer | no | 2–6, default 3 |

---

## 5. `video`

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| heading | string | no | |
| provider | enum | yes | `youtube` \| `vimeo` \| `file` |
| url | string | yes | embed or file URL |
| posterImageId | uuid \| null | no | |
| autoplay | boolean | no | default false |

---

## 6. `services`

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| heading | string | no | |
| intro | string | no | |
| items | array | yes | |
| items[].title | string | yes | |
| items[].description | string | no | |
| items[].icon | string | no | icon key |
| items[].imageId | uuid \| null | no | |
| items[].href | string | no | |
| columns | integer | no | 2–4, default 3 |

---

## 7. `features`

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| heading | string | no | |
| items | array | yes | |
| items[].title | string | yes | |
| items[].description | string | no | |
| items[].icon | string | no | |
| layout | enum | no | `list` \| `grid` |

---

## 8. `faq`

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| heading | string | no | |
| items | array | yes | |
| items[].question | string | yes | |
| items[].answer | string | yes | Markdown |

---

## 9. `cta`

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| heading | string | yes | |
| text | string | no | |
| buttonLabel | string | yes | |
| buttonHref | string | yes | |
| variant | enum | no | `primary` \| `secondary` \| `outline` |
| backgroundImageId | uuid \| null | no | |

---

## 10. `testimonials`

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| heading | string | no | |
| items | array | yes | |
| items[].quote | string | yes | |
| items[].author | string | yes | |
| items[].role | string | no | |
| items[].company | string | no | |
| items[].avatarId | uuid \| null | no | |
| layout | enum | no | `carousel` \| `grid` |

---

## 11. `logos`

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| heading | string | no | |
| items | array | yes | |
| items[].imageId | uuid | yes | |
| items[].href | string | no | |
| items[].alt | string | no | |

---

## 12. `stats`

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| heading | string | no | |
| items | array | yes | |
| items[].value | string | yes | `"120+"` |
| items[].label | string | yes | |
| items[].suffix | string | no | |

---

## 13. `pricing`

> Не e-commerce: только презентационные тарифы без корзины/оплаты.

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| heading | string | no | |
| items | array | yes | |
| items[].name | string | yes | |
| items[].price | string | yes | `"от 50 000 ₽"` |
| items[].period | string | no | `/ мес` |
| items[].features | string[] | no | |
| items[].ctaLabel | string | no | |
| items[].ctaHref | string | no | |
| items[].highlighted | boolean | no | |

---

## 14. `contact`

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| heading | string | no | |
| text | string | no | |
| formSlug | string | no | связь с Form |
| showPhone | boolean | no | тянет из settings |
| showEmail | boolean | no | |
| showAddress | boolean | no | |

---

## 15. `map`

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| heading | string | no | |
| lat | number | yes | |
| lng | number | yes | |
| zoom | integer | no | default 14 |
| markerLabel | string | no | |
| embedUrl | string (uri) | no | альтернатива lat/lng |

---

## 16. `columns`

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| columns | array | yes | 2–4 |
| columns[].heading | string | no | |
| columns[].body | string | yes | Markdown |
| columns[].imageId | uuid \| null | no | |

---

## 17. `html`

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| html | string | yes | sanitized allowlist |
| cssClass | string | no | hint for template |

Allowlist MVP: `p, br, strong, em, a, ul, ol, li, h2–h4, table, thead, tbody, tr, th, td, img, iframe(youtube/vimeo)`.

---

## 18. `spacer` / `divider`

**`spacer`:** `{ size: "sm"|"md"|"lg" }`  
**`divider`:** `{ style: "line"|"dashed"|"none", label?: string }`

---

## Реестр типов (Core)

Сиды Stage 2 регистрируют allowlist:

```
hero, text, image, gallery, video, services, features, faq, cta,
testimonials, logos, stats, pricing, contact, map, columns, html,
spacer, divider
```

CPT и кастомные типы блоков добавляются позже через registry в `packages/schemas` без миграции БД (достаточно нового schema-файла + deploy admin/api).

Машиночитаемые черновики: `docs/schemas/blocks/*.schema.json`.
