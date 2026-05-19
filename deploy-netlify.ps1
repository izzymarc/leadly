# Deploy Leadly frontend to Netlify (fixes "Site not found" 404)
# Usage: .\deploy-netlify.ps1
# Or:    $env:NETLIFY_AUTH_TOKEN = "your-token"; .\deploy-netlify.ps1

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

if (-not $env:NETLIFY_AUTH_TOKEN) {
  Write-Host "Set your token first:" -ForegroundColor Yellow
  Write-Host '  $env:NETLIFY_AUTH_TOKEN = "nfp_..."' -ForegroundColor Cyan
  exit 1
}

if (-not $env:LEADLY_API_URL -and -not $env:VITE_API_URL) {
  Write-Host "Tip: Set LEADLY_API_URL to your hosted API (e.g. Render) so login works on Netlify." -ForegroundColor Yellow
}

Write-Host "Preparing Netlify redirects..." -ForegroundColor Green
node scripts/prepare-netlify.mjs

Write-Host "Building web app..." -ForegroundColor Green
npm run build -w @leadly/web

Write-Host "Uploading to Netlify..." -ForegroundColor Green
node scripts/deploy-netlify.mjs

Write-Host ""
Write-Host "Done! Open: https://leadly-app.netlify.app" -ForegroundColor Green
