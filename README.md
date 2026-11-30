# Job Work Management Module

Tracks raw components sent to external subcontractors: orders, dispatches (with delivery challan numbers),
returns (accepted / rejected / rework / scrap), reversals, and a live reconciliation per order.

| Layer    | Tech |
|----------|------|
| Frontend | React 18 + TypeScript, Vite, React Router, Vitest + Testing Library |
| Backend  | Java 17, Spring Boot 3.3, Spring Data JPA (Hibernate), Flyway, Bean Validation |
| Database | MySQL 8 (H2 in-memory is used only by the backend tests) |

## 1. Prerequisites

- Java 17 or newer (JDK, not just JRE) and Maven 3.9+
- Node.js 18 or newer and npm
- MySQL 8 running on `localhost:3306` (or Docker, see below)

## 2. Run it

### Step 1: database
Easiest, with Docker:
```bash
docker compose up -d          # starts MySQL with database "jobwork", user root / password root
```
Without Docker, use any local MySQL 8 and either keep the defaults (user `root`, password `root`) or set
`DB_USER` / `DB_PASSWORD` / `DB_URL` (see below). The `jobwork` database is created automatically if the user is allowed to.

### Step 2: backend (http://localhost:8080)
```bash
cd backend
mvn spring-boot:run
```
On first start Flyway creates the schema and the app seeds 9 sample orders covering every status (only when the table is empty).
To start from scratch again: `docker compose down -v && docker compose up -d`, then restart the backend. Environment variables (all optional):

| Variable | Default |
|---|---|
| `DB_URL` | `jdbc:mysql://localhost:3306/jobwork?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC` |
| `DB_USER` | `root` |
| `DB_PASSWORD` | `root` |
| `SEED_ENABLED` | `true` |
| `CORS_ORIGINS` | `http://localhost:5173` |

### Step 3: frontend (http://localhost:5173)
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173. The Vite dev server proxies `/api` to `localhost:8080`.

### How frontend and backend are connected
- **Development (default):** the browser calls `http://localhost:5173/api/...`; `vite.config.ts` proxies `/api` to `http://localhost:8080`. No CORS involved.
- **Direct calls:** set `VITE_API_URL=http://localhost:8080` in `frontend/.env` and restart `npm run dev`. The browser then calls the backend
  directly, which is allowed by `backend/.../config/CorsConfig.java` (origins from `CORS_ORIGINS`, default `http://localhost:5173,http://127.0.0.1:5173`).
- **Production:** build with `VITE_API_URL=https://your-api npm run build` and set `CORS_ORIGINS=https://your-frontend` on the backend.

### Check the connection
With MySQL and the backend running:
```bash
./scripts/smoke-test.sh            # hits every endpoint the frontend uses, incl. CORS preflight and error codes
```
(Windows: run it in Git Bash or WSL.) `backend/src/test/.../CorsConfigTest` also verifies CORS automatically in `mvn test`.

## 3. Tests
```bash
cd backend  && mvn test        # 16 tests: status/reconciliation unit tests, CORS, API/integration tests (partial dispatch, partial return, closing, reversal), concurrency test (H2, no MySQL needed)
cd frontend && npm test        # 12 tests: validation rules, ReturnForm, status tabs / search / empty / error-retry
cd frontend && npm run build   # type-check + production build
```
Backend tests cover: over-dispatch (422), over-return (422), duplicate DC (409), validation (400) / unknown order (404),
full flow to CLOSED with balanced reconciliation, reversal (history only grows, no double reversal, dispatch cannot be
reversed while returns depend on it), status/overdue derivation, and **two simultaneous returns on one order (exactly one succeeds)**.

## Pages in the app
| Page | URL | What it does |
|---|---|---|
| Dashboard | `/` | Summary cards (click to filter) + status tabs with counts + search + sortable table |
| Orders | `/orders` | Same explorer; the selected tab is kept in the URL, e.g. `/orders?status=CLOSED` |
| New order | `/orders/new` | Create an order, then lands on its detail page |
| Order detail | `/orders/:id` | Progress steps, "what to do next", reconciliation, dispatch / return / reverse forms, read-only history |
| How it works | `/guide` | Plain-language flow with a worked example |

## 4. API

| Method & path | Purpose | Notes |
|---|---|---|
| `POST /api/orders` | Create order | 201, 400 on validation |
| `GET /api/orders?status=&subcontractor=&overdue=&search=` | List orders with computed status, overdue, reconciliation | all filters optional |
| `GET /api/orders/summary` | Dashboard numbers | open, overdue, pieces with subcontractors |
| `GET /api/orders/{id}` | Detail: header, live reconciliation, `remainingToDispatch`, timeline | 404 if unknown |
| `POST /api/orders/{id}/dispatches` | `{dcNumber, dispatchDate, quantity}` | 422 over-dispatch, 409 duplicate DC |
| `POST /api/orders/{id}/returns` | `{returnDate, accepted, rejected, rework, scrap}` | 422 if total is 0 or > pending |
| `POST /api/orders/{id}/reversals` | `{entryType: DISPATCH or RETURN, entryId, reason}` | 404 / 409 already reversed / 422 |

Status codes: 400 malformed or invalid fields (with a `fieldErrors` map), 404 not found, 409 conflict, 422 business-rule violation.
There are deliberately **no PUT / PATCH / DELETE endpoints** for dispatches or returns.

## 5. Architecture decisions

