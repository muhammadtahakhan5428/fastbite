# Implementation Plan: FastBite Online Ordering Website (Phase 1 Customer Storefront)

> **Superseded for runtime work**: The owner approved a full-stack migration to FastAPI + Neon
> Postgres + ImageKit + MySQL contact storage. Use
> [`specs/002-fullstack-migration/plan.md`](../002-fullstack-migration/plan.md) for the current
> architecture, setup commands, and task list. This file remains the historical Phase 1 plan.

**Branch**: `001-fast-food-ordering` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-fast-food-ordering/spec.md`

**Note**: This template is filled in by the `/sp.plan` command. See
`.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Build the customer-facing FastBite ordering storefront as a single Next.js (App Router) +
TypeScript + Tailwind CSS application with no backend: static JSON catalog data in `src/data`,
a React Context + `useReducer` cart with versioned `localStorage` persistence, pure pricing/promo
logic in `src/lib`, and a client-side order store so order confirmation/status pages work without
a server database. Delivers Home, Menu (sticky category tabs + search), Deals, Cart drawer,
single-page guest Checkout (Delivery/Pickup, area-based fee, COD), Contact, and Order
Confirmation/Status routes. **Phase 1 contains no database, no authentication/login, no payment
gateway, no admin dashboard, no multi-branch logic, and no GPS tracking** (see Phase 1 Exclusions).

## Technical Context

**Language/Version**: TypeScript 5.x (`strict`), Node.js 20+ (verified on v25.9.0 locally), npm 11.x
**Primary Dependencies**: Next.js 16 (App Router, React 19), Tailwind CSS 4 (`@theme` tokens),
Next.js built-in `next/image` and `next/font`, ESLint via the framework's default config. No
state library, no component/UI kit, no validation library, no database client/ORM, no auth
library, no payment SDK, no test framework added in Phase 1.
**Storage**: Browser `localStorage` only — versioned keys for cart (`fastbite:cart:v1`), checkout
selections (`fastbite:checkout:v1`), and local order records (`fastbite:orders:v1`). All catalog,
promo, review, and store configuration data lives **only** in `src/data/*.json` and is read
**only** through `src/data/index.ts`; all shared interfaces live **only** in `src/types/*.ts`.
No database, ORM, migrations, server-side storage, external API, or backend service exists.
**Testing**: No test runner added (dependency constraint — Principle I). Verification gates are
`tsc --noEmit`, ESLint, `next build`, and the manual quickstart checks mapped to spec VC items.
Automated unit tests are proposed only if the owner approves adding a test dependency later.
**Target Platform**: Modern evergreen browsers (mobile Safari/Chrome, desktop), mobile-first 360px+;
runs as a standard Next.js Node app (SSR/SSG).
**Project Type**: Single web application (Next.js `src/` layout, frontend only).
**Performance Goals**: Home usable in ≤3s on 4G mobile; LCP ≤2.5s; CLS ≤0.1; hero image priority
only, all other food images lazy-loaded with explicit dimensions; cart logic isolated to client
components to keep server-rendered pages light.
**Constraints**: Approved stack only; **no database, no authentication/login, no payment gateway,
no admin dashboard, no multi-branch, no GPS**; cart and orders persist per device in `localStorage`;
WCAG 2.1 AA contrast; 44×44px mobile targets; no tax/tips; COD only (no payment step at checkout);
single store-configured currency; promo codes are preconfigured JSON (single code, no stacking).
**Scale/Scope**: Single branch; 7 routes (`/`, `/menu`, `/deals`, `/checkout`, `/contact`,
`/order/[id]`, not-found); ~30–40 mock menu items across 6 categories; customer storefront only.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Mark each gate PASS, FAIL, or N/A (with reason). Any FAIL must be justified in Complexity
Tracking or the plan is rejected.

- [x] **I. Approved Stack & Simplicity**: PASS — stack is exactly Next.js App Router + TypeScript +
      Tailwind CSS + Context/hooks + static JSON as requested. ESLint is the framework default
      required by Principle III; no other dependency added. No database, auth, or payment
      dependency is present. Test runner intentionally not added.
- [x] **II. Modular Architecture**: PASS — routes in `src/app` are thin compositions; UI in
      `src/components/*`; state in `src/context`/`src/hooks`; pure business logic (pricing, promo,
      validation, order status, storage) in `src/lib`; **all data in `src/data`**; **all types in
      `src/types`**. No business logic in page files.
