#!/usr/bin/env bash
set -euo pipefail

BASE="${CMS_API:-http://localhost:3000/api/v1}"
EMAIL="${SEED_ADMIN_EMAIL:-admin@example.com}"
PASSWORD="${SEED_ADMIN_PASSWORD:-ChangeMe123!}"

echo "==> Login"
LOGIN=$(curl -sS -X POST "$BASE/admin/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")
TOKEN=$(printf '%s' "$LOGIN" | node -e "let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>{const j=JSON.parse(d); if(!j.accessToken) process.exit(2); console.log(j.accessToken)})")
AUTH="Authorization: Bearer $TOKEN"
echo "    ok"

SLUG="smoke-$(date +%s)"
echo "==> Create page /$SLUG"
PAGE=$(curl -sS -X POST "$BASE/admin/pages" \
  -H "$AUTH" -H 'Content-Type: application/json' \
  -d "{\"title\":\"Smoke $SLUG\",\"slug\":\"$SLUG\",\"seo\":{\"metaTitle\":\"Smoke\"}}")
PAGE_ID=$(printf '%s' "$PAGE" | node -e "let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>console.log(JSON.parse(d).id))")
echo "    id=$PAGE_ID"

echo "==> Put blocks"
curl -sS -X PUT "$BASE/admin/pages/$PAGE_ID/blocks" \
  -H "$AUTH" -H 'Content-Type: application/json' \
  -d '{"blocks":[{"type":"hero","data":{"heading":"Smoke hero","align":"center"}},{"type":"cta","data":{"heading":"Go","buttonLabel":"OK","buttonHref":"/"}}]}' \
  >/dev/null
echo "    ok"

echo "==> Publish"
curl -sS -X POST "$BASE/admin/pages/$PAGE_ID/publish" -H "$AUTH" >/dev/null
echo "    ok"

echo "==> Public GET"
PUB=$(curl -sS "$BASE/pages/$SLUG")
printf '%s' "$PUB" | node -e "let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>{const j=JSON.parse(d); if(j.status!=='published'||!j.blocks?.length) process.exit(3); console.log('    title='+j.title+' blocks='+j.blocks.length)})"

echo "==> Sitemap / robots / redirect match"
curl -sS -o /dev/null -w "    robots=%{http_code}\n" "$BASE/seo/robots.txt"
curl -sS -o /dev/null -w "    sitemap=%{http_code}\n" "$BASE/seo/sitemap.xml"

echo "==> Form submit (creates contact form if missing)"
FORMS=$(curl -sS "$BASE/admin/forms" -H "$AUTH")
HAS=$(printf '%s' "$FORMS" | node -e "let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>{const j=JSON.parse(d); console.log(j.some(f=>f.slug==='contact')?'1':'0')})")
if [ "$HAS" = "0" ]; then
  FORM=$(curl -sS -X POST "$BASE/admin/forms" -H "$AUTH" -H 'Content-Type: application/json' -d '{"slug":"contact","name":"Contact"}')
  FID=$(printf '%s' "$FORM" | node -e "let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>console.log(JSON.parse(d).id))")
  curl -sS -X PUT "$BASE/admin/forms/$FID/fields" -H "$AUTH" -H 'Content-Type: application/json' \
    -d '{"fields":[{"key":"email","label":"Email","fieldType":"email","isRequired":true}]}' >/dev/null
fi
curl -sS -X POST "$BASE/forms/contact/submit" -H 'Content-Type: application/json' \
  -d '{"email":"smoke@example.com"}' | node -e "let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>{const j=JSON.parse(d); if(!j.ok) process.exit(4); console.log('    submission='+j.id)})"

echo "==> OpenAPI"
curl -sS -o /dev/null -w "    openapi=%{http_code}\n" "$BASE/openapi.json"

echo "SMOKE OK"
