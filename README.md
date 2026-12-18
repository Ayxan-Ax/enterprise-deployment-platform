# Enterprise Deployment Platform
 
Production deployment of an **E-commerce platform** (Next.js + Prisma) with a CI/CD pipeline, a serverless SQLite database (Turso), security headers, and monitoring.
 
- **Live app:** `https://enterprise-deployment-platform-beige.vercel.app/`
- **Repository:** https://github.com/Ayxan-Ax/enterprise-deployment-platform
 
## Why E-commerce
 
The platform already existed from the previous project (05 Backend Integration): authentication, role-based access, products, orders with stock control, an audit log, and a payment webhook. It maps directly to the E-commerce requirements of this task: customer data protection, secure order processing, and inventory consistency.
 
## Architecture
 
```
Browser ──► Vercel (Next.js 16, Edge/Node runtime)
                │
                ├─ proxy.ts           route protection
                ├─ app/api/*          REST API (auth, products, reports, webhook)
                ├─ app/actions        server actions (orders, transaction)
                └─ lib/prisma.ts ──► Prisma 7 + libSQL adapter ──► Turso (SQLite)
 
GitHub ──► GitHub Actions (lint + build)
GitHub ──► Vercel (automatic production + preview deployments)
```
 
| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack) |
| Database | Turso (hosted libSQL / SQLite) |
| ORM | Prisma 7 with `@prisma/adapter-libsql` |
| Hosting | Vercel |
| CI | GitHub Actions |
| Monitoring | Vercel Analytics, Speed Insights, Vercel Logs |
 
## Deployment decision: Vercel + Turso
 
The original app stored data in a local `dev.db` SQLite file. Serverless platforms do not keep files between requests, so that file would not survive on Vercel.
 
Two options were compared:
 
1. **Vercel + Turso** (chosen). The SQLite schema and all queries stay the same; only the Prisma adapter changes. Vercel gives preview deployments, environment variables per environment, and one-click rollback.
2. **Docker + Railway/Render.** Keeps `better-sqlite3`, but needs a Dockerfile and a persistent volume, and has fewer built-in review and rollback features.
 
`lib/prisma.ts` uses the libSQL adapter. If `TURSO_DATABASE_URL` is set it connects to Turso; otherwise it falls back to a local `dev.db` file, so local development still works offline.
 
## Environment variables
 
Secrets are never committed (`.env` is in `.gitignore`). They are configured in Vercel under Settings → Environment Variables.
 
| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Local SQLite path (`file:./dev.db`), used by the Prisma CLI |
| `TURSO_DATABASE_URL` | Turso database URL |
| `TURSO_AUTH_TOKEN` | Turso access token |
| `JWT_SECRET` | Signs session tokens (use a long random value in production) |
| `WEBHOOK_SECRET` | Verifies the payment webhook (random value in production) |
| `ALLOWED_ORIGIN` | Origin allowed by the API's CORS headers (the production URL) |
 
Random secrets can be generated with:
 
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
 
## Local setup
 
```bash
npm install
cp .env.example .env      # fill in the values
npx prisma migrate deploy
npx prisma db seed
npm run dev
```
 
Open http://localhost:3000.
 
## Database setup on Turso
 
```bash
# 1. export the schema as SQL
npx prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script > init.sql
# 2. create tables in Turso
node scripts/push-schema.mjs
# 3. copy the seed data from the local database
node scripts/copy-data.mjs
```
 
## CI/CD pipeline
 
`.github/workflows/ci.yml` runs on every push and pull request to `main`:
 
1. `npm ci`
2. `npx prisma generate`
3. `npm run lint`
4. `npm run build` (with placeholder environment values, never real secrets)
 
If any step fails, the check turns red on the commit or pull request.
 
Deployment is handled by Vercel's GitHub integration:
 
- push to `main` → production deployment
- push to any other branch / pull request → preview deployment with its own URL
 
## Environments
 
| Environment | Trigger | Database |
|---|---|---|
| Development | `npm run dev` | local `dev.db` |
| Preview | any non-`main` branch or PR | Turso (shared with production) |
| Production | merge to `main` | Turso |
 
Note: preview and production currently share one Turso database. A separate database for preview would be the safer next step.
 
## Rollback
 
In Vercel → Deployments, the previous healthy deployment can be restored with **Instant Rollback**. No rebuild is needed, so recovery takes seconds. Database schema changes are additive in this project, so code rollbacks do not require a data rollback.
 
## Security
 
- **Authentication and roles:** session-based login with `admin` and `customer` roles. Product creation and reports are admin-only; the server returns `403` for customers, and admin-only UI is hidden with the `AdminOnly` component.
- **Security headers** (`next.config.ts`): `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`.
- **CORS:** the API only allows the origin set in `ALLOWED_ORIGIN`.
- **Rate limiting** on login and registration.
- **Input validation** with Zod on API routes and server actions.
- **Webhook verification** with `WEBHOOK_SECRET`.
- **Audit log:** important actions (such as order creation) are recorded.
- **Stock consistency:** orders run in a database transaction, so stock cannot go negative.
- **Secrets:** stored only in Vercel and local `.env`, never in the repository.
 
## Monitoring
 
- **Vercel Analytics:** page views and visitors.
- **Speed Insights:** Core Web Vitals from real users.
- **Vercel Logs:** server and API errors (the API logs `[API ERROR]` entries).
- **Error boundary:** `app/error.tsx` shows a friendly page instead of a crash.
 
## Known limitations and next steps
 
- No Content-Security-Policy yet. Next.js needs nonces for inline scripts, so it should first be tried in `Content-Security-Policy-Report-Only` mode.
- CI runs lint and build only; there are no automated tests yet.
- No automated dependency vulnerability scanning (Dependabot or `npm audit` in CI would be the next step).
- No separate staging database.
- The payment flow is simulated through a webhook endpoint; no real payment provider is connected.
 