- [x] **III. Code Quality**: PASS — strict TypeScript (no `any`), small single-purpose modules,
      named exports, dead code removed, ESLint + format gates in quickstart.
- [x] **IV. Error Handling & Resilience**: PASS — every flow defines loading, empty, invalid-input,
      and failure states (corrupt localStorage, missing image, unknown order id, failed promo,
      unavailable item, closed store, bad form input); no silent errors.
- [x] **V. UI/UX Standards**: PASS — mobile-first Tailwind breakpoints, design tokens via `@theme`,
      WCAG 2.1 AA color pairs, 44px targets, keyboard-accessible native `<dialog>` modal/drawer.
- [x] **VI. Scope Discipline**: PASS — source tree contains only Phase 1 storefront paths; no
      database/ORM, auth/login, payment, admin, GPS, or multi-branch files. Exclusions are recorded
      below.
- [x] **VII. Verification First**: PASS — quickstart lists exact commands and manual checks mapped
      to VC-001..VC-015, each covering happy path plus an edge/failure case.

**Post-Phase 1 re-check**: PASS — design artifacts (research, data model, contracts, quickstart)
introduce no new dependencies or out-of-scope modules; the only deviations are the explicit Phase 1
scope decisions recorded in Complexity Tracking.

## Phase 1 Exclusions (Hard Boundaries)

The following MUST NOT be scaffolded, configured, or implemented in Phase 1:

- **Database**: no database, ORM, schema, migrations, server-side storage, external API, or
  backend service. Catalog/config data is static JSON in `src/data`; cart and orders persist in
  `localStorage`.
- **Authentication**: no login, sign-up, sessions, password handling, protected routes, or admin
  sign-in.
- **Payment gateway**: no online payment provider, SDK, or checkout payment step. Cash on Delivery
  is the only payment method and requires no payment integration.
- **Admin dashboard**: no admin UI or order/menu/area/store management screens. Catalog and store
  state are edited directly in `src/data/*.json`.
- **Other out-of-scope**: multi-branch logic, live GPS rider tracking, customer accounts,
  loyalty/wallet features.

Consequences for Phase 1 behavior: an order's status remains `RECEIVED` (the pure transition engine
in `src/lib/order-status.ts` exists for future use but has no UI trigger); store open/closed comes
from `src/data/store.json` (`isOpen`), so the closed banner and disabled Place Order remain
verifiable; unavailable items come from `menu-items.json`; only `isActive` delivery areas appear in
checkout.

Customer requirements (spec stories 1–5, 9–10; FR-001..FR-040, FR-059..FR-066) are in scope. Spec
admin requirements (FR-041..FR-058) are not part of Phase 1.

## Project Structure

### Documentation (this feature)

```text
specs/001-fast-food-ordering/
├── plan.md              # This file (/sp.plan command output)
├── research.md          # Phase 0 output (/sp.plan command)
├── data-model.md        # Phase 1 output (/sp.plan command)
├── quickstart.md        # Phase 1 output (/sp.plan command)
├── contracts/           # Phase 1 output (/sp.plan command)
│   ├── README.md
│   ├── cart-service.md
│   ├── order-storage.md
│   └── data-catalog.md
├── checklists/
│   └── requirements.md
├── spec.md
└── tasks.md             # Phase 2 output (/sp.tasks command - NOT created by /sp.plan)
```

### Source Code (repository root)

