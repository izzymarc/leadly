# Run once after setting NETLIFY_AUTH_TOKEN (do not commit the token)
param(
  [Parameter(Mandatory = $true)]
  [string]$Token,
  [string]$RepoOwner = "izzymarc",
  [string]$RepoName = "leadly",
  [string]$Branch = "master",
  [string]$SiteName = "leadly-app"
)

$headers = @{
  Authorization = "Bearer $Token"
  "Content-Type" = "application/json"
}

$body = @{
  name = $SiteName
  build_settings = @{
    provider    = "github"
    repo_url    = "https://github.com/$RepoOwner/$RepoName"
    repo_branch = $Branch
    cmd         = "npm ci && npm run build -w @leadly/web"
    dir         = "apps/web/dist"
  }
} | ConvertTo-Json -Depth 5

Write-Host "Creating Netlify site linked to GitHub..."
$site = Invoke-RestMethod -Uri "https://api.netlify.com/api/v1/sites" -Method Post -Headers $headers -Body $body

Write-Host "Site URL: $($site.ssl_url)"
Write-Host "Admin:    $($site.admin_url)"
Write-Host "Site ID:  $($site.id)"

# Enable continuous deployment from GitHub (repo link)
$repoBody = @{
  provider = "github"
  repo     = $RepoName
  owner    = $RepoOwner
  branch   = $Branch
  cmd      = "npm ci && npm run build -w @leadly/web"
  dir      = "apps/web/dist"
} | ConvertTo-Json

try {
  Invoke-RestMethod -Uri "https://api.netlify.com/api/v1/sites/$($site.id)/build_settings" -Method Put -Headers $headers -Body $repoBody
  Write-Host "Build settings updated for GitHub deploys."
} catch {
  Write-Host "Note: Connect GitHub in Netlify UI if auto-deploy does not start: $($_.Exception.Message)"
}

Write-Host "Triggering initial deploy..."
Invoke-RestMethod -Uri "https://api.netlify.com/api/v1/sites/$($site.id)/builds" -Method Post -Headers $headers -Body "{}" -ContentType "application/json"

Write-Host "Done. Set VITE_API_URL in Site settings > Environment variables when your API is hosted."
