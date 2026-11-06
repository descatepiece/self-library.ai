#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

docker compose build web
docker compose up -d web

echo "Web:     http://localhost:3000"
echo "API:     http://localhost:3001/healthz"
