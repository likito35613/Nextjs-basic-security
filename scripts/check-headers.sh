#!/usr/bin/env bash
# scripts/check-headers.sh — ตรวจ security headers  [Lab 2]
#
# ใช้:      bash scripts/check-headers.sh [URL]     (default: http://localhost:3000/login)
# Windows: รันใน Git Bash · ถ้าใช้ PowerShell ต้องพิมพ์ curl.exe ไม่ใช่ curl
#
# เขียนให้รองรับ bash 3.2 (ตัวที่มากับ macOS) — ไม่ใช้ ${var,,} หรือ associative array
set -uo pipefail
URL="${1:-http://localhost:3000/login}"

GREEN=$'\033[32m'; RED=$'\033[31m'; YELLOW=$'\033[33m'; RESET=$'\033[0m'
pass=0; fail=0

echo ""
echo "  ตรวจ security headers ของ $URL"
echo "  ────────────────────────────────────────────────────────────────"

HEADERS=$(curl -sS -D - -o /dev/null "$URL" 2>&1)
if [ $? -ne 0 ]; then
  echo "  เชื่อมต่อไม่ได้ — เปิด npm run dev (หรือ npm start) ค้างไว้หรือยัง?"
  exit 1
fi

lower() { printf '%s' "$1" | tr '[:upper:]' '[:lower:]'; }

want() {
  name="$1"; expect="${2:-}"
  line=$(printf '%s' "$HEADERS" | grep -i "^$name:" | head -1 | tr -d '\r')
  value="${line#*: }"
  if [ -z "$line" ]; then
    printf '  %s✘%s %-30s ไม่พบ header นี้\n' "$RED" "$RESET" "$name"
    fail=$((fail+1)); return
  fi
  if [ -n "$expect" ] && [ "${value#*$expect}" = "$value" ]; then
    printf '  %s▲%s %-30s %s\n' "$YELLOW" "$RESET" "$name" "$value"
    printf '     ↑ คาดว่าจะมีคำว่า "%s"\n' "$expect"
    fail=$((fail+1)); return
  fi
  printf '  %s✔%s %-30s %s\n' "$GREEN" "$RESET" "$name" "$value"
  pass=$((pass+1))
}

# 6 ตัวที่โปรเจคนี้กำหนดให้ต้องมีครบ
want "X-Frame-Options"          "DENY"
want "X-Content-Type-Options"   "nosniff"
want "Referrer-Policy"          "strict-origin"
want "Permissions-Policy"       "camera=()"
want "Content-Security-Policy"  "default-src 'self'"
if printf '%s' "$HEADERS" | grep -qi "^strict-transport-security:"; then
  want "Strict-Transport-Security" "max-age="
else
  printf '  %s▲%s %-30s ไม่มี (ถูกต้องถ้าเป็นโหมด dev — HSTS ใส่เฉพาะ production)\n' "$YELLOW" "$RESET" "Strict-Transport-Security"
fi

echo "  ────────────────────────────────────────────────────────────────"

# header ที่ "ต้องไม่มี"
if printf '%s' "$HEADERS" | grep -qi "^x-powered-by:"; then
  printf '  %s✘%s %-30s ยังโผล่อยู่ — ตั้ง poweredByHeader:false ใน next.config.ts\n' "$RED" "$RESET" "X-Powered-By"
  fail=$((fail+1))
else
  printf '  %s✔%s %-30s ไม่ถูกส่งออกมา (ถูกต้อง)\n' "$GREEN" "$RESET" "X-Powered-By"
  pass=$((pass+1))
fi

# script-src ต้องไม่มี unsafe-* บน production
CSP=$(printf '%s' "$HEADERS" | grep -i "^content-security-policy:" | tr -d '\r')
SCRIPT_SRC=$(printf '%s' "$CSP" | grep -o "script-src[^;]*")
case "$SCRIPT_SRC" in
  *unsafe-inline*|*unsafe-eval*)
    printf '  %s▲%s %-30s %s\n' "$YELLOW" "$RESET" "script-src" "$SCRIPT_SRC"
    echo "     ↑ ถูกต้องถ้าเป็นโหมด dev (Turbopack ต้องใช้ eval)"
    echo "       แต่ถ้านี่คือ production build = ยังไม่ผ่าน ต้องเหลือแค่ nonce + strict-dynamic"
    ;;
  *)
    printf '  %s✔%s %-30s %s\n' "$GREEN" "$RESET" "script-src" "$SCRIPT_SRC"
    pass=$((pass+1))
    ;;
esac

echo "  ────────────────────────────────────────────────────────────────"
printf '  ผ่าน %d ข้อ · ต้องแก้ %d ข้อ\n\n' "$pass" "$fail"
[ "$fail" -eq 0 ]
