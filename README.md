# PaperTrail — Order Tracking System

Hi! I built **PaperTrail** as a take-home engineering assignment for **Globeia**. It is a full-stack web app for tracking official document orders like **Police Certificates**, **Apostilles**, and **Fingerprinting**.

I am comfortable with JavaScript, React, Node.js, Express, and MongoDB, and I used this project to learn **TypeScript**, **PostgreSQL**, and **Prisma ORM**.

---

## 1. What the App Does

PaperTrail has two parts inside one app:

1. **Operations Dashboard (for staff — login required)**
   - Staff sign up with **username, email, and password**, or log in, and go straight to the main dashboard.
   - See summary counts: Total, Open, Late, At-Risk, and Delivered orders.
   - Search and filter orders by stage or risk status.
   - Move an order forward one step at a time, put it on hold (with a required reason), or resume it back to its previous stage.
   - Open any order to see its full timeline (who changed what, when, and why).
   - View the **Top 10 Priority Queue** showing which open orders staff should work on first.

2. **Customer Tracking Page (public at `/track`)**
   - Customers enter their **order reference** and **email address**.
   - Shows a simple 5-step progress bar, expected completion date, whether it is delayed, and a friendly message.
   - Hides all internal stuff (no staff names, no audit logs, no private hold notes).

---

## 2. Tech Stack (and Why I Picked Each)

- **React + Vite + TypeScript:** Fast frontend with type checking so I catch mistakes before running the app.
- **Tailwind CSS:** Clean, responsive UI without writing huge CSS files.
- **Node.js + Express + TypeScript:** Familiar backend setup, now with typed requests and responses.
- **Zod:** Validates incoming API request bodies on the server before touching the database.
- **PostgreSQL:** Relational database — good fit because orders and their history rows have a clear one-to-many link.
- **Prisma ORM:** Works a bit like Mongoose for SQL, except it generates TypeScript types automatically from `schema.prisma`.
- **Vitest + Supertest:** Fast unit tests for business rules and API endpoint tests.

---

## 3. Folder Structure (How the Code Is Organized)

```text
Globia_assigment/
  client/              # React frontend
    src/
      components/      # Reusable pieces (OrdersTable, StageBadge, RiskBadge, etc.)
      context/         # AuthContext (keeps track of logged-in user)
      layouts/         # Shared dashboard layout (sidebar + header)
      pages/           # Login, Signup, Dashboard, OrderDetails, CustomerTracking
      services/        # Axios API calls in one place
      types/           # TypeScript interfaces shared across components

  server/              # Express backend
    prisma/
      schema.prisma    # Database tables and enums
      seed.ts          # Loads and cleans 12 sample orders
    src/
      config/          # env.ts (single APP_TODAY date) and Prisma client singleton
      controllers/     # Reads HTTP request, calls service, sends HTTP response
      services/        # Actual business logic and database queries
      routes/          # Maps URLs to controllers
      middleware/      # Login check (requireAuth), Zod check, central error handler
      validators/      # Zod schemas for request validation
      utils/           # Working-day dates, workflow rules, priority score, password hash
      tests/           # Vitest + Supertest tests
```

**Why split Controllers and Services?**  
Controllers only deal with HTTP (`req`, `res`, status codes). Services hold the real rules and database queries. That makes the code easier to read, change, and test.

---

## 4. Database Tables

I created 4 tables in `server/prisma/schema.prisma`:

- **`User`** — stores `username` (unique), `email` (unique), and hashed `passwordHash`.
- **`Session`** — stores a SHA-256 hash of the login token, linked to `User`, with an expiry date.
- **`Order`** — stores `reference` (unique), `customerName`, `email`, `service` (enum), `receivedOn` (date), `stage` (enum), `stageSince` (date), optional `neededBy`, optional `heldFrom`, and optional `holdReason`.
- **`OrderHistory`** — stores every change linked to an `Order`: `action`, `previousStage`, `newStage`, `reason`, `actorName`, and timestamp. History rows cannot be edited or deleted via the API.

