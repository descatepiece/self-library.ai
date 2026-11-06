# Build and start the web container (API must already be reachable at VITE_API_BASE_URL).
# Usage: powershell -File scripts/deploy-web.ps1

$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)

docker compose build web
if ($LASTEXITCODE -ne 0) { throw "docker compose build web failed" }

docker compose up -d web
if ($LASTEXITCODE -ne 0) { throw "docker compose up web failed" }

Write-Host "Web:     http://localhost:3000"
Write-Host "API:     http://localhost:3001/healthz"
