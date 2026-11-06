# Build and start the API + worker containers (Mongo, MinIO, ClamAV included).
# Usage: powershell -File scripts/deploy-api.ps1

$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)

docker compose build api worker
if ($LASTEXITCODE -ne 0) { throw "docker compose build failed" }

docker compose up -d mongo minio clamav api worker
if ($LASTEXITCODE -ne 0) { throw "docker compose up failed" }

Write-Host "API:     http://localhost:3001/healthz"
Write-Host "Worker:  ingest loop (ClamAV scan, OCR, embed, bulk insert)"
Write-Host "MinIO:   http://localhost:9001"
Write-Host "Web:     run scripts/deploy-web.ps1 after the API is healthy"
