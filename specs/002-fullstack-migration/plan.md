# Full-Stack Migration Plan: FastBite

**Branch**: `main` | **Created**: 2026-12-20 | **Supersedes**: `specs/001-fast-food-ordering/` runtime plan

## Goal

Move the working FastBite storefront from a static Next.js-only prototype to the requested
full-stack architecture without losing the existing UI, cart, checkout, and order flows.

## Approved Stack

- **Frontend**: Next.js (App Router) + React + TypeScript + Tailwind CSS
- **Backend**: FastAPI + Pydantic v2 + SQLAlchemy 2 + Alembic + Uvicorn
- **Primary database**: Neon Postgres (catalog, store config, delivery areas, promos, orders)
- **Contact database**: MySQL (`contact_messages` only)
- **Images**: ImageKit (upload/auth service; local SVG assets remain as fallback)

## Runtime Boundaries

- The browser never talks to Postgres or MySQL directly. It calls FastAPI.
- FastAPI owns validation, pricing, promo rules, availability checks, order creation, and contact
  submissions.
- Neon Postgres stores all ordering data; MySQL stores contact messages only.
- ImageKit credentials and database URLs live only in environment variables. No secrets are
  committed.
- Existing `src/data/*.json` files become seed input, not the production catalog source.

## Environment Variables

```dotenv
# FastAPI
APP_ENV=development
CORS_ORIGINS=http://localhost:3000
DATABASE_URL=postgresql+psycopg://USER:PASSWORD@HOST/DB?sslmode=require
CONTACT_DATABASE_URL=mysql+pymysql://USER:PASSWORD@HOST:3306/DB

# ImageKit
IMAGEKIT_PUBLIC_KEY=
IMAGEKIT_PRIVATE_KEY=
IMAGEKIT_URL_ENDPOINT=

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:8000
API_URL=http://localhost:8000
```

## Project Structure

```text
backend/
├── app/
│   ├── main.py
│   ├── core/config.py
│   ├── db/{base.py,postgres.py}
│   ├── models/{catalog.py,contact.py}
│   ├── schemas/{common.py,catalog.py,order.py,contact.py,imagekit.py}
│   ├── api/routes/{health.py,catalog.py,orders.py,contact.py,imagekit.py}
│   └── services/{promo.py,orders.py,imagekit.py}
├── alembic/{env.py,versions/0001_initial_schema.py}
├── scripts/{seed_postgres.py,init_contact_mysql.py,upload_images_to_imagekit.py}
├── alembic.ini
├── README.md
└── requirements.txt

src/
├── app/                    # /, /contact, /order/[orderNumber]
├── components/             # UI + CatalogGate + order/contact views
├── context/                # CartContext + CatalogContext
├── hooks/                  # useFormatPrice
├── lib/                    # api.ts + format.ts
├── services/               # catalog/order/contact API calls
├── data/                   # local JSON fallback (dev only)
└── types/                  # shared frontend contracts
```

## Migration Tasks

- [x] **M001** Scaffold FastAPI backend: `backend/app/main.py`, settings, Postgres/MySQL session
  factories, health route, `backend/requirements.txt`, `.env.example`, and ignore rules for
  `.venv`, `__pycache__`, and local env files.
  **Verify**: `python -m compileall backend` exits 0; `/api/health` returns app status without
  requiring database credentials.
- [x] **M002** Add SQLAlchemy models, Alembic migration, and a seed script that loads the existing
  `src/data/*.json` catalog into Neon Postgres.
  **Verify**: models import cleanly; migration creates every catalog/order table; seed script is
  idempotent and reports record counts.
- [x] **M003** Add catalog API: categories, menu items with option groups/options, store config,
  delivery areas, reviews, and promo validation.
  **Verify**: `GET /api/catalog` returns the seeded catalog; `POST /api/promos/validate` accepts a
  valid code and rejects unknown/expired/ineligible codes.
