# Fix Netlify "Site not found"

The site **exists** but had **no published files**. Run one of these on your PC:

## Option A — One command (recommended)

Open PowerShell in this folder:

```powershell
cd "c:\Users\DELL\Desktop\New folder"
$env:NETLIFY_AUTH_TOKEN = "YOUR_NETLIFY_TOKEN"
.\deploy-netlify.ps1
```

Correct URL after deploy: **https://leadly-app.netlify.app**

## Option B — Netlify Drop (no CLI)

1. Run `npm run build -w @leadly/web`
2. Open https://app.netlify.com/drop
3. Drag the folder `apps\web\dist` onto the page
4. In site settings, rename or link to site **leadly-app**

## Option C — Netlify CLI

```powershell
npm install
npm run build -w @leadly/web
$env:NETLIFY_AUTH_TOKEN = "YOUR_TOKEN"
npx netlify deploy --prod --dir=apps/web/dist --site=f796a809-8df3-47f1-bf0e-448150ce004e
```

## Auto-deploy from GitHub

1. Push the workflow (one-time):
   ```powershell
   gh auth refresh -h github.com -s workflow
   git push origin master
   ```
2. Secrets are already on GitHub: `NETLIFY_AUTH_TOKEN`, `NETLIFY_SITE_ID`
3. Or link repo in Netlify: https://app.netlify.com/projects/leadly-app/configuration/deploys

## Site details

| | |
|---|---|
| Site ID | `f796a809-8df3-47f1-bf0e-448150ce004e` |
| URL | https://leadly-app.netlify.app |
| Admin | https://app.netlify.com/projects/leadly-app |

**Rotate your Netlify token** if it was shared in chat.