- **Ledger model.** `dispatches` and `job_returns` are append-only tables. A reversal is a new row with *negated* quantities and
  `reversal_of_id` pointing at the original. Totals are plain sums, so the reconciliation identity
  `accepted + rejected + rework + scrap + pending = dispatched` holds by construction (`pending = dispatched - processed`)
  and the invariant that matters is `pending >= 0`, which every write checks before saving.
- **Immutability at three levels.** (1) No update/delete API. (2) Spring Data repositories for the ledgers expose only
  `save` and reads, and the entities are Hibernate `@Immutable`. (3) MySQL triggers (`V2__immutable_history.sql`) reject any
  `UPDATE` / `DELETE` on both tables. A unique constraint on `reversal_of_id` makes double reversal impossible even under a race.
- **Concurrency.** Every write (dispatch, return, reversal) first runs `SELECT ... FOR UPDATE` on the order row
  (`PESSIMISTIC_WRITE`), re-reads totals, validates, then inserts, all in one transaction. Concurrent writers on the same order are
  serialised, so two simultaneous returns can never jointly exceed the pending quantity. Different orders do not block each other.
- **Derived state, never stored.** Status, overdue and reconciliation are computed from the ledger by pure functions in
  `ReconciliationCalculator` (unit tested), so they can never drift out of sync.
- **Validation on both sides.** Bean Validation on request DTOs (400) and business rules in the service (422/409). The React
  forms use the same rules (`validation.ts`) to prevent bad input, but the backend never trusts them.
- **Frontend structure.** Thin typed API client (`api.ts`), a small `useAsync` hook for loading/error/retry, pages for dashboard
  and order detail, and reusable forms. Mutations return the full updated `OrderDetail`, so the UI re-renders from server truth
  with no client-side recomputation of reconciliation.
- **Accessibility.** Real `<label>`s, `aria-invalid` / `aria-describedby` on errors, `aria-sort` on sortable headers, `role="progressbar"`,
  live region for the pending count, visible focus outlines, skip link. Overdue is shown with an icon, the word "Overdue" and a
  thick left border (not colour alone).

## 6. Status rules (assumptions)

Let ordered = Q, dispatched (net of reversals) = D, processed = accepted + rejected + rework + scrap, pending = D - processed.

| Status | Condition |
|---|---|
| Open | D = 0 |
| Partially Dispatched | 0 < D < Q and nothing returned |
| In Process | D = Q and nothing returned |
| Partially Returned | something returned and the order is not closed |
| Closed | D = Q and pending = 0 |

Overdue = expected return date is before today and status is not Closed.

## 7. Other assumptions

- **Rework is a terminal bucket** for reconciliation, exactly as the brief states (rework counts towards the total, not pending).
  Re-sending reworked pieces is not modelled.
- Rejected and scrap pieces are counted as "returned" for the purpose of closing the order.
- A reversed dispatch frees its quantity, so it can be dispatched again under a new DC number. DC numbers are globally unique,
  trimmed and upper-cased. Reversal rows have no DC number.
- A dispatch can only be reversed if the returns already recorded still fit within what would remain dispatched
  (reverse the returns first otherwise). A reversal entry cannot be reversed again; record a new dispatch/return instead.
- Dispatch and return dates cannot be in the future. Expected return date may be in the past (needed to demonstrate overdue data).
- Currency is shown in INR. Order numbers are generated as `JW-00001`.
- Dashboard search, status filter and sorting run client-side over the full list. The backend list endpoint also supports
  `status`, `subcontractor`, `overdue` and `search` filters.

## 8. Cut because of time

- Pagination and server-side sorting; list endpoint currently loads all orders and ledger rows and aggregates in memory
  (replace with `GROUP BY` queries or a materialised totals table for scale).
- Editing / cancelling an order, per-dispatch partial allocation of returns, multiple items per order, attachments (DC scans).
- End-to-end browser tests; component tests exist only for the return form and validation.
- Dark mode, i18n, print view of challans.
- Optimistic UI and background refresh.

## 9. What I would improve next

- Add a `version` column to orders and surface 409s for stale screens; add idempotency keys on POSTs to protect against double submits.
- Server-side pagination and `GROUP BY` aggregation; index review once volumes are known.
- Audit fields (`created_by`) and an "entries by user" view; export reconciliation to CSV/PDF.
- Testcontainers with real MySQL in CI (current tests use H2 for speed), plus Playwright for the core flow.
- Rework loop: model a rework re-dispatch against the original order.

## 10. How I would add roles and permissions

Add Spring Security with JWT or session login and a `users` / `roles` table. Suggested roles: `PLANNER` (create orders),
`STORES` (dispatch), `QUALITY` (record returns), `MANAGER` (reversals + all reads), `VIEWER` (read only). Enforce with
`@PreAuthorize("hasRole('STORES')")` on controller methods, store the acting user on every ledger row (`created_by`), and
require a manager role plus the mandatory reason for reversals. On the frontend, read the role from the token and hide or disable
actions the user cannot perform (the backend remains the authority).

## 11. Verification status

- Frontend: type-checked, 12 tests passing, production build succeeds.
- Backend: written for Spring Boot 3.3 / Java 17. It could not be compiled in the environment where this was authored (no JDK or Maven
  Central access), so run `mvn test` first; if anything fails to compile or a test needs adjusting, that is the first place to look.

## Project layout
```
backend/   pom.xml, src/main/java/com/jobwork/{domain,repo,dto,service,web,config}, db/migration (V1 schema, V2 triggers), src/test
frontend/  src/{api.ts,validation.ts,useAsync.ts,components/,pages/,test/}
docker-compose.yml   optional MySQL
```