```text
public/
├── images/
│   ├── food/                     # WebP food images (placeholder assets in Phase 1)
│   └── placeholder.svg           # Fallback asset for missing images
src/
├── app/
│   ├── layout.tsx                # Root layout: fonts, CartProvider, Header, CartDrawer, Footer
│   ├── globals.css               # Tailwind import + @theme design tokens
│   ├── page.tsx                  # Home /
│   ├── menu/page.tsx             # Menu /menu
│   ├── deals/page.tsx            # Deals /deals
│   ├── checkout/page.tsx         # Cart & Checkout /checkout
│   ├── contact/page.tsx          # About & Contact /contact
│   ├── order/[id]/page.tsx       # Order Confirmation & Status /order/[id]
│   └── not-found.tsx
├── components/
│   ├── layout/
│   │   ├── Header.tsx            # Sticky nav, Order Now CTA, cart trigger
│   │   └── Footer.tsx
│   ├── menu/
│   │   ├── CategoryNav.tsx       # Sticky horizontal category tabs
│   │   ├── SearchBar.tsx
│   │   ├── MenuItemCard.tsx
│   │   ├── MenuGrid.tsx
│   │   ├── CustomizeDialog.tsx   # Item customization modal (native <dialog>)
│   │   ├── OptionGroupField.tsx
│   │   └── DealsGrid.tsx
│   ├── cart/
│   │   ├── CartDrawer.tsx        # Slide-over cart (native <dialog>)
│   │   ├── CartLineItem.tsx
│   │   ├── CartSummary.tsx
│   │   └── PromoCodeForm.tsx
│   ├── checkout/
│   │   ├── CheckoutForm.tsx
│   │   ├── OrderTypeToggle.tsx
│   │   ├── DeliveryAreaSelect.tsx
│   │   └── OrderSummary.tsx
│   ├── order/
│   │   ├── OrderStatusTracker.tsx
│   │   └── OrderDetails.tsx
│   ├── contact/
│   │   ├── ContactInfo.tsx
│   │   └── MapEmbed.tsx
│   └── ui/
│       ├── Button.tsx
│       ├── Badge.tsx
│       ├── QuantityStepper.tsx
│       ├── Price.tsx
│       ├── EmptyState.tsx
│       ├── ErrorState.tsx
│       ├── LoadingSkeleton.tsx
│       └── ImageWithFallback.tsx
├── context/
│   ├── CartProvider.tsx          # Cart context provider (client)
│   └── cartReducer.ts            # Pure reducer + action types
├── hooks/
│   ├── useCart.ts                # Typed cart hook (throws outside provider)
│   └── useLocalStorageState.ts   # Hydration-safe persistence helper
├── lib/
│   ├── pricing.ts                # Pure pricing + totals functions
│   ├── promo.ts                  # Pure promo code validation/discount
│   ├── validation.ts             # Pure checkout/order-field validators
│   ├── order-status.ts           # Pure transition engine + step labels
│   ├── order-storage.ts          # Read/write local order records
│   ├── order-id.ts               # Readable unique order number generator
│   ├── storage.ts                # Safe localStorage wrapper (SSR/corruption safe)
│   ├── format.ts                 # Currency/phone/time formatting
│   └── cn.ts                     # Class-name merge helper (no extra dependency)
├── data/
│   ├── categories.json
│   ├── menu-items.json
│   ├── option-groups.json
│   ├── options.json
│   ├── delivery-areas.json
│   ├── promo-codes.json
│   ├── reviews.json
│   ├── store.json
│   └── index.ts                  # Typed loader/query functions over the JSON
└── types/
    ├── menu.ts                   # Category, MenuItem, ItemOptionGroup, ItemOption, PromoCode
    ├── cart.ts                   # PersistedCart, CartLine, CartState, SelectedOption, CartAction
    ├── order.ts                  # Order, OrderItem, OrderStatus, DeliveryArea, StoreConfig
    └── index.ts
```

**Structure Decision**: Single Next.js application rooted at the repository root using the
required `src/` directory layout. Client/server boundary: pages and static sections are Server
Components; interactive leaves (`CartDrawer`, `CustomizeDialog`, `CheckoutForm`, menu search/tabs,
`OrderStatusTracker`, order page reader) are `"use client"`. Layer rules: `app/` composes only;
`components/` renders UI and delegates calculations to `lib/`; `context/`+`hooks/` own cart state
and its `localStorage` persistence; `lib/` holds dependency-free pure functions; **`data/` is the
only place catalog/config data lives** (all `*.json` files plus the single typed loader
`src/data/index.ts`, which is the only module allowed to import JSON); **`types/` is the only place
shared TypeScript interfaces live** (no shared interfaces or exported types in pages, components,
or data files; local component props may stay inline but must import shared types).
`src/lib/` is added to the requested structure to satisfy the constitution's separation-of-concerns
rule (business logic must not live in page or component files).

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

No constitution violations. Two Phase-1 scope tradeoffs are recorded for transparency:

| Tradeoff | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Client-side order persistence in `localStorage` (no database/API) | Phase 1 forbids a database/backend; confirmation and `/order/[id]` still need the placed order after navigation/refresh | In-memory React state loses the order on refresh; a server route with process memory is non-durable/unreliable and still a server data layer (out of scope) |
| Read-only store status (`store.json`) and seeded delivery areas instead of runtime management screens | Phase 1 has no admin UI; FR-031 (closed banner + disabled ordering) and active-area filtering still must exist | Omitting store status would drop FR-031 and its verification path; hardcoding "open" would make the behavior untestable — config-driven state keeps it verifiable by editing one JSON flag |
