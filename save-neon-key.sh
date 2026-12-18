#!/usr/bin/env bash
# Reads your Neon API key without showing it on screen and saves it
# to a gitignored file. Run: bash save-neon-key.sh
set -euo pipefail
DIR="/data/data/com.termux/files/home/webstudio-ai"
mkdir -p "$DIR/.secrets"
chmod 700 "$DIR/.secrets"
echo "Paste your Neon API key and press Enter (it will not be displayed):"
stty -echo 2>/dev/null || true
read -r KEY
stty echo 2>/dev/null || true
echo
if [ -z "$KEY" ]; then
  echo "No key entered. Nothing saved."
  exit 1
fi
printf '%s' "$KEY" > "$DIR/.secrets/neon-key"
chmod 600 "$DIR/.secrets/neon-key"
echo "Saved securely to .secrets/neon-key (gitignored)."
