# OG FITNESS LAB — Complete Gym Management PWA (v1.1)

## 1. Push Updated Apps Script Backend via `clasp`

```powershell
cd D:\DATAFORGEAI\og-fitness-lab-complete\apps-script
[System.IO.File]::WriteAllText("$PWD\.clasp.json", '{"scriptId":"1fxWB5rFun3f5P6_9cWFGs_LIRu1lmk0oOoYeDft2E9Xf8oQn-_5pSWRb","rootDir":"."}')
clasp push --force
```

1. Open Apps Script (`clasp open`), select **`reseedFullWorkoutLibrary`** in `Code.gs`, and click **Run** once to populate all **78 exercises** across all **8 muscle groups** in < 1 second.
2. Click **Deploy → Manage deployments → Edit (pencil icon) → Version: New version → Deploy** so your existing `/exec` URL immediately serves the updated backend (static wall QR, payment edit/delete, and duplicate-approval guard).

## 2. Run Locally

```powershell
cd D:\DATAFORGEAI\og-fitness-lab-complete
[System.IO.File]::WriteAllText("$PWD\.env", "VITE_APPS_SCRIPT_URL=https://script.google.com/macros/s/AKfycbzXvLVQGa-lz_ZaYTMgSWEQBnYT5ResSDAVoUyFlLtiX5o1ZTju9oi_Y6wHPep78L8B/exec`r`n")
npm install
npm run dev
```

## 3. Host on Cloudflare Pages (Free) via GitHub

1. Push to GitHub:
   ```powershell
   git init
   git add .
   git commit -m "OG Fitness Lab v1.1"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/og-fitness-lab.git
   git push -u origin main
   ```
2. In **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**, pick your repo, set Build Command `npm run build`, Output Directory `dist`, add Environment Variable `VITE_APPS_SCRIPT_URL`, and deploy.
