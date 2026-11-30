# AI Integration Guide — Universal CMS

How AI agents should safely read and write content through the Core API.

## Base

- API: `/api/v1`
- OpenAPI: `GET /api/v1/openapi.json` (Swagger UI: `/api/v1/docs`)
- Admin writes require JWT (`Authorization: Bearer <accessToken>`)
- Public reads do **not** require auth

## Auth (admin)

```http
POST /api/v1/admin/auth/login
Content-Type: application/json

{"email":"admin@example.com","password":"…"}
```

Response: `{ accessToken, refreshToken, user }`.

Refresh via `POST /api/v1/admin/auth/refresh` with `{ refreshToken }`.

## Safe write scope

Prefer these operations for agents:

| Action | Endpoint |
|--------|----------|
| Create draft page | `POST /admin/pages` |
| Update page meta/SEO | `PATCH /admin/pages/:id` |
| Replace blocks | `PUT /admin/pages/:id/blocks` |
| Publish | `POST /admin/pages/:id/publish` |
| Create CPT entry | `POST /admin/content-types/:key/entries` |
| Upsert setting | `PUT /admin/settings/:key` |

Avoid unless explicitly authorized:

- Deleting users / Super Admin
- Hard-deleting published content without soft-delete
- Changing roles of other Super Admins
- Uploading arbitrary binaries outside media MIME allowlist

## Idempotency tips

- Page uniqueness is by `path` (derived from parent + slug). Re-create conflicts return **409**.
- Prefer `GET /admin/pages?q=` then `PATCH` existing draft.
- Block replace (`PUT …/blocks`) is full-array replace — send complete ordered list.

## Example: create page + blocks

```bash
TOKEN=$(curl -s http://localhost:3000/api/v1/admin/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"ChangeMe123!"}' | jq -r .accessToken)

PAGE=$(curl -s http://localhost:3000/api/v1/admin/pages \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"title":"About","slug":"about","seo":{"metaTitle":"About"}}')

ID=$(echo "$PAGE" | jq -r .id)

curl -s http://localhost:3000/api/v1/admin/pages/$ID/blocks \
  -X PUT -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"blocks":[{"type":"hero","data":{"heading":"About us","align":"center"}},{"type":"text","data":{"body":"Hello"}}]}'

curl -s http://localhost:3000/api/v1/admin/pages/$ID/publish \
  -X POST -H "Authorization: Bearer $TOKEN"
```

Public read:

```bash
curl -s http://localhost:3000/api/v1/pages/about | jq .
```

## Content model notes

- Blocks are template-agnostic: `{ type, data, sortOrder }`.
- Validate `data` against `@universal-cms/schemas` / `docs/schemas/blocks/*.schema.json`.
- Unknown block types are stored with a warning; templates must fallback gracefully.
- **No e-commerce fields** (cart, checkout, payments, inventory) — out of scope.

## Public SEO helpers

- `GET /api/v1/seo/robots.txt`
- `GET /api/v1/seo/sitemap.xml`
- `GET /api/v1/redirects/match?path=/old`

## Security checklist for agents

1. Never log or commit secrets / JWT refresh tokens.
2. Sanitize HTML blocks (`html` type) — Core applies allowlist on write where implemented.
3. Respect RBAC: Content Managers cannot manage users or publish if denied.
4. Rate limits apply to login and form submit.
5. Prefer draft → preview → publish over direct publish in automation.
