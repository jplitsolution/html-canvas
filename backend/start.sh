#!/usr/bin/env bash
# Express JS backend — no Nest/tsc build step.
set -e
cd "$(dirname "$0")"
export TZ=UTC
echo "[templatecraft-api] Starting Express (src/server.js)..."
exec node src/server.js
