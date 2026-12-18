#!/usr/bin/env bash
# Reads your Vercel access token without displaying it and saves it
# to a gitignored file. Run: bash save-vercel-token.sh
set -euo pipefail
DIR="/data/data/com.termux/files/home/webstudio-ai"
mkdir -p "$DIR/.secrets"
chmod 700 "$DIR/.secrets"
echo "Paste your Vercel token and press Enter (it will not be displayed):"
stty -echo 2>/dev/null || true
read -r TOKEN
stty echo 2>/dev/null || true
echo
if [ -z "$TOKEN" ]; then
  echo "No token entered. Nothing saved."
  exit 1
fi
printf '%s' "$TOKEN" > "$DIR/.secrets/vercel-token"
chmod 600 "$DIR/.secrets/vercel-token"
echo "Saved securely to .secrets/vercel-token (gitignored)."