- [x] **M004** Add order API: server-side pricing, availability checks, order number generation,
  delivery fee, promo discount, order creation, and order lookup.
  **Verify**: `POST /api/orders` creates one order and returns totals; `GET /api/orders/{number}`
  returns it; invalid items/options and closed-store requests are rejected.
- [x] **M005** Add MySQL contact model and `POST /api/contact`.
  **Verify**: a valid contact submission is stored in MySQL; invalid email/message is rejected;
  MySQL being unavailable returns a clear 503 without crashing the API.
- [x] **M006** Add ImageKit authentication/upload service and optional catalog image upload script.
  **Verify**: `/api/imagekit/auth` returns a signature when configured and a clear 503 when keys are
  missing; the upload script is idempotent.
- [x] **M007** Add typed frontend API client and catalog provider; keep local data only as a
  development fallback when the API is unavailable.
  **Verify**: `npx tsc --noEmit` exits 0; the app shows a loading state and a retryable error state.
- [x] **M008** Migrate home/menu/customization UI from static imports to the catalog API.
  **Verify**: menu, category filters, options, and hero deal render from FastAPI data; backend
  outage shows a retry state instead of a blank page.
- [x] **M009** Migrate checkout and order confirmation to the FastAPI orders API; remove
  localStorage order storage from the runtime path.
  **Verify**: checkout creates an order through FastAPI, cart clears only on success, and the order
  page can reload by order number.
- [x] **M010** Build the contact page form and submit it to the MySQL-backed contact API.
  **Verify**: valid submission shows success; validation and server failures show field or inline
  errors; no message is lost on retry.
- [x] **M011** Update `README.md`, `AGENTS.md`, constitution/plan references, and env examples for
  the new stack and local run commands.
  **Verify**: a new developer can start frontend, backend, migrations, and seed from the README.
- [x] **M012** Run final verification: Python compile/import checks, frontend typecheck/lint, API
  smoke tests, and one end-to-end order flow.
  **Verify**: all gates pass or every environment-limited check is explicitly recorded as pending.

## Verification Record (2026-12-20)

Local gates passed:

- Backend: `python -m compileall -q backend` exits 0; app/models/services import cleanly.
- API smoke suite (FastAPI + Uvicorn against SQLite-backed Postgres/MySQL stand-ins):
  `/api/health`, `/api/catalog`, promo validation (valid, expired, unknown), order creation with
  server pricing, order lookup (case-insensitive and 404), invalid item/required option/promo
  rejections, closed store 409, contact submission + 422 validation, and ImageKit auth signature
  all passed.
- Frontend: `tsc --noEmit` exits 0; `eslint .` exits 0; `next build` exits 0 with `/` and
  `/contact` prerendered plus dynamic `/order/[orderNumber]`.
- Headless Chrome end-to-end flow (Next production server + local FastAPI, SQLite test DBs):
  catalog loaded from API, Classic Cola added to cart and incremented to quantity 6, checkout with
  delivery address and `SAVE10` showed preview total Rs 1,152 (subtotal 1,080 + delivery 180 -
  discount 108), order created and redirected to `/order/FB-...`, order totals and customer
  details rendered from the FastAPI lookup, cart cleared after success, order page reloaded by URL,
  and contact form submitted with success state. 10/10 browser checks passed.

Environment-limited checks pending real credentials in an untracked `.env`:

- Live Neon Postgres migration (`alembic upgrade head`) and `seed_postgres.py`.
- Live MySQL `init_contact_mysql.py` and contact message insert.
- Live ImageKit `/api/imagekit/auth` call with real keys and `upload_images_to_imagekit.py`
  uploading local SVGs.
- Final visual/accessibility review in a real browser against live services.

Follow-up (2026-12-21): all environment-limited items were completed. Next.js dependencies were
aligned to 16.5.3 with a committed `package-lock.json`; live Neon migrations/seed/admin seed and
ImageKit uploads were verified; a local MariaDB contact database was provisioned and live
`POST /api/contact` storage was verified with cleanup; browser/accessibility checks against live
services passed. See `specs/003-admin-dashboard/plan.md` for the latest verification record.
