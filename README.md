# FastBite

FastBite is a full-stack fast-food ordering site:

- **Frontend:** Next.js 16.5.3 App Router, React 19, TypeScript, Tailwind CSS (`src/`)
- **Backend:** FastAPI, Pydantic v2, SQLAlchemy 2, Alembic, Uvicorn (`backend/`)
- **Primary database:** Neon Postgres for catalog, store config, delivery areas, promos, and orders
- **Contact database:** MySQL for contact messages only (`contact_messages`)
- **Images:** ImageKit signing/upload service, with local SVG assets kept as fallback

The browser only talks to FastAPI. Database URLs, ImageKit keys, and other secrets live in the
repository-root `.env` and are never committed.

## Prerequisites

- Node.js 20+ and npm
- Python 3.11+
- A Neon Postgres database URL
- A MySQL database URL (for the contact form)
- ImageKit account/keys (optional; required for `/api/imagekit/auth` and image uploads)

## 1. Configure environment variables

Copy the example file at the repository root and fill in real values:

```bash
# Windows PowerShell / cmd
copy .env.example .env

# macOS / Linux
cp .env.example .env
```

Required variables:

```dotenv
# Frontend
NEXT_PUBLIC_API_URL=http://localhost:8000

# FastAPI
APP_ENV=development
CORS_ORIGINS=http://localhost:3000

# Neon Postgres
DATABASE_URL=postgresql+psycopg://USER:PASSWORD@HOST/DB?sslmode=require

# MySQL (contact messages)
CONTACT_DATABASE_URL=mysql+pymysql://USER:PASSWORD@HOST:3306/DB

# ImageKit
IMAGEKIT_PUBLIC_KEY=
IMAGEKIT_PRIVATE_KEY=
IMAGEKIT_URL_ENDPOINT=
IMAGEKIT_FOLDER=/fastbite/food

# Admin authentication
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_MINUTES=480
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=change-me-at-least-8-chars
ADMIN_NAME=FastBite Admin
```

`NEXT_PUBLIC_API_URL` is read by Next.js; restart the dev server after changing it. The FastAPI
settings loader reads `.env` from the repository root (or the parent directory when run from
`backend/`).

The admin account is seeded from `ADMIN_EMAIL` and `ADMIN_PASSWORD`; passwords are stored as
PBKDF2-SHA256 hashes. `JWT_SECRET` signs short-lived admin bearer tokens. Generate a unique secret
for every environment and never reuse the example value.

## 2. Set up the backend

From the repository root:

```powershell
python -m venv .venv
.\.venv\Scripts\activate
pip install -r backend\requirements.txt
```

macOS/Linux equivalents:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
```

### Run Neon Postgres migrations and seed the catalog

```powershell
.\.venv\Scripts\alembic.exe -c backend\alembic.ini upgrade head
.\.venv\Scripts\python.exe backend\scripts\seed_postgres.py
```

macOS/Linux:

```bash
.venv/bin/alembic -c backend/alembic.ini upgrade head
.venv/bin/python backend/scripts/seed_postgres.py
```

`seed_postgres.py` is idempotent and loads the JSON files in `src/data/` into Postgres. It prints
the row count for each table.

### Seed the admin account

After setting `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `.env`:

```powershell
.\.venv\Scripts\python.exe backend\scripts\seed_admin.py
```

macOS/Linux:

```bash
.venv/bin/python backend/scripts/seed_admin.py
```

`seed_admin.py` is idempotent: it creates the admin user or updates the existing user's password
hash and profile from the environment.

### Create the MySQL contact table

```powershell
.\.venv\Scripts\python.exe backend\scripts\init_contact_mysql.py
```

macOS/Linux:

```bash
.venv/bin/python backend/scripts/init_contact_mysql.py
```

Local Windows development without a managed MySQL server can use a portable MariaDB instance
under `%LOCALAPPDATA%\fastbite` (database `fastbite_contact`, `my.ini` on `127.0.0.1:3306`). Start
it with:

```powershell
powershell -ExecutionPolicy Bypass -File backend\scripts\start_local_mysql.ps1
```

Then point `CONTACT_DATABASE_URL` at that local database, for example
`mysql+pymysql://fastbite:PASSWORD@127.0.0.1:3306/fastbite_contact`. Production environments should
use a managed MySQL URL instead. The helper script only starts the server; it does not store any
credentials.

### Optional: upload catalog images to ImageKit

After setting the ImageKit variables in `.env`:

```powershell
.\.venv\Scripts\python.exe backend\scripts\upload_images_to_imagekit.py
```

The script uploads each unique local food SVG, updates `menu_items.image_url` in Postgres, and
skips items already pointing at the configured ImageKit endpoint on reruns.

### Start the FastAPI server

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --app-dir backend --host 127.0.0.1 --port 8000
```

macOS/Linux:

```bash
.venv/bin/python -m uvicorn app.main:app --reload --app-dir backend --host 127.0.0.1 --port 8000
```

- API root: `http://localhost:8000/`
- Health check: `http://localhost:8000/api/health`
- OpenAPI docs: `http://localhost:8000/docs`

The health endpoint works without database credentials so you can verify the API is running.
Catalog, order, contact, and ImageKit endpoints require the matching variables in `.env`.

