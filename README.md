# Enterprise E-Commerce Platform (`enterprise-platform`)

A full-stack **Enterprise E-Commerce Backend Integration Platform** (Shopify-style) built with **Next.js 16 (App Router, Turbopack)**, **TypeScript**, **Prisma 7 (SQLite)**, **SWR**, **Zod**, and custom **JWT (`jose`)** authentication.

This project was developed for the **Qwasar Silicon Valley / Peerstack Academy — `05 Backend Integration`** assignment. It demonstrates enterprise-grade backend integration patterns: modern caching and optimistic UI updates, secure REST API architecture, transactional Server Actions with progressive enhancement, HMAC-verified webhooks, and role-based authentication.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Features Implemented](#features-implemented)
- [Tech Stack](#tech-stack)
- [Architecture & Folder Structure](#architecture--folder-structure)
- [Database Schema](#database-schema)
- [API Endpoints](#api-endpoints)
- [Security Architecture](#security-architecture)
- [Admin Account Management](#admin-account-management)
- [Getting Started](#getting-started)
- [Testing Guide](#testing-guide)
- [Limitations & What Was Not Implemented](#limitations--what-was-not-implemented)
- [Future Improvements](#future-improvements)

---

## Project Overview

The goal of this project is to move beyond static UI development and architect a reliable, secure, full-stack backend integration layer inside a Next.js App Router application.

**Why E-Commerce (Shopify-style)?**
- **Clear relational domain:** `User`, `Product`, `Order`, `OrderItem`, and `AuditLog` map naturally to real-world relational databases.
- **Intuitive RBAC:** Clear separation between `customer` (catalog browsing, placing orders) and `admin` (inventory management, sales analytics, audit trail inspection).
- **Rich backend patterns:** Naturally exercises RESTful CRUD, atomic transactions (stock decrement), webhooks (payment status updates), optimistic UI updates, and progressive enhancement.

---

## Features Implemented

### Step 1: Enterprise Data Fetching & Dashboard
- **Product Catalog (`components/ProductList.tsx`):**
  - Searchable catalog powered by **SWR** (`/api/products?q=...&limit=50`) with automatic caching and revalidation on window focus.
  - **Smart Card Grouping:** Products with the same name (case-insensitive) are grouped into a single visual card featuring a layered green opacity-fade typographic header, aggregated `totalStock`, and an `xN` count badge.
  - **Out-of-Stock UX:** When a product's total stock reaches `0`, the card remains visible in a muted grayscale state with a **`Stokda yoxdur`** badge rather than abruptly disappearing.
  - **Optimistic UI Updates:** Adding a product updates the UI immediately using `useSWR`'s `mutate` with `optimisticData` and automatic `rollbackOnError` if server validation or authorization fails.
- **Analytics KPI Cards (`components/StatsCards.tsx`):**
  - Displays live aggregated metrics (`products`, `orders`, `revenue`, `lowStock`) from `/api/reports` with 10-second polling (`refreshInterval: 10000`).
  - Instantly invalidated via global `mutate("/api/reports")` after product creation or order placement.
- **Infinite Scroll Activity Feed (`components/ActivityFeed.tsx`):**
  - Cursor-based infinite scrolling built with `useSWRInfinite` and `IntersectionObserver` consuming `/api/activity`.

### Step 2: Secure API Infrastructure
- **RESTful CRUD Operations:** Complete `GET`, `POST`, `PUT`, `DELETE` endpoints for products with pagination, search filtering, and proper HTTP status codes (`200`, `201`, `204`, `400`, `401`, `403`, `404`, `409`, `429`, `500`).
- **Centralized Error Handling (`lib/api.ts`):** `withErrorHandling` wrapper catches `ZodError` / `SyntaxError` (`400`), `AuthError` (`401`/`403`), and unexpected errors (`500`, logging full stack traces strictly server-side).
- **Input Validation (`lib/validations.ts`):** Strict **Zod** schema validation across all API routes, auth endpoints, webhooks, and Server Actions.
- **Rate Limiting (`lib/rate-limit.ts`):** Custom IP + pathname-scoped rate limiter returning `429 Too Many Requests` with `Retry-After` headers.
- **CORS Configuration (`next.config.ts`):** Explicit `Access-Control-Allow-Origin` bound to `ALLOWED_ORIGIN` (no wildcard `*`), explicit methods/headers, and `Access-Control-Allow-Credentials: true`.
- **Audit Logging (`lib/audit.ts`):** Persists critical platform events (`CREATE`, `UPDATE`, `DELETE`, `CREATE_ORDER`, `REGISTER`, `LOGIN`, `LOGIN_FAILED`, `LOGOUT`, `WEBHOOK_PAYMENT`) into the `AuditLog` table.
- **HMAC-Verified Payment Webhook (`POST /api/webhooks/payment`):** Reads the raw payload (`req.text()`), computes an SHA-256 HMAC using `WEBHOOK_SECRET`, and compares signatures via `crypto.timingSafeEqual` before updating order status (`paid` / `failed`).

### Step 3: Secure Server Actions & Progressive Enhancement
- **Transactional Checkout (`app/actions/orders.ts`):**
  - `"use server"` action (`createOrderAction`) protected by `requireAuth()`.
  - Uses `prisma.$transaction` to verify stock, read authoritative prices strictly from the database (never trusting client payloads), decrement inventory, and create `Order` + `OrderItem` records atomically.
  - Calls `revalidatePath("/dashboard")` after commit.
- **Progressive Enhancement Form (`components/OrderForm.tsx`):**
  - Built with React's `useActionState` hook and `<form action={formAction}>`, supporting pending/error states and functioning even when browser JavaScript is disabled.
  - Disables out-of-stock products in the `<select>` dropdown and triggers SWR cache refreshes for products, reports, and activity logs upon success.

### Step 4 & 5: Authentication, RBAC & Route Protection
- **Custom JWT Authentication (`lib/auth.ts`, `lib/session.ts`):**
  - Built from scratch using **`jose`** (`HS256`, 1-day expiration) so token verification works identically in both Edge/Proxy runtimes and Node.js API routes.
  - Passwords hashed with **`bcryptjs`** (salt rounds: `10`).
  - Tokens stored inside **`httpOnly`**, **`sameSite: "lax"`**, **`secure`** (in production) cookies rather than `localStorage`.
- **Authentication Endpoints:** `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`.
- **Auth Context & UI:** `lib/contexts/AuthContext.tsx`, `/login`, `/register`, and `components/UserBar.tsx` (displays active user name, role, and Logout button).
- **Edge Route Protection (`proxy.ts`):** Next.js 16 proxy protecting `/dashboard/:path*` and redirecting unauthenticated visitors to `/login`.
- **Role-Based Access Control (RBAC):**
  - Server-side `requireAuth()` and `requireAdmin()` helpers enforce `401 Unauthorized` and `403 Forbidden`.
  - Client-side `components/AdminOnly.tsx` wrapper hides admin-only sections (`StatsCards`, `ActivityFeed`) from `customer` accounts while server routes enforce actual security.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js 16 (App Router, Turbopack) |
| **Language** | TypeScript |
| **Styling** | Tailwind CSS |
| **Database & ORM** | SQLite + Prisma ORM v7 (`@prisma/adapter-better-sqlite3`) |
| **Data Fetching** | SWR (`useSWR`, `useSWRInfinite`, `useSWRConfig`) |
| **Validation** | Zod |
| **Authentication** | `jose` (JWT), `bcryptjs` (password hashing) |
| **Testing** | Postman & custom Node.js HMAC signing script (`scripts/sign.js`) |

---

## Architecture & Folder Structure

```text
enterprise-platform/
├── app/
│   ├── actions/
│   │   └── orders.ts               # Server Action for transactional checkout
│   ├── api/
│   │   ├── activity/route.ts       # Cursor-paginated audit logs (Admin)
│   │   ├── auth/
│   │   │   ├── login/route.ts      # POST login + set httpOnly JWT cookie
│   │   │   ├── logout/route.ts     # POST logout + clear cookie
│   │   │   ├── me/route.ts         # GET active user profile
│   │   │   └── register/route.ts   # POST register (defaults to customer)
│   │   ├── products/
│   │   │   ├── [id]/route.ts       # GET, PUT (Admin), DELETE (Admin)
│   │   │   └── route.ts            # GET list + POST (Admin)
│   │   ├── reports/route.ts        # Aggregated dashboard stats (Admin)
│   │   └── webhooks/
│   │       └── payment/route.ts    # HMAC-SHA256 payment webhook
│   ├── dashboard/page.tsx          # Protected main dashboard
│   ├── login/page.tsx              # Login page
│   ├── register/page.tsx           # Registration page
│   ├── layout.tsx                  # Root layout wrapped in AuthProvider
│   └── page.tsx                    # Entry / redirect page
├── components/
│   ├── ActivityFeed.tsx            # Infinite scroll audit log feed
│   ├── AdminOnly.tsx               # Role-based UI guard for admin sections
│   ├── OrderForm.tsx               # Progressive enhancement order form
│   ├── ProductList.tsx             # Grouped cards, out-of-stock UX, optimistic add
│   ├── StatsCards.tsx              # Polling KPI summary cards
│   └── UserBar.tsx                 # Active user info & logout button
├── lib/
│   ├── contexts/AuthContext.tsx    # Client-side auth state provider
│   ├── api.ts                      # withErrorHandling & handleError
│   ├── audit.ts                    # AuditLog helper
│   ├── auth.ts                     # jose JWT sign/verify
│   ├── fetcher.ts                  # SWR fetch wrapper
│   ├── prisma.ts                   # Prisma 7 singleton with SQLite adapter
│   ├── rate-limit.ts               # In-memory rate limiter
│   ├── session.ts                  # httpOnly cookie & RBAC guards
│   └── validations.ts              # Zod schemas
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── seed.ts                     # Default admin & initial products
├── scripts/
│   └── sign.js                     # Helper script to generate HMAC signatures
├── proxy.ts                        # Next.js 16 route protection (/dashboard/*)
├── next.config.ts                  # Next.js & CORS headers config
├── prisma7.config.ts               # Prisma 7 configuration
├── PLATFORM-INSIGHTS.md            # Engineering decisions & lessons learned
└── README.md
```

---

## Database Schema

Defined in `prisma/schema.prisma`:

- **`User`**: `id`, `email` (unique), `passwordHash`, `name`, `role` (`"customer"` | `"admin"`), `orders`, `createdAt`
- **`Product`**: `id`, `name`, `description`, `price`, `stock`, `items`
- **`Order`**: `id`, `status` (`"pending"` | `"paid"` | `"failed"`), `total`, `userId`, `items`, `createdAt`
- **`OrderItem`**: `id`, `orderId`, `productId`, `quantity`, `unitPrice` (preserves historical price at purchase time)
- **`AuditLog`**: `id`, `userId`, `action`, `entity`, `createdAt`

---

## API Endpoints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public (rate-limited) | Register a new `customer` account (`409` on duplicate email) |
| `POST` | `/api/auth/login` | Public (rate-limited) | Verify credentials and set `httpOnly` JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear session cookie and log `LOGOUT` audit event |
| `GET` | `/api/auth/me` | Authenticated (`401`) | Return current user profile (excluding `passwordHash`) |
| `GET` | `/api/products` | Public | Paginated & searchable product list (`q`, `page`, `limit`) |
| `POST` | `/api/products` | Admin (`403`) | Create a new product with Zod validation & audit log |
| `GET` | `/api/products/[id]` | Public | Retrieve single product (`404` if not found) |
| `PUT` | `/api/products/[id]` | Admin (`403`) | Update existing product & log audit event |
| `DELETE` | `/api/products/[id]` | Admin (`403`) | Delete product (`204 No Content`) & log audit event |
| `GET` | `/api/reports` | Admin (`403`) | Aggregated counts, paid revenue, and low-stock count |
| `GET` | `/api/activity` | Admin (`403`) | Cursor-paginated audit logs |
| `POST` | `/api/webhooks/payment` | HMAC Signature (`401`) | External payment status update (`paid` / `failed`) |

---

## Security Architecture

1. **Password Protection:** Hashed with `bcryptjs` (salt rounds: `10`); `passwordHash` is never returned in API responses.
2. **Privilege Escalation Prevention:** `/api/auth/register` strictly ignores any client-provided `role` field and assigns `"customer"`.
3. **Price Integrity:** Order totals are calculated exclusively server-side from database `Product.price` inside a Prisma transaction.
4. **Brute-Force Mitigation:** Rate limiting (`5 requests / 60s`) on login and registration endpoints.
5. **User Enumeration Prevention:** Both non-existent email and wrong password return the identical `401` error message.
6. **Timing Attack Resistance:** Webhook HMAC signatures are compared using `crypto.timingSafeEqual` on the raw request body.
7. **Server-First Authorization:** UI wrappers (`AdminOnly`) improve UX, while actual enforcement lives in `requireAuth()` and `requireAdmin()` inside API routes and Server Actions.

---

## Admin Account Management

Because public registration never grants admin privileges, admins are provisioned strictly server-side:

**Default Seeded Admin Account** (created via `npx prisma db seed`):
- **Email:** `admin@shop.com`
- **Password:** `admin1234`

**Promoting an Existing User to Admin:**
Create a one-off script `scripts/make-admin.ts` using Prisma to update `role: "admin"`, and run:
```bash
npx tsx scripts/make-admin.ts user@example.com
```

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Create a `.env` file in the project root:
```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="replace-with-a-long-random-secret"
WEBHOOK_SECRET="replace-with-a-webhook-secret"
ALLOWED_ORIGIN="http://localhost:3000"
```

### 3. Database Migration & Seed
```bash
npx prisma migrate dev --name init
npx prisma generate
npx prisma db seed
```

### 4. Start Development Server
```bash
npm run dev
```

Visit `http://localhost:3000`. Unauthenticated requests to `/dashboard` are automatically redirected to `/login` by `proxy.ts`.

---

## Testing Guide

### 1. Authentication & RBAC Flow
- Open an Incognito window and visit `/dashboard` -> redirects to `/login`.
- Register a new account via `/register` -> logged in as `customer`. Analytics (`StatsCards`) and `ActivityFeed` are hidden, and `POST /api/products` returns `403`.
- Log out via `UserBar`, then log in as `admin@shop.com` / `admin1234` -> full access enabled.

### 2. Orders (Server Action & Progressive Enhancement)
- Place an order via the `OrderForm` panel; stock decrements atomically.
- To test progressive enhancement: open DevTools (`F12`) -> `Ctrl+Shift+P` -> `Disable JavaScript` -> reload and submit an order.

### 3. Payment Webhook (HMAC Signature)
Generate a valid signature using the helper script:
```bash
node --env-file=.env scripts/sign.js 1 paid
```
Send a `POST` request in Postman to `http://localhost:3000/api/webhooks/payment`:
- **Header:** `x-signature: <SIGNATURE>`
- **Body (`raw` -> `JSON`):** exact `BODY` printed by the script.
- Expected results: `200 { "received": true }` for valid order & signature; `401` if signature is missing or body is altered; `404` if order ID does not exist.

---

## Limitations & What Was Not Implemented

To keep the platform focused and reliable in a local SQLite environment, the following enterprise features were intentionally simplified or deferred:

- **WebSockets:** Real-time updates use SWR polling (`refreshInterval: 10000`) instead of persistent WebSocket connections.
- **Distributed Rate Limiting:** Uses an in-memory `Map`, which resets on server restarts and does not share state across multiple server instances (production would use Redis).
- **Token Refresh Rotation:** Uses a single 1-day `httpOnly` JWT cookie rather than a short-lived access token + rotating refresh token pair.
- **Live Payment Gateway:** Checkout is simulated locally; payment confirmation is processed via the HMAC-signed webhook endpoint rather than a live Stripe integration.
- **Dedicated Admin User/Order Management Pages:** Orders are created via Server Actions and updated via webhook; standalone `/api/orders` and `/api/users` management UIs are deferred.
- **Cloud File Uploads:** Product visuals use layered typographic opacity cards instead of external object storage (S3/Cloudinary).
- **Prisma Studio:** Local `file:./dev.db` protocol is not supported by Prisma Studio in this Prisma 7 setup; data is inspected through API routes.

---

## Future Improvements

- Migrate rate limiting and caching from in-memory `Map` to **Redis**.
- Move database from SQLite to **PostgreSQL** for production concurrency.
- Add dedicated `/orders`, `/profile`, and `/admin/users` pages.
- Implement refresh token rotation and explicit session revocation.
- Add automated unit and end-to-end tests (**Vitest** / **Playwright**).
- Migrate polling to **Server-Sent Events (SSE)** or **WebSockets**.