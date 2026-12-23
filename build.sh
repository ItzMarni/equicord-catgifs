#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
CLIENT_DIR="${CLIENT_DIR:-$SCRIPT_DIR/../Equicord}"

if [[ ! -d "$CLIENT_DIR/src" ]]; then
    echo "No Equicord or Vencord checkout at $CLIENT_DIR. Set CLIENT_DIR to its path." >&2
    exit 1
fi

PLUGIN_DIR="$CLIENT_DIR/src/userplugins/catgifs"
rm -rf "$PLUGIN_DIR"
mkdir -p "$PLUGIN_DIR"
cp "$SCRIPT_DIR"/src/* "$PLUGIN_DIR"

cd "$CLIENT_DIR"
corepack pnpm --config.verify-deps-before-run=false build