---

## 5. How to Run Locally (3 Simple Steps)

```bash
# 1. Install all packages (root, server, client)
npm run setup

# 2. Copy env template and put your PostgreSQL DATABASE_URL in server/.env
cp server/.env.example server/.env

# 3. Push tables to PostgreSQL, seed 12 sample orders, and start both apps
npm --prefix server exec prisma db push && npm run db:seed && npm run dev
```

Then open in your browser:
- **App (Login / Signup / Dashboard):** `http://localhost:5173`
- **Public Customer Tracking:** `http://localhost:5173/track`
- **Backend Health Check:** `http://localhost:4000/api/health`

*(Tip: `http://localhost:4000/api/auth/signup` is a `POST` API route, so opening it in a browser shows `GET route not found`. Always use port `5173` in the browser.)*

To run the build and tests:
```bash
npm run build   # Checks TypeScript and builds server + client
npm test        # Runs all 17 Vitest + Supertest tests
```

### Sample Orders to Try on `/track`
- `PT-2027-001` / `aarav.mehta@example.com` → **Late** (Submitted)
- `PT-2027-010` / `hannah.singh@example.com` → **On Hold** (shows friendly message only, hides internal reason)
- `PT-2027-012` / `chloe.martin@example.com` → **Delivered** (never marked late)

---

## 6. Environment Variables

In `server/.env` (never committed to Git):
- `DATABASE_URL` — PostgreSQL connection string (works with Neon or local PostgreSQL)
- `TEST_DATABASE_URL` — optional separate database URL for isolated tests
- `PORT` — backend port (default `4000`)
- `CLIENT_URL` — allowed frontend origin for CORS (`http://localhost:5173`)
- `APP_TODAY` — fixed date used for all deadline math (`"2027-01-11"`)

---

## 7. Main Business Logic (Explained Simply)

### Working-Day Deadlines (`server/src/utils/dates.ts`)
- Service targets: **Police Certificate = 10**, **Apostille = 7**, **Fingerprint = 3** working days.
- Working days are Monday to Friday (public holidays ignored).
- **Day 1** is the first working day *after* `receivedOn`. Example: if received Friday, Jan 8, 2027 → Day 1 is Monday, Jan 11, 2027.
- All dates are parsed in **UTC** (`YYYY-MM-DD`) so server timezones never shift a date by one day.
- `APP_TODAY = "2027-01-11"` lives in **one place** (`server/src/config/env.ts`).
- **Late:** due date is before today and order is not `DELIVERED`.
- **At Risk:** due today or in the next 2 working days, not `DELIVERED`, and not already late.
- A `DELIVERED` order can **never** be marked late or at risk.

### Workflow Rules (`server/src/utils/workflow.ts` & `order.service.ts`)
- Orders move strictly one step forward:
  `RECEIVED → DOCS_CHECKED → SUBMITTED → ISSUED → DELIVERED`
- You cannot skip stages (like `RECEIVED → SUBMITTED`) or move backwards.
- An order can go `ON_HOLD` from any stage except `DELIVERED`, and a **hold reason is mandatory**.
- When put on hold, the server saves the previous stage in `heldFrom`. When resumed, it puts the order back to `heldFrom` and clears `heldFrom` and `holdReason`.
- **All checks run on the backend**, never trusting only the frontend.

### Transactions & Race-Condition Safety
When advancing, holding, or resuming an order, I wrap two operations inside `prisma.$transaction`:
1. Update the order using `updateMany` with `where: { id, stage: existing.stage }`. If another staff member changed the order a millisecond earlier, `count` is `0` and the server returns `409 Conflict`.
2. Insert the `OrderHistory` record.

Because both are in one transaction, either **both succeed** or **both roll back**.

