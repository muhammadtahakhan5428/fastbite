# speckitplus Development Guidelines

Auto-generated from all feature plans. Last updated: 2026-12-21

## Active Technologies

- TypeScript 5.x (`strict`), Node.js 20+, npm
- Next.js (App Router, React 19), Tailwind CSS 4 (`@theme` tokens)
- FastAPI + Pydantic v2 + SQLAlchemy 2 + Alembic + Uvicorn (Python 3.11+)
- Neon Postgres: catalog, store config, delivery areas, promo codes, orders, admin users
- Admin auth: PBKDF2-SHA256 password hashes + HMAC-SHA256 bearer tokens (`JWT_SECRET`)
- MySQL: contact messages only (`contact_messages`)
- ImageKit: upload auth/signing and optional catalog image upload script
- Browser `localStorage` for the active cart only; no order data in browser storage; admin session
  (token/expiry/profile, never password) stored under `fastbite.admin.session`
- Local `src/data/*.json` catalog is a **development-only fallback** when FastAPI is unreachable

## Project Structure

```text
backend/
├── app/
│   ├── main.py                  # FastAPI app, CORS, DB error handlers
│   ├── core/config.py           # env-backed settings
│   ├── db/{base.py,postgres.py} # Postgres/MySQL bases + session factories
│   ├── models/{admin.py,catalog.py,contact.py}
│   ├── schemas/{common,catalog,order,contact,imagekit,admin}.py
│   ├── services/{promo,orders,auth,admin,catalog,imagekit}.py
│   ├── api/deps.py               # Bearer-token admin dependency
│   └── api/routes/{health,catalog,orders,contact,imagekit,admin}.py
├── alembic/                     # Postgres schema migrations (catalog/orders + admin_users)
├── scripts/                     # seed_postgres.py, seed_admin.py, init_contact_mysql.py, upload_images_to_imagekit.py
├── alembic.ini
├── requirements.txt
└── README.md

src/
├── app/                         # root layout; (site)/ storefront, admin/ sign-in + dashboard
├── components/                  # layout, menu, cart, checkout, order, contact, admin UI
├── context/                     # CartContext + CatalogContext
├── hooks/                       # useFormatPrice, useModalFocus
├── lib/                         # api.ts fetch client, format.ts, adminSession.ts
├── services/                    # catalog.ts, orders.ts, contact.ts, admin.ts (FastAPI calls)
├── data/                        # fallbackCatalog built from JSON (dev fallback only)
└── types/                       # shared strict TypeScript contracts

public/images/food/              # Local SVG food assets + ImageKit upload source
specs/001-fast-food-ordering/    # Original product spec (static MVP phases)
specs/002-fullstack-migration/   # Approved migration plan/tasks and verification record
specs/003-admin-dashboard/       # Admin backend/frontend plan and verification record
```

The customer storefront pages live in `src/app/(site)/` with their own provider/chrome layout;
`/admin` and `/admin/login` are isolated from customer cart/catalog contexts.

## Commands

Frontend (repository root):

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck  # tsc --noEmit
npm run lint       # eslint .
npm run build
npm run start
```

Backend (repository root, after creating/activating `.venv` and installing `backend/requirements.txt`):

```bash
# Postgres migrations + idempotent catalog seed
.venv\Scripts\alembic.exe -c backend\alembic.ini upgrade head
.venv\Scripts\python.exe backend\scripts\seed_postgres.py

# Admin account from ADMIN_EMAIL / ADMIN_PASSWORD
.venv\Scripts\python.exe backend\scripts\seed_admin.py

# MySQL contact table
.venv\Scripts\python.exe backend\scripts\init_contact_mysql.py

# Optional ImageKit catalog image upload
.venv\Scripts\python.exe backend\scripts\upload_images_to_imagekit.py

# API server (http://localhost:8000, docs at /docs, health at /api/health)
.venv\Scripts\python.exe -m uvicorn app.main:app --reload --app-dir backend --port 8000

# Syntax check
.venv\Scripts\python.exe -m compileall -q backend
```

No `npm test` script exists yet. Verify manually against the running API plus typecheck/build/lint.
See `README.md` for macOS/Linux command equivalents.

## Code Style

- Strict TypeScript; no `any` in exported or application signatures.
- Money is stored and calculated as integer minor units. Backend pricing is authoritative; frontend
  formatting goes through `useFormatPrice` / `src/lib/format.ts`.
- Frontend API access belongs in `src/services/*` via `src/lib/api.ts`; components must not call
  `fetch` directly.
- Backend business logic belongs in `backend/app/services/*`; routes handle HTTP concerns, models
  stay in `backend/app/models`, and Pydantic validation stays in `backend/app/schemas`.
- The browser never connects to Postgres or MySQL directly. Contact data goes to MySQL only;
  catalog/order data goes to Neon Postgres only.
- Local JSON imports stay in `src/data/index.ts` and are used only as a development fallback when
  FastAPI is unavailable (production shows a retryable error state).
- Mobile-first Tailwind with design tokens from `src/app/globals.css`; no raw hex values in
  components.
- Accessibility: 44×44px targets, WCAG 2.1 AA contrast, labels/aria-invalid/error associations,
  keyboard-accessible dialogs and focus states.
- Never commit `.env` files, database URLs, API keys, or other secrets.

## Recent Changes

- 003-admin-dashboard (2026-12-21): Added admin user model/migration, PBKDF2 password hashing,
  HMAC-signed bearer tokens, `seed_admin.py`, and admin CRUD APIs for orders, menu items,
  option groups/options, delivery areas, and store open/closed status. Built the protected admin
  frontend (`/admin/login`, `/admin` with Live Orders, Menu Items, Delivery Areas, Store Settings,
  modal focus trapping, 15s order polling with alerts/badges, and session expiry handling) and
  verified with typecheck/lint/build, 43/43 browser E2E checks, and responsive checks at
  360/768/1440px. Added storefront accessibility polish (404 menu link fix, 44px navbar/footer/
  contact targets, focus trapping and focus restore for customize/cart dialogs, wrapped category
  chips on mobile; 27/27 storefront checks passed). Provisioned a local MariaDB contact database,
  verified live `POST /api/contact` storage, and aligned dependencies to Next.js 16.5.3 with a
  committed `package-lock.json` (all admin/storefront E2E and responsive checks re-passed).
- 002-fullstack-migration (2026-12-20): Migrated FastBite from static Next.js/localStorage-only
  prototype to Next.js + FastAPI, Neon Postgres catalog/orders, MySQL contact storage, and
  ImageKit auth/upload, with typed frontend API services, order status page, contact page, and
  idempotent seed/upload scripts.
- 001-fast-food-ordering: Original storefront MVP (historical static-prototype plan; runtime
  superseded by 002-fullstack-migration).

<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
