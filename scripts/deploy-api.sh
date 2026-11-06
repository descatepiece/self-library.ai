#!/usr/bin/env bash
# Build and start the API + worker containers (Mongo, MinIO, ClamAV included).
set -euo pipefail
cd "$(dirname "$0")/.."

docker compose build api worker
docker compose up -d mongo minio clamav api worker

echo "API:     http://localhost:3001/healthz"
echo "Worker:  ingest loop (ClamAV scan, OCR, embed, bulk insert)"
echo "MinIO:   http://localhost:9001"
echo "Web:     run scripts/deploy-web.sh after the API is healthy"
