# Platform Insights — Enterprise Backend Integration

This document captures the architectural decisions, engineering challenges, security trade-offs, domain-specific insights, and lessons learned while building the **Enterprise E-Commerce Platform** (`enterprise-platform`) with **Next.js 16 (App Router, Turbopack)**, **TypeScript**, **Prisma 7 (SQLite)**, **SWR**, **Zod**, and custom **JWT (`jose`)** authentication.

Developed for the **Qwasar Silicon Valley / Peerstack Academy — `05 Backend Integration`** project.

---

## Table of Contents

- [1. Domain Choice Rationale](#1-domain-choice-rationale)
- [2. Key Architectural Decisions](#2-key-architectural-decisions)
- [3. Data Fetching & UX Insights](#3-data-fetching--ux-insights)
- [4. Security & Compliance Lessons](#4-security--compliance-lessons)
- [5. Technical Challenges & Solutions](#5-technical-challenges--solutions)
- [6. What Was Simplified vs. Production Reality](#6-what-was-simplified-vs-production-reality)
- [7. Key Takeaways & Engineering Mindset](#7-key-takeaways--engineering-mindset)

---

## 1. Domain Choice Rationale

Among the six domain options (Financial, Healthcare, E-commerce, Social, Gaming, Enterprise SaaS), **E-commerce (Shopify-style)** was chosen because:

- **Clear Relational Data Model:** Core entities (`User`, `Product`, `Order`, `OrderItem`, and `AuditLog`) map directly to real-world relational database schemas. Using a separate `OrderItem` table with `unitPrice` guarantees that historical order totals remain accurate even if a product's catalog price changes later.
- **Natural Role-Based Access Control (RBAC):** The boundary between `customer` (browsing products, placing orders) and `admin` (inventory CRUD, sales analytics, audit trail inspection) is immediately intuitive and easy to test.
- **Rich Enterprise Backend Patterns:** An e-commerce platform naturally exercises:
  - RESTful CRUD APIs with pagination and search filtering;
  - Atomic database transactions (stock verification + decrement during checkout);
  - External webhook verification (payment status updates via HMAC);
  - Optimistic UI updates with rollback (adding products);
  - Progressive enhancement (server-driven order forms).

By contrast, Financial (PCI DSS) and Healthcare (HIPAA) domains introduce heavy regulatory compliance overhead that would distract from mastering the core Next.js backend integration architecture.

---

## 2. Key Architectural Decisions

### A. `httpOnly` Cookies vs. `localStorage` for JWT
Storing JWTs in `localStorage` exposes them to any client-side JavaScript running on the page, creating a serious XSS exfiltration risk. By storing the signed JWT inside an **`httpOnly`, `sameSite: "lax"`** cookie:
- Client-side JavaScript cannot read or steal the token.
- The browser attaches the cookie automatically to API route calls, Server Actions, and `proxy.ts`.
- `secure: true` is enabled automatically in production (`NODE_ENV === "production"`), while keeping local HTTP development frictionless.

### B. `jose` Over `jsonwebtoken`
Next.js edge/proxy runtimes do not support all Node.js `crypto` APIs required by `jsonwebtoken`. Choosing **`jose`** allowed the exact same `verifyToken()` helper in `lib/auth.ts` to run reliably in both **`proxy.ts`** (route protection) and Node.js API routes.

### C. Next.js 16 `proxy.ts` for Route Protection
In Next.js 16, route interception transitioned from `middleware.ts` to **`proxy.ts`** exporting `proxy(req: NextRequest)`. Protecting `/dashboard/:path*` at this layer ensures unauthenticated visitors are redirected to `/login` before the dashboard renders.

### D. Server Actions + Atomic Transactions for Checkout
Order processing is a business-critical workflow where client payloads cannot be trusted. In `app/actions/orders.ts`:
- **Authoritative Server Pricing:** Only `productId` and `quantity` are accepted from the form; `Product.price` is fetched directly from SQLite.
- **`prisma.$transaction`:** Stock check, stock decrement, and `Order` + `OrderItem` creation execute atomically, preventing race conditions and negative inventory.
- **Progressive Enhancement:** Using React's `useActionState` with `<form action={formAction}>` ensures checkout forms remain functional even when JavaScript is disabled in the browser.

### E. Centralized Error Handling Wrapper
Instead of repeating `try/catch` blocks across every route handler, `withErrorHandling` (`lib/api.ts`) centralizes error mapping:
- `AuthError` -> `401 Unauthorized` / `403 Forbidden`
- `ZodError` / `SyntaxError` -> `400 Bad Request` (with structured validation issues)
- Unexpected errors -> `500 Internal Server Error` (generic message to the client, full details logged only on the server console).

### F. Cursor-Based Pagination for Audit Logs
Instead of offset pagination (`skip`/`take`), `/api/activity` uses **cursor-based pagination** (`cursor: { id }`, fetching `limit + 1` rows). This guarantees consistent scrolling with zero duplicate or skipped audit records when new events are inserted concurrently.

---

## 3. Data Fetching & UX Insights

- **Why SWR Beats `useEffect` Fetching:** With SWR, caching, deduplication, window-focus revalidation, loading/error states, and race-condition protection come out of the box.
- **Optimistic UI & Rollback:** When an admin adds a product in `ProductList.tsx`, the item appears instantly with a temporary `id: -1`. If the request fails validation (`400`) or authorization (`403`), SWR automatically rolls back (`rollbackOnError: true`) to the previous state and shows an error message.
- **Cross-Component Cache Invalidation:** Calling global `mutate("/api/reports")` from `useSWRConfig()` after product creation or order placement updates the KPI cards immediately instead of waiting for the 10-second polling interval.
- **Smart Grouping & Out-of-Stock UX:** Rather than displaying repeated cards for identical product names, `ProductList.tsx` aggregates them into a single card with a layered green opacity-fade typographic header, `totalStock`, and an `xN` badge. When stock hits `0`, the card stays visible in a muted grayscale state with a **`Stokda yoxdur`** badge—preventing confusion for customers and reminding admins to restock.
- **Layered Role-Based UI (`AdminOnly`):** Wrapping `StatsCards` and `ActivityFeed` in `components/AdminOnly.tsx` keeps the customer interface clean while backend routes enforce actual security.

---

## 4. Security & Compliance Lessons

1. **UI Hiding Is Not Security:** Hiding admin forms or stats cards in React is purely a UX improvement. True security lives in `requireAuth()` and `requireAdmin()` inside API routes and Server Actions.
2. **Preventing Privilege Escalation:** `/api/auth/register` strictly ignores any `role` field sent in the request body and defaults every new account to `"customer"`. Admins can only be provisioned server-side (via `prisma/seed.ts` or a one-off script).
3. **Preventing User Enumeration:** `/api/auth/login` returns the exact same `401` error message (`Email və ya parol yanlışdır`) whether the email does not exist or the password is wrong.
4. **Webhook Integrity & Timing Attacks:** Reading the webhook body with `req.text()` (before `JSON.parse`) preserves exact formatting for HMAC-SHA256 verification. Comparing signatures with `crypto.timingSafeEqual` mitigates timing-analysis attacks.
5. **Explicit CORS Policy:** Configuring `Access-Control-Allow-Origin` from `ALLOWED_ORIGIN` instead of `"*"` protects authenticated cookie-based requests from unauthorized origins.
6. **Observability Through Audit Logs:** Logging `CREATE`, `UPDATE`, `DELETE`, `CREATE_ORDER`, `REGISTER`, `LOGIN`, `LOGIN_FAILED`, `LOGOUT`, and `WEBHOOK_PAYMENT` into `AuditLog` gives full traceability for debugging and compliance.

---

## 5. Technical Challenges & Solutions

| Challenge | Root Cause | Solution |
|---|---|---|
| **Prisma 8 RC vs. Prisma 7** | `npm i -D prisma` installed Prisma 8 RC, where `init --datasource-provider sqlite` was deprecated. | Pinned `prisma@7` and `@prisma/client@7` with `@prisma/adapter-better-sqlite3` and `prisma7.config.ts`. |
| **Missing `datasource` Block** | Pasting models into `schema.prisma` accidentally removed the `generator` and `datasource` blocks. | Restored both blocks without `url` (Prisma 7 reads `DATABASE_URL` from `prisma7.config.ts`). |
| **`better-sqlite3` Native Bindings Error** | npm blocked postinstall scripts, and Node v24 lacked Visual Studio Build Tools for compiling root v13. | Ran `npm install-scripts approve better-sqlite3`, enabling the prebuilt binary inside Prisma's nested adapter (`better-sqlite3@12.11.1`). |
| **Next.js 16 `middleware.ts` Export Error** | File was named `middleware.ts` while exporting `proxy(req: NextRequest)`. | Aligned naming to `proxy.ts` with `export async function proxy(...)` per Next.js 16 conventions. |
| **`GET /api/auth/me` Returning 404** | Missing/unmatched `app/api/auth/me/route.ts` caused `AuthContext` and `UserBar` to treat users as logged out. | Verified route placement and added a safe fallback (`Daxil ol` link / loading indicator) in `UserBar.tsx`. |
| **`CORS` Config Syntax in `next.config.ts`** | `headers()` was accidentally placed outside the closing brace of `nextConfig`. | Moved `headers()` inside `nextConfig` with explicit `export default nextConfig;` and `ALLOWED_ORIGIN`. |
| **Webhook Signature Verification Mismatch** | `req.json()` alters whitespace before HMAC verification. | Read the raw payload with `req.text()`, verify SHA-256 HMAC with `crypto.timingSafeEqual`, then parse JSON and validate with Zod. |
| **Postman Empty Body (`received null`)** | Requests were sent without selecting `raw` -> `JSON` in the Body tab. | Standardized testing instructions and centralized `SyntaxError` handling in `lib/api.ts`. |
| **Sidebar Form Overflow** | `OrderForm` used `sm:flex-row` inside a narrow `lg:col-span-1` aside column. | Refactored layout to `flex-col` with a full-width `<select>` and a bottom row for quantity + submit button. |
| **Tailwind Hydration Warning** | Browser extensions injected `cz-shortcut-listen="true"` into `<body>`. | Identified as a harmless extension-driven mismatch unrelated to application code. |

---

## 6. What Was Simplified vs. Production Reality

Documenting intentional trade-offs is an important part of enterprise engineering:

1. **Real-Time Updates:** Used SWR polling (`refreshInterval: 10000`) instead of persistent WebSockets or Server-Sent Events (SSE). At large scale, SSE/WebSockets reduce unnecessary polling traffic.
2. **Rate Limiter Storage:** Used an in-memory `Map` keyed by `pathname:ip`. Because memory resets on restarts and is not shared across instances, production systems require **Redis** (e.g., Upstash / ioredis).
3. **Database Engine:** Used SQLite for fast, zero-dependency local setup. Production workloads with high concurrent writes should migrate to **PostgreSQL**.
4. **Session / Token Revocation:** `getCurrentUser()` re-fetches the user from the DB on every request, mitigating deleted accounts or role changes. Instant token revocation before expiry would require a token denylist or rotating refresh-token table.
5. **Payment Gateway:** Checkout and payment confirmations are simulated locally via the HMAC-signed webhook endpoint rather than a live Stripe account.
6. **File Storage:** Product cards use layered typographic opacity designs instead of external object storage (S3/Cloudinary).

---

## 7. Key Takeaways & Engineering Mindset

- **Think Backend-First:** Validating schemas, enforcing role permissions, wrapping operations in transactions, and handling errors consistently are what turn a prototype into an enterprise-grade system.
- **Keep Secrets & Local Artifacts Out of Git:** `.env`, `dev.db`, and `generated/` belong strictly in `.gitignore`.
- **Progressive Enhancement Matters:** Next.js Server Actions let forms remain functional and accessible before client JavaScript hydrates.
- **Observability Pays Off Early:** Having an `AuditLog` table connected to auth, CRUD, orders, and webhooks makes debugging and security auditing straightforward from day one.