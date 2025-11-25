## Overview
- Deploy the React + Vite frontend and Express-based API (serverless) to Vercel.
- Use existing `vercel.json` rewrites and `api/index.ts` serverless handler.

## Prerequisites
- Vercel account with access to a team/project.
- Node 20 runtime (Supabase warns below 20). Set one of:
  - `package.json` → `"engines": { "node": ">=20" }`
  - or `vercel.json` → `"functions": { "api/**": { "runtime": "nodejs20.x" } }`
- Environment variables moved from `api/.env` into Vercel Project Settings → Environment Variables (Production & Preview). Typical keys:
  - `SUPABASE_URL`, `SUPABASE_ANON_KEY`
  - Any other keys used by `api/app.ts` and services.

## Build Outputs
- Frontend build command: `npm run build` (produces `dist/`).
- Vercel output directory: `dist`.
- API functions live under `api/` (e.g., `api/index.ts`).

## Vercel Configuration
- Existing `vercel.json`:
  - Rewrites `/api/(.*)` → `/api/index`
  - SPA fallback `/(.*)` → `/index.html`
- Confirm project settings:
  - Framework: Other (Vite)
  - Build Command: `npm run build`
  - Output Directory: `dist`
  - Install Command: `npm install`

## Deployment (CLI)
1. Install CLI: `npm i -g vercel`
2. From project root:
   - Link: `vercel link` (choose or create project)
   - First deploy (preview): `vercel`
   - Production deploy: `vercel --prod`

## Deployment (Dashboard)
- Import Git repo in Vercel, set Build Command `npm run build`, Output `dist`, Env vars, and deploy.

## Verification
- Frontend: open the Preview/Prod URL → confirm app loads with no badge overlay.
- API: test endpoints:
  - `POST /api/analysis/create` with sample body
  - `GET /api/analysis/:id/status`
  - `GET /api/analysis/:id/results`
- Health check: ensure 200 responses and CORS headers as expected.

## Optional Hardening
- Add `"functions": { "api/**": { "memory": 1024, "maxDuration": 30 } }` in `vercel.json` if needed.
- Set custom domain and redirect HTTP→HTTPS.
- Enable logs/analytics and error monitoring.

If you confirm, I’ll apply the Node 20 runtime setting (if missing), add any required env vars to Vercel, run the build, and push a production deploy, then verify the endpoints and share the live URL.