## 3. Start the frontend

In a separate terminal, from the repository root:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

In development, if the FastAPI API is unreachable, the menu provider falls back to the local JSON
catalog in `src/data/` and shows a retry banner. In production builds there is no fallback: the UI
shows a retryable error state instead.

## API endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | API health and integration-configured flags |
| `GET` | `/api/catalog` | Categories, menu items, option groups/options, store config, delivery areas, reviews |
| `POST` | `/api/promos/validate` | Validate a promo code against a subtotal |
| `POST` | `/api/orders` | Create an order with server-side pricing and validation |
| `GET` | `/api/orders/{order_number}` | Look up an order by its order number |
| `POST` | `/api/contact` | Store a contact message in MySQL |
| `GET` | `/api/imagekit/auth` | Return ImageKit upload auth parameters |
| `POST` | `/api/admin/login` | Sign in an admin and return a bearer token |
| `GET` | `/api/admin/me` | Return the signed-in admin profile |
| `GET` | `/api/admin/orders` | List orders (optional `status`, `limit`) |
| `GET` | `/api/admin/orders/{order_number}` | View full order details |
| `PATCH` | `/api/admin/orders/{order_number}/status` | Advance or cancel an order |
| `GET` | `/api/admin/catalog` | Full admin catalog (categories, items, options, areas, store) |
| `POST` | `/api/admin/menu-items` | Create a menu item |
| `PATCH` | `/api/admin/menu-items/{item_id}` | Edit a menu item, price, or availability |
| `DELETE` | `/api/admin/menu-items/{item_id}` | Remove a menu item from the menu |
| `POST` | `/api/admin/menu-items/{item_id}/option-groups` | Add an option group |
| `PATCH` | `/api/admin/option-groups/{group_id}` | Edit an option group |
| `DELETE` | `/api/admin/option-groups/{group_id}` | Remove an option group |
| `POST` | `/api/admin/option-groups/{group_id}/options` | Add an option |
| `PATCH` | `/api/admin/options/{option_id}` | Edit an option |
| `DELETE` | `/api/admin/options/{option_id}` | Remove an option |
| `GET` | `/api/admin/delivery-areas` | List delivery areas |
| `POST` | `/api/admin/delivery-areas` | Create a delivery area |
| `PATCH` | `/api/admin/delivery-areas/{area_id}` | Edit or activate/deactivate an area |
| `DELETE` | `/api/admin/delivery-areas/{area_id}` | Delete a delivery area |
| `GET` | `/api/admin/store` | Read store settings |
| `PATCH` | `/api/admin/store` | Toggle the store open/closed |

All `/api/admin/*` routes except `/api/admin/login` require
`Authorization: Bearer <access_token>`.

## Frontend routes

- `/` — hero, category-filtered menu, customization modal, cart drawer, checkout
- `/order/[orderNumber]` — order confirmation and status page
- `/contact` — contact form backed by MySQL
- `/admin/login` — admin sign-in form
- `/admin` — protected admin dashboard (redirects unauthenticated/expired sessions to sign-in)

## Admin dashboard

Open `http://localhost:3000/admin` while the FastAPI server is running. Sign in with the admin
email and password configured by `seed_admin.py`. The admin area is server-rendered metadata plus a
client dashboard with four tabs:

- **Live Orders** — polls every 15 seconds, shows a visible alert and tab badge for newly arrived
  orders, opens full order details, and offers only valid status transitions (cancel is available
  only while an order is Received or Preparing; Delivered and Cancelled are terminal).
- **Menu Items** — create, edit, remove items, toggle In Stock / Out of Stock, and manage option
  groups/options (required flag, single/multiple selection, labels, non-negative price modifiers).
- **Delivery Areas** — add, edit, activate/deactivate, or remove delivery areas with non-negative
  fees.
- **Store Settings** — open or close the store and review read-only branch details.

The admin session is kept in browser `localStorage` under `fastbite.admin.session` (bearer token,
expiry, and profile only; never the password). The dashboard validates the token with
`/api/admin/me` before loading admin data, clears the session and redirects to `/admin/login` on
expiry or 401 responses, and signs out to `/admin/login?signedout=1`. The customer storefront lives
under `src/app/(site)/` with its own layout so it remains isolated from admin chrome and state.

## Verification

```bash
# Frontend
npm run typecheck
npm run build
npm run lint

# Backend
python -m compileall backend
```

There is no automated test runner configured yet. Verify flows manually against the API using
`/docs`, or run the API against a local test database as described in
`specs/002-fullstack-migration/plan.md`. The admin dashboard was verified end-to-end with a local
FastAPI/SQLite backend and headless Chrome; see `specs/003-admin-dashboard/plan.md` for the
verification record. Live Neon Postgres, ImageKit, and the local MariaDB contact database were
also verified against the running FastAPI server, and the frontend was rechecked with Next.js
16.5.3 (`package-lock.json` is committed for reproducible installs).

## Security notes

- Never commit `.env`, `.env.local`, database URLs, or ImageKit keys. `.gitignore` excludes env
  files, `.venv/`, `__pycache__/`, build output, and `node_modules/`.
- Commit only `.env.example` with placeholder values.
- Rotate any credential that is accidentally exposed.
