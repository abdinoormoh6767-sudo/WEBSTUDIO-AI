#!/usr/bin/env bash
set -euo pipefail
BASE_URL="${BASE_URL:-http://localhost:4000}"
EMAIL="smoke-$(date +%s)@example.com"
PASSWORD="password123"

echo "== Health =="
curl -fsS "$BASE_URL/api/health" >/dev/null && echo "ok"

echo "== Register =="
REG=$(curl -fsS -X POST "$BASE_URL/api/auth/register" -H 'Content-Type: application/json' \
  -d "{\"name\":\"Smoke Test\",\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")
TOKEN=$(printf '%s' "$REG" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s).token))")
echo "ok"

echo "== Create project =="
PROJ=$(curl -fsS -X POST "$BASE_URL/api/projects" -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"Smoke Project","industry":"SaaS","style":"modern"}')
PID=$(printf '%s' "$PROJ" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s).project.id))")
echo "ok"

echo "== Generate =="
curl -fsS -X POST "$BASE_URL/api/ai/generate" -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" \
  -d "{\"projectId\":\"$PID\",\"prompt\":\"A clean landing page with a hero and contact form\"}" >/dev/null
echo "ok"

echo "All smoke tests passed."
