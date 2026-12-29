# PaperTrail — Full-Stack Order Tracking System

PaperTrail is a full-stack order tracking application for official document services (**Police Certificates**, **Apostilles**, and **Fingerprinting**). Built as a take-home engineering assignment for **Globeia**.

---

## 1. Project Overview

PaperTrail provides two experiences inside one monorepo:

1. **Operations Dashboard (Authenticated):** Staff sign up / log in (username, email, password), view live KPI summary cards, filter/search orders, advance stages strictly one step forward, place orders on hold (with mandatory reason), resume orders to their previous stage, inspect immutable audit timelines, and review the **Top 10 Priority Queue**.
2. **Customer Tracking Portal (Public at `/track`):** Customers verify with their order reference and email address to view their 5-step progress tracker, expected completion date, delay indicator, and a friendly status message — with zero internal staff or audit details exposed.

---

## 2. Main Features

- **Authentication:** Signup (`username`, `email`, `password`) and login (`email` or `username` + `password`) using Node's built-in `crypto.scrypt` password hashing with random salt + SHA-256 hashed PostgreSQL sessions.
- **Operations Dashboard:** Summary cards (Total, Open, Late, At Risk, Delivered), stage/risk filters, search, inline actions, and confirmation modals.
- **Strict Workflow Engine (Server-Side):** One-step forward progression (`RECEIVED → DOCS_CHECKED → SUBMITTED → ISSUED → DELIVERED`), `ON_HOLD` from any open stage with mandatory reason, resume restores `heldFrom` and clears hold fields.
- **Atomic Audit Log:** Every state change runs inside `prisma.$transaction` with a conditional `updateMany` guard to prevent race conditions and append an immutable `OrderHistory` record.
- **Smart Priority Queue:** Transparent Top 10 ranking for open, actionable orders.
- **Customer Tracking:** Email normalization, generic 404 on mismatch (prevents enumeration), safe response projection.

---

## 3. Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS v4, React Router DOM, Axios, Lucide React
- **Backend:** Node.js, Express 4, TypeScript, Zod, REST API
- **Database & ORM:** PostgreSQL (tested with Neon) + Prisma ORM v6
- **Testing:** Vitest + Supertest

---

## 4. Architecture

```text
Globia_assigment/
  client/                 # React + TypeScript + Vite frontend
    src/
      components/         # Reusable UI (OrdersTable, StageBadge, RiskBadge, PriorityList, etc.)
      context/            # AuthContext (session hydration, login, signup, logout)
      layouts/            # DashboardLayout
      pages/              # LoginPage, SignupPage, DashboardPage, OrderDetailsPage, CustomerTrackingPage
      services/           # Typed Axios API client
      types/              # Shared TypeScript interfaces & types
  server/                 # Express + TypeScript backend
    prisma/
      schema.prisma       # User, Session, Order, OrderHistory models + enums
      seed.ts             # Idempotent seed script with data-cleaning checks
    src/
      config/             # env.ts (single APP_TODAY source), prisma.ts singleton
      controllers/        # HTTP request/response handling only
      middleware/         # requireAuth, Zod validation, central error handler
      routes/             # /api/auth, /api/orders, /api/dashboard, /api/customer
      services/           # Business & database logic (transactions + Prisma)
      tests/              # Vitest unit & Supertest API tests
      types/              # DTOs and labels
      utils/              # dates.ts, workflow.ts, priority.ts, password.ts, errors.ts
  package.json            # Root orchestration scripts
```

---

## 5. Database Schema

- **`User`:** `id (UUID)`, `username (unique)`, `email (unique)`, `passwordHash`, `createdAt`, `updatedAt`
- **`Session`:** `id (UUID)`, `tokenHash (unique)`, `userId (FK → User)`, `expiresAt`, `createdAt`
- **`Order`:** `id (UUID)`, `reference (unique)`, `customerName`, `email`, `service (enum)`, `receivedOn (Date)`, `stage (enum)`, `stageSince (Date)`, `neededBy (Date?)`, `heldFrom (enum?)`, `holdReason`, `createdAt`, `updatedAt`
- **`OrderHistory`:** `id (UUID)`, `orderId (FK → Order)`, `action`, `previousStage`, `newStage`, `reason`, `actorName`, `createdAt`

---

## 6. Quick Setup (3 Commands or Fewer)

```bash
# 1. Install all dependencies (root, server, client)
npm run setup

# 2. Configure server/.env (copy from server/.env.example and set DATABASE_URL)
cp server/.env.example server/.env

# 3. Push schema, seed 12 sample orders, and start both apps
npm --prefix server exec prisma db push && npm run db:seed && npm run dev
```

Open:
- Frontend: `http://localhost:5173` (starts on `/login`; click **Sign up** to create your account)
- Customer Tracking: `http://localhost:5173/track`
- Backend API Health: `http://localhost:4000/api/health`

---

## 7. Environment Variables

