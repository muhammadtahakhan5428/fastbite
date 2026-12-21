# Admin Dashboard Plan: FastBite

**Branch**: `main` | **Created**: 2026-12-21 | **Depends on**: `specs/001-fast-food-ordering/spec.md` (Admin FR-041..FR-056)

## Goal

Complete the backend admin capabilities needed for the FastBite admin dashboard, verify them against
the live Neon Postgres + ImageKit configuration, push the backend, then build the protected admin
frontend.

## Approved Stack Additions

- Admin users in Neon Postgres (`admin_users`) with PBKDF2-SHA256 password hashes
- Admin bearer tokens signed with HMAC-SHA256 (`JWT_SECRET`, `JWT_EXPIRES_MINUTES`)
- Admin API under `/api/admin/*`; all routes except `/api/admin/login` require a bearer token
- Admin UI planned under `/admin` (sign-in at `/admin/login`)

## Migration Tasks

- [x] **A001** Add admin user model, migration, password hashing, bearer-token auth, admin seed
  script, and protected admin APIs for orders/status transitions, menu items, option groups/options,
  delivery areas, store open/closed, and admin catalog.
  **Verify**: backend compile/import checks pass; admin APIs accept valid input, reject invalid
  payloads/transitions, and update the public catalog/order views.
- [x] **A002** Configure the live Neon Postgres + ImageKit environment (untracked `.env`), run
  migrations, seed the catalog and admin account, upload catalog images to ImageKit, and run live
  API checks.
  **Verify**: live health/catalog/ImageKit/admin/order-status checks pass; no secrets committed.
- [x] **A003** Build the admin frontend: `/admin/login`, protected `/admin` dashboard with Live
  Orders, Menu Items, Delivery Areas, and Store Settings tabs, including loading, empty, validation,
  and request-failure states.
  **Verify**: typecheck/lint/build pass; browser E2E covers sign-in, order status update, menu item
  create/toggle/delete, delivery area edit, store toggle, sign-out, and unauthenticated redirect.
- [x] **A004** Update frontend docs and run final full-stack verification.

## Verification Record (2026-12-21)

- Local admin API smoke test (FastAPI + SQLite stand-ins): **39/39 checks passed** (auth, token
  tampering, orders list/status transitions/terminal guard, menu item/option/area CRUD, validation
  errors, public catalog reflection, store close/reopen, closed-store ordering guard).
- Live Neon Postgres: `alembic upgrade head` applied `0001_initial_schema` and `0002_admin_users`;
  `seed_postgres.py` counts 6 categories / 31 menu items / 48 groups / 137 options / 4 areas /
  5 promos / 4 reviews / 1 store; `seed_admin.py` created the configured admin account.
- Live ImageKit: `upload_images_to_imagekit.py` uploaded all catalog SVG assets; 31/31 menu items
  now use `https://ik.imagekit.io/fib/...` URLs; rerun showed 0 uploads / 0 updates.
- Live API checks (Uvicorn against Neon + ImageKit): **26/26 checks passed** (health, catalog,
  ImageKit URLs and auth signature, admin login/me/anonymous rejection, order creation with server
  pricing, all status transitions and public reflection, menu item/option/area CRUD, store toggle,
  contact endpoint clear 503 without MySQL; temporary test records cleaned up).
- Admin frontend verification (Next.js production build + local FastAPI/SQLite backend + headless
  Chrome CDP): `npm run typecheck`, `eslint .`, and `npm run build` pass with routes `/`,
  `/admin`, `/admin/login`, `/contact`, `/order/[orderNumber]`; browser E2E **43/43 checks passed**
  (unauthenticated/expired redirect and session clearing, login validation and rejection, automatic
  15s order polling with alert and tab badge, order details and status journeys including
  RECEIVED→PREPARING→OUT_FOR_DELIVERY→DELIVERED, cancel confirmation and terminal states, customer
  status page reflection, menu item create/edit/stock toggle/delete, option group/option
  create/edit/delete, delivery area create/edit/deactivate/delete, store close/open with public
  ordering guard, sign-out, focus trap/Escape focus restoration, zero browser errors).
- Admin responsive/accessibility verification at 360, 768, and 1440px: **46/46 admin checks
  passed** (no horizontal scroll on login, every dashboard tab, order details dialog, and option
  groups dialog; all interactive targets ≥44px; no browser errors).
- Storefront accessibility polish followed: fixed the 404 "Browse the menu" link to `/#menu`,
  expanded navbar/footer/contact touch targets to 44px, added focus trap/restore and Escape handling
  to the customization dialog and cart drawer via `useModalFocus`, and removed modal backdrops from
  the tab order. Storefront browser checks **27/27 passed** (load, customize focus trap/Escape/
  restore, add-to-cart and cart drawer focus, checkout back navigation, 404 link, contact form
  validation/submission/reopen against a local SQLite contact DB, home + contact responsive at
  360/768/1440px with no horizontal scroll and all targets ≥44px, zero browser errors).

Pending: `CONTACT_DATABASE_URL` (MySQL) was not provided, so live contact message storage remains
unverified until a MySQL connection URL is supplied.