### Auth & Security
- Passwords are never stored as plain text — they are hashed using Node's built-in `crypto.scrypt` with a random 16-byte salt and compared with `crypto.timingSafeEqual`.
- Login creates a random session token; only its **SHA-256 hash** is saved in the database.
- Customer tracking normalizes email (`trim().toLowerCase()`) and returns the exact same generic `404` message whether the reference or email was wrong, so nobody can guess valid order numbers.

### Data Cleaning in Seed Script (`server/prisma/seed.ts`)
- Trims spaces and lowercases all emails.
- Uppercases order references and warns/skips duplicates.
- Fills a documented fallback reason if an `ON_HOLD` order has no `holdReason`.
- Defaults `heldFrom` to `RECEIVED` (with a console warning) if an `ON_HOLD` order is missing a valid `heldFrom`.
- *(Note: The current 12 rows in `seed.ts` are sample rows structured to test every edge case — replace them with the exact rows from the assignment sheet if needed.)*

---

## 8. Part 2 — Priority Queue Explanation (<200 words)

To help an operations lead pick 10 orders out of 40, I used a simple additive score: Late (+100), At Risk (+60), Needed-By within 2 working days (+30) or 5 working days (+15), and Waiting Time (+1 per working day, capped at +20). Delivered and On-Hold orders are excluded so staff only see actionable work.

**Why this approach:** Every number is simple, visible, and easy to change. Staff can read the exact reason each order ranked high instead of guessing how a black-box score works.

**Where it could fail:** It does not know how long each order takes to handle or whether a third-party agency is blocking it. Clearing 10 quick fingerprint checks might be better than getting stuck on one slow police certificate, and some customers may have urgent travel or legal deadlines.

**What I would ask the operations lead:** Which orders have strict real-world deadlines, how much time each stage usually takes, which services get stuck on external agencies, and whether urgent/VIP orders should have a manual override.

---

## 9. How I Used AI (Claude)

I built this project using **Claude** as an AI assistant to help plan the architecture, write TypeScript and Prisma boilerplate, set up Tailwind UI components, and generate tests while I learned how TypeScript and PostgreSQL work together. I kept the code simple and readable so I can follow the logic from frontend → API route → validator → controller → service → database and explain every decision in an interview.

*(Edit this paragraph in your own words before submitting if you want to add what you personally tweaked or debugged.)*

---

## 10. What Is Left & Future Improvements

**Not included yet:**
- Public holiday calendar (ignored per assignment rules).
- Create-new-order form / CSV upload screen.
- Exact PDF seed rows (currently using 12 realistic test rows covering all rules).

**What I would add next:**
- Rate limiting on login and customer tracking endpoints to stop brute-force guessing.
- `HttpOnly` secure cookies instead of `localStorage` for storing the auth token in production.
- Live updates (polling or Server-Sent Events) when multiple staff members work at the same time.
- Pagination when the order list grows beyond 40+ orders.

---

## 11. Approximate Time Spent

- *(Fill in your real total hours before submitting — assignment target is 5–6 hours.)*

---

## 12. Quick Interview Cheat Sheet (To Help Me Review)

- **Why `PATCH` instead of `PUT` for `/advance`, `/hold`, `/resume`?** Because we are only updating specific fields (stage transition), not replacing the whole order object.
- **Why validate on the server if the UI already hides invalid buttons?** Anyone can call the API directly with Postman or curl, so the backend must be the source of truth.
- **How do you prevent double-click bugs when advancing stages?** Conditional `updateMany` (`where: { id, stage: currentStage }`) inside a Prisma transaction.
- **How do you stop timezone bugs with dates?** Store/parse dates as date-only UTC (`YYYY-MM-DD`) and keep `APP_TODAY` in one config file.
- **Why separate `DATABASE_URL` and `TEST_DATABASE_URL`?** So tests can safely reset data without touching real app data.
- **What is the biggest difference between MongoDB/Mongoose and PostgreSQL/Prisma?** PostgreSQL enforces strict tables, enums, foreign keys, and transactions at the database level; Prisma gives compile-time TypeScript autocomplete for every query.