In `server/.env`:
- `DATABASE_URL` — PostgreSQL connection string (Neon or local PostgreSQL)
- `TEST_DATABASE_URL` — separate database URL for isolated integration tests if needed
- `PORT` — API port (default `4000`)
- `CLIENT_URL` — allowed CORS origin (default `http://localhost:5173`)
- `APP_TODAY` — single configurable reference date (default `"2027-01-11"`)

In `client/.env` (optional):
- `VITE_API_URL` — defaults to `/api` (proxied to `http://localhost:4000` by Vite in dev)

---

## 8. Database Schema Sync & Migrations

For local PostgreSQL:
```bash
npm run db:migrate
```
For Neon pooled URLs (where shadow databases can be blocked):
```bash
npm --prefix server exec prisma db push
```

---

## 9. Seeding Sample Data & Data Cleaning

Run:
```bash
npm run db:seed
```

The seed script is idempotent (`findUnique` + create/update by `reference`) and cleans untidy input explicitly:
- Trims whitespace and lowercases all email addresses.
- Normalizes order references to uppercase and skips/warns on duplicates.
- Detects `ON_HOLD` orders missing a `holdReason` and populates a documented fallback reason.
- Detects `ON_HOLD` orders missing a valid `heldFrom` and defaults to `RECEIVED` with a console warning.

*(Note: Replace `RAW_SAMPLE_ORDERS` in `server/prisma/seed.ts` with your exact assignment PDF rows if they differ from the included 12 representative orders.)*

---

## 10. Running Frontend & Backend

```bash
npm run dev          # Both concurrently
npm run dev:server   # Backend only (port 4000)
npm run dev:client   # Frontend only (port 5173)
npm run build        # TypeScript check + production build for both
```

---

## 11. Running Tests

```bash
npm test
```

Runs Vitest unit tests (working days, weekend handling, Day 1 rule, late/at-risk/delivered edge cases, stage transitions, priority scoring) and Supertest API tests (auth guard, validation, atomic transitions, hold/resume, customer tracking safety).

---

## 12. Business Rules & Assumptions

- **Service SLAs:** `POLICE_CERT` = 10 working days, `APOSTILLE` = 7 working days, `FINGERPRINT` = 3 working days.
- **Working days:** Mon–Fri, public holidays ignored. **Day 1** is the first working day strictly *after* `receivedOn`.
- **Fixed Date:** `APP_TODAY = "2027-01-11"` (Monday), configured in `server/src/config/env.ts`.
- **Date-only UTC math:** Dates are parsed and formatted strictly in UTC to avoid local timezone off-by-one bugs.
- **Definitions:**
  - `LATE`: due date < `APP_TODAY` and stage ≠ `DELIVERED`.
  - `AT_RISK`: not `DELIVERED`, not `LATE`, due today or within the next 2 working days.
- **Delivered orders** can never be `LATE`, `AT_RISK`, advanced, or put `ON_HOLD`.

---

## 13. Part 2 — Prioritization Explanation (<200 words)

To help an operations lead pick 10 orders out of 40, PaperTrail uses a simple additive score: Late (+100), At Risk (+60), Needed-By within 2 working days (+30) or 5 working days (+15), and Waiting Time (+1 per working day, capped at +20). Delivered and On-Hold orders are excluded so staff only see actionable work.

**Why this approach:** Every weight is transparent, auditable, and easy to tune. Staff see exactly *why* each order ranked where it did instead of trusting a black-box score.

**Where it could fail:** It ignores effort and dependency blockers. Ten quick fingerprint checks due tomorrow could clear fast, while one complex police certificate might consume half the day or still wait on an external agency. It also treats all customers equally regardless of SLA penalties or travel emergencies.

**What to ask the operations lead:** Which orders have fixed legal/travel deadlines, typical handling effort per stage, whether external bottlenecks affect specific services, and whether VIP/rework orders need a separate escalation flag.

---

## 14. New Technologies Learned: Prisma & TypeScript

*(Personal reflection — fill this in after reviewing and testing the codebase:)*
- [TODO: Describe the TypeScript concepts you practiced and found most useful]
- [TODO: Describe how Prisma ORM compares to MongoDB/Mongoose in your experience]

---

## 15. How AI Was Used

- AI assisted in scaffolding the monorepo, Prisma schema, REST API structure, business-rule utilities, React UI components, automated tests, and documentation.
- Code was structured in clean, readable layers with TypeScript explanations provided phase by phase for interview readiness.

---

## 16. What Remains Unfinished

- Replace the 12 representative seed rows in `server/prisma/seed.ts` with the exact rows from the Globeia PDF if applicable.
- Public holiday calendar integration (explicitly out of scope for the assignment).
- Order creation form / bulk CSV import UI.

---

## 17. Future Improvements

- Rate limiting on `/api/auth/login` and `/api/customer/track` to protect against brute-force attempts.
- Refresh tokens / `HttpOnly; Secure; SameSite` cookies instead of `localStorage` Bearer tokens for production deployment.
- Real-time updates via Server-Sent Events or polling when multiple staff edit orders concurrently.
- Dedicated order-creation UI and CSV export for operations leads.

---

## 18. Approximate Development Time

- *(Update with your actual time spent reviewing, testing, and customizing before submission — target 5–6 hours.)*
