#!/usr/bin/env bash
# Build lalu commit hasil dist/ supaya aura-web-deploy di VPS bisa menariknya.
# Pemakaian: ./deploy/publish.sh "pesan commit"
set -euo pipefail

cd "$(dirname "$0")/.."
msg="${1:-build: perbarui dist}"

npm run build
git add -A
git add -f dist
if git diff --cached --quiet; then
    echo "tidak ada perubahan untuk di-commit"
    exit 0
fi
git commit -q -m "$msg"
git push origin HEAD
echo "terkirim: $(git rev-parse --short HEAD) — VPS akan menyusul dalam ±2 menit"
