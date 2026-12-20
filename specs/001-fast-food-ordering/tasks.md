---
description: "Task list for FastBite Phase 1 customer storefront"
---

# Tasks: FastBite Online Ordering Website (Phase 1 Customer Storefront)

> **Superseded for runtime work**: The owner approved a full-stack migration to FastAPI + Neon
> Postgres + ImageKit + MySQL contact storage. Use
> [`specs/002-fullstack-migration/plan.md`](../002-fullstack-migration/plan.md) and its task list
> for new implementation work. This file remains the historical Phase 1 static-prototype plan.

**Input**: Design documents from `/specs/001-fast-food-ordering/`
**Prerequisites**: [plan.md](./plan.md) (required), [spec.md](./spec.md) (required), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: No automated test tasks are generated. Phase 1 has no test runner (no test dependency
approved — plan.md, Constitution Principle I). Each user story ends with a manual verification task
that records the checks and observed results.

**Verification**: Verification is NOT optional (Constitution Principle VII). Every task below ends
with a concrete `Verify:` step, and every user story phase ends with a verification task mapped to
the spec/quickstart checks.

**Scope guard (hard boundaries)**: No database/ORM, authentication/login, payment gateway, or admin
code may be created in any task. Catalog data lives only in `src/data/*.json` and is imported only by
`src/data/index.ts`; shared interfaces live only in `src/types/*.ts`; cart/order persistence uses
`localStorage` only. Stories US6–US8 (admin) are excluded from this task list.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4, US5, US9, US10)
- Every task names its exact file path(s) and a `Verify:` step

## Path Conventions

Single Next.js project at repository root: `src/app`, `src/components`, `src/context`, `src/hooks`,
`src/lib`, `src/data`, `src/types`, `public/images`. Aliases use `@/*` → `src/*`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and shell only; no business logic yet.

- [ ] T001 Scaffold Next.js with TypeScript, Tailwind CSS, ESLint, App Router, and `src/` in `package.json`, `next.config.ts`, `tsconfig.json`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `eslint.config.mjs`, `postcss.config.mjs`, `.gitignore`; approved stack only (no DB/auth/payment/state/UI-kit/test packages). Verify: `npm run dev` serves `http://localhost:3000` and `package.json` lists only approved dependencies.
- [ ] T002 [P] Enable strict TypeScript in `tsconfig.json` (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `noEmit`, `paths: { "@/*": ["./src/*"] }`). Verify: `npx tsc --noEmit` exits 0.
- [ ] T003 [P] Add npm scripts `dev`, `build`, `start`, `lint` (eslint .), `typecheck` (tsc --noEmit) in `package.json`. Verify: `npm run lint` and `npm run typecheck` both exit 0.
- [ ] T004 [P] Define design tokens and base styles in `src/app/globals.css` with Tailwind v4 `@theme` (background, surface, text, muted, border, accent, accent-foreground, success, warning, danger, radius, shadow, container, z-index, hero scrim); no raw hex in components later. Verify: `npm run dev` renders tokenized colors and the accent/white pairs are documented for T071 contrast checks.
- [ ] T005 Build the root layout with `next/font`, FastBite metadata, and the body shell in `src/app/layout.tsx`; leave provider mounting for T032. Verify: `npm run dev` shows the chosen font and correct document title.
- [ ] T006 [P] Create the custom 404 page in `src/app/not-found.tsx` with a message and a link to `/menu`. Verify: `/does-not-exist` shows the custom page, not the default 404.
- [ ] T007 [P] Add `public/images/placeholder.svg` and at least three local food assets under `public/images/food/` (SVG placeholders acceptable; swap to WebP later without code changes). Verify: each asset loads directly in the browser at its path.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Types, static data, pure business logic, cart state, and shared UI that ALL stories depend on.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### Shared types (only in `src/types/`)

- [ ] T008 Create `src/types/menu.ts` with `Category`, `MenuItem`, `ItemOptionGroup`, `ItemOption`, `PromoCode` exactly as in `data-model.md` §1. Verify: `npm run typecheck` passes and the file has no runtime code.
- [ ] T009 [P] Create `src/types/cart.ts` with `OrderType`, `SelectedOption`, `PersistedCart`, `PersistedCartLine`, `CartLine`, `CartState`, `CartAction` per `data-model.md` §2. Verify: `npm run typecheck` passes.
- [ ] T010 [P] Create `src/types/order.ts` (`Order`, `OrderItem`, `OrderStatus`, `DeliveryArea`, `StoreConfig`, `Review`) and re-export all shared types from `src/types/index.ts`. Verify: `npm run typecheck` passes and `@/types` resolves every interface.

### Static catalog data (only in `src/data/`)

- [ ] T011 [P] Seed `src/data/categories.json` with six categories (Burgers, Pizzas, Sides, Deals, Drinks, Desserts), unique `id`/`slug`, and `sortOrder` 0–5. Verify: `node -e "JSON.parse(require('fs').readFileSync('src/data/categories.json','utf8'))"` exits 0 with six unique records.
- [ ] T012 [P] Seed `src/data/menu-items.json` with 24+ items across all categories, including 3+ `isAvailable:false`, 4+ `isFeatured:true`, 4+ `isDeal:true`, unique ids, valid `categoryId`, integer `basePrice`, and `imageUrl` under `/images/food/`. Verify: JSON parses, every `categoryId` exists in `categories.json`, and the flag counts match.
- [ ] T013 [P] Seed `src/data/option-groups.json` and `src/data/options.json` with required single-select `Size`, single-select `Spice Level`/`Flavor`, and optional multi-select `Add-ons`, including integer modifiers and at least one zero modifier. Verify: JSON parses, every `menuItemId`/`groupId` resolves, and every required group has options.
- [ ] T014 [P] Seed `src/data/delivery-areas.json` (4+ areas: 3 active with varied fees, 1 inactive) and `src/data/promo-codes.json` (valid percent, valid fixed, expired, inactive/minimum-order cases) per `data-model.md` §1. Verify: JSON parses, fees are integers ≥ 0, and promo type/value rules hold.
- [ ] T015 [P] Seed `src/data/reviews.json` (3+ reviews) and `src/data/store.json` (`isOpen:true`, currency config, 30/45 minute estimate, branch address, phone, WhatsApp digits, hours, map embed URL). Verify: JSON parses and `store.json` has every `StoreConfig` field.
- [ ] T016 Create `src/data/index.ts` as the ONLY module importing JSON, exporting every query function from `contracts/data-catalog.md` plus development-only referential assertions. Verify: `npm run typecheck` passes, `npm run dev` logs no `[data]` errors, and a temporarily broken `categoryId` produces a clear `[data]` error before reverting.
- [ ] T017 [P] Implement `src/lib/format.ts` (`formatMoney`, `formatPhone`, `formatTimeRange`) and `src/lib/cn.ts` (dependency-free class join) using `store.json` currency config. Verify: `npm run typecheck` passes and money output matches the configured currency in T033.

### Pure business logic (only in `src/lib/`)

- [ ] T018 Implement `src/lib/pricing.ts` with `computeUnitPrice`, `computeLineTotal`, `computeSubtotal`, `computeDeliveryFee`, `computeGrandTotal` per `contracts/cart-service.md`. Verify: `npm run typecheck` passes and T049 shows `(base + modifiers) × quantity`, pickup fee 0, and total ≥ 0.
- [ ] T019 [P] Implement `src/lib/promo.ts` with `validatePromoCode`, typed rejection reasons (unknown, inactive, expired, minimum not met, invalid config), percent rounding, and subtotal capping. Verify: `npm run typecheck` passes and T050 shows the correct rejection messages.
- [ ] T020 [P] Implement `src/lib/validation.ts` with pure validators for name, phone (`^\d{10,15}$`), order type, delivery area, address (delivery only), notes, special instructions, and quantity returning field-keyed errors. Verify: `npm run typecheck` passes and T057 error states match these rules.
- [ ] T021 [P] Implement `src/lib/storage.ts` (`readJson`, `writeJson`, `removeKey`, `StorageResult`) that never throws, is SSR-safe, and maps unavailable/quota/parse failures to typed results. Verify: `npm run typecheck` passes and a corrupted `fastbite:cart:v1` does not crash the app in T052.
- [ ] T022 Implement `src/hooks/useLocalStorageState.ts` with hydration-safe reads (empty first render, load in `useEffect`, persist only after hydration). Verify: `npm run typecheck` passes and T052 shows no hydration warnings.
- [ ] T023 Implement `src/lib/order-id.ts` with `generateOrderNumber` (`FB-YYMMDD-XXXX`, unambiguous alphabet, collision retry) per `contracts/order-storage.md`. Verify: `npm run typecheck` passes and two ids generated in T058 differ.
- [ ] T024 [P] Implement `src/lib/order-status.ts` with `ORDER_STEPS`, `canTransition`, `transitionOrder`, `getStatusSteps` (pickup → "Ready for Pickup"), and `getCurrentStepIndex` (-1 for cancelled). Verify: `npm run typecheck` passes and T062 renders the expected labels.
- [ ] T025 Implement `src/lib/order-storage.ts` with `loadOrders`, `loadOrder`, `createOrder`, `nextOrderNumber`, and `CreateOrderResult`, persisting to `fastbite:orders:v1` with typed storage failures. Verify: `npm run typecheck` passes and T058 creates exactly one record under the generated number.

### Cart state (Context + reducer + localStorage)

- [ ] T026 Implement `src/context/cartReducer.ts` with the `CartAction` union and pure reducer (hydrate, add/merge, quantity 1–99, remove, clear, promo, order type, area) per `contracts/cart-service.md`. Verify: `npm run typecheck` passes and behavior is observed in T048/T049.
- [ ] T027 Implement `src/context/CartProvider.tsx` with `useReducer` + `useLocalStorageState`, exposing `CartContextValue` (derived subtotal, delivery fee, discount, total, count) and persisting `fastbite:cart:v1`/`fastbite:checkout:v1`. Verify: `npm run typecheck` passes, no hydration warnings, and the cart survives reload in T052.
- [ ] T028 [P] Implement `src/hooks/useCart.ts` with a descriptive throw outside the provider. Verify: `npm run typecheck` passes and T033+ consumes it without errors.

### Shared UI primitives

- [ ] T029 [P] Create `src/components/ui/Button.tsx`, `src/components/ui/Badge.tsx`, and `src/components/ui/Price.tsx` using tokens only, with accessible focus styles and aria props. Verify: `npm run lint`/`typecheck` pass and T033 shows visible focus states.
- [ ] T030 [P] Create `src/components/ui/EmptyState.tsx`, `src/components/ui/ErrorState.tsx`, and `src/components/ui/LoadingSkeleton.tsx` with consistent copy/actions. Verify: `npm run typecheck` passes and T039 uses the empty state.
- [ ] T031 [P] Create `src/components/ui/ImageWithFallback.tsx` (next/image wrapper falling back to `/images/placeholder.svg`) and `src/components/ui/QuantityStepper.tsx` (44×44px controls, aria-labels). Verify: `npm run typecheck` passes, T045 shows the fallback, and T048 stepper is keyboard usable.

### Global shell

- [ ] T032 Create `src/components/layout/Header.tsx` (sticky nav, "Order Now" CTA, cart trigger/count) and `src/components/layout/Footer.tsx`, then mount `CartProvider`, Header, and Footer in `src/app/layout.tsx`. Verify: every route shows header/footer, the CTA opens `/menu`, and `npm run typecheck` passes.

**Checkpoint**: Foundation ready — user stories can start.

---

## Phase 3: User Story 1 - Browse Menu and Discover Items (Priority: P1) 🎯

**Goal**: Home discovery (hero deal, category shortcuts, trending, reviews, delivery notice) and a browsable/searchable menu with sticky category tabs.

**Independent Test**: Load `/` and `/menu`, switch categories, search, and confirm cards show image, name, description, price, and availability.

- [ ] T033 [US1] Build the home hero in `src/components/home/HeroSection.tsx` and render it from `src/app/page.tsx` using the first featured deal, with the "Order Now" CTA and a dark scrim behind white text. Verify: `/` shows the deal hero, the CTA opens `/menu`, and hero text is legible.
- [ ] T034 [P] [US1] Build `src/components/home/CategoryShortcuts.tsx` from `getCategories()` linking to `/menu?category=<slug>` with an empty fallback. Verify: six shortcuts render and each opens the menu with that category selected.
- [ ] T035 [P] [US1] Build `src/components/home/ReviewsSection.tsx` and `src/components/home/DeliveryNotice.tsx` from `getReviews()`/`getStoreConfig()`, then compose the home page in `src/app/page.tsx` including the Trending grid. Verify: reviews and the 30–45 min notice render and featured items appear in Trending.
- [ ] T036 [US1] Build `src/components/menu/MenuItemCard.tsx` (image, name, description, formatted base price, availability badge, Add/Customize) and `src/components/menu/MenuGrid.tsx` (responsive grid + empty state). Verify: all items render and unavailable items show "Out of Stock" with no add action.
- [ ] T037 [US1] Build `src/app/menu/page.tsx` as a thin composition reading data via `src/data/index.ts` and owning `activeCategory` (from `?category=`) plus `query` filter state. Verify: `/menu` lists all items, `?category=burgers` preselects Burgers, and filtering is instant.
- [ ] T038 [P] [US1] Build `src/components/menu/CategoryNav.tsx` as a sticky, horizontally scrollable tab bar with `aria-current` and 44px targets. Verify: the bar stays visible while scrolling, tab selection filters items, and keyboard tabbing works.
- [ ] T039 [P] [US1] Build `src/components/menu/SearchBar.tsx` (labelled input, clear action) wired to case-insensitive name/description filtering with `EmptyState` for no matches and empty categories. Verify: a real search filters correctly, nonsense shows a reset-able "No items match", and clearing restores all items.
- [ ] T040 [US1] Verify US1 per quickstart VC-001 and VC-002 against `src/app/page.tsx`, `src/app/menu/page.tsx`, and `src/components/menu/**`, recording PASS/FAIL notes in this file. Verify: both checks pass with no console errors.

**Checkpoint**: Menu browsing works independently.

---

## Phase 4: User Story 2 - Customize and Add an Item to Cart (Priority: P1)

**Goal**: Customization dialog with size/flavor/spice/add-ons, live pricing, special instructions, and add-to-cart.

**Independent Test**: Open a customizable item, select options, verify the computed total, add it, and confirm the cart line carries the options and instructions.

- [ ] T041 [US2] Build `src/components/menu/CustomizeDialog.tsx` on native `<dialog>` with `showModal()`/`close()`, backdrop click, Escape, focus return, and `aria-labelledby`; open it from `MenuItemCard`. Verify: the dialog opens modally, traps focus, closes on Escape/backdrop, and returns focus to the trigger.
- [ ] T042 [US2] Build `src/components/menu/OptionGroupField.tsx` with radios for `allowMultiple:false` and checkboxes for `true`, enforcing `isRequired` and showing modifiers. Verify: required groups block Add until selected, multi-select keeps choices, and single-select replaces the previous choice.
- [ ] T043 [US2] Add live pricing and quantity to `src/components/menu/CustomizeDialog.tsx` via `computeUnitPrice`/`computeLineTotal` and disable Add for unavailable items. Verify: option/quantity changes update the total immediately and match the pricing formula.
- [ ] T044 [US2] Add the 200-character special-instructions field with counter to `src/components/menu/CustomizeDialog.tsx` and wire "Add to Cart" to `useCart().addItem`, closing the dialog and opening `src/components/cart/CartDrawer.tsx`. Verify: the cart line shows options/instructions, identical configurations merge, and different ones stay separate.
- [ ] T045 [P] [US2] Harden image fallback and out-of-stock behavior in `src/components/menu/MenuItemCard.tsx` and `src/components/ui/ImageWithFallback.tsx`. Verify: a broken `imageUrl` renders the placeholder and unavailable items cannot open the dialog or be added.
- [ ] T046 [US2] Verify US2 per quickstart VC-003 against `src/components/menu/CustomizeDialog.tsx` and `src/components/menu/OptionGroupField.tsx`, including keyboard-only use and price math, recording PASS/FAIL notes. Verify: the check passes with no console errors.

**Checkpoint**: Items can be customized and added to the cart.

---

## Phase 5: User Story 3 - Manage Cart with Live Totals and Promo Codes (Priority: P1)

**Goal**: Slide-over cart with quantity/remove/clear, live totals, promo validation, and persistence across reloads.

**Independent Test**: Add items, change quantities, remove/clear, apply valid and invalid codes, reload, and confirm contents/totals are preserved.

- [ ] T047 [US3] Build `src/components/cart/CartDrawer.tsx` as a native `<dialog>` slide-over opened by the Header trigger with a live count badge from `useCart().cartCount`. Verify: it opens from every page with the correct count, closes on Escape/backdrop, and is keyboard accessible.
- [ ] T048 [US3] Build `src/components/cart/CartLineItem.tsx` with `QuantityStepper`, remove, and clear actions wired to the cart context. Verify: quantity clamps at 1–99, removal updates the list, clear empties the cart, and totals update immediately.
- [ ] T049 [US3] Build `src/components/cart/CartSummary.tsx` with subtotal, delivery fee (delivery/area only), discount, and grand total from `useCart()`. Verify: totals match `(base + modifiers) × qty`, pickup/no-area shows fee 0, discount ≤ subtotal, and there is no tax line.
- [ ] T050 [US3] Build `src/components/cart/PromoCodeForm.tsx` to apply/remove codes via `useCart().applyPromo` with typed rejection messages from `src/lib/promo.ts`. Verify: valid codes discount the total and unknown/expired/inactive codes show a message with totals unchanged.
- [ ] T051 [P] [US3] Add the cart empty state (link to `/menu`) and unavailable-line notice with remove action in `src/components/cart/CartDrawer.tsx`/`CartLineItem.tsx`. Verify: an empty cart shows the empty state and an unavailable line is flagged, excluded from totals, and blocks checkout.
- [ ] T052 [US3] Wire persistence/hydration safety in `src/context/CartProvider.tsx`: write `fastbite:cart:v1`/`fastbite:checkout:v1` only after hydration; corrupt/unknown-version storage resets to an empty cart without crashing or console errors. Verify: the cart survives reload and corrupting the key still renders a working empty cart.
- [ ] T053 [US3] Verify US3 per quickstart VC-004 (merge/remove/quantity/promo/persistence) against `src/context/CartProvider.tsx`, `src/components/cart/CartDrawer.tsx`, and `src/components/cart/CartSummary.tsx`, recording PASS/FAIL notes and confirming no hydration warnings. Verify: the check passes and reload preserves exact contents/totals.

**Checkpoint**: Cart is fully functional and persistent.

---

## Phase 6: User Story 4 - Guest Checkout with Delivery or Pickup (Priority: P1)

**Goal**: Single-page guest checkout with Delivery/Pickup, area-based fee, validation, COD, closed-store guard, and order creation.

**Independent Test**: Complete checkout for delivery and pickup, verify validation, fees, closed-store blocking, and order creation.

- [ ] T054 [US4] Build `src/app/checkout/page.tsx` as a thin composition with `src/components/checkout/OrderSummary.tsx` (items, subtotal, fee, discount, total) and the form area, stacked on mobile and split on desktop. Verify: `/checkout` renders the summary/form with no horizontal scroll at 360px.
- [ ] T055 [US4] Build `src/components/checkout/OrderTypeToggle.tsx` (Delivery/Self-Pickup) wired to `setOrderType`; pickup hides/disables area and address and forces fee 0. Verify: toggling updates fields/totals and pickup requires no address or area.
- [ ] T056 [US4] Build `src/components/checkout/DeliveryAreaSelect.tsx` listing only active areas via `getDeliveryAreas({ activeOnly: true })` and setting the fee via `setDeliveryArea`. Verify: the inactive area is absent and changing areas updates the fee and grand total.
- [ ] T057 [US4] Build `src/components/checkout/CheckoutForm.tsx` with name, phone, order type, area/address (delivery), and notes; run `src/lib/validation.ts` on submit, show field errors, preserve input, and block invalid submission. Verify: blank name, letter phone, 9-digit phone, and missing delivery address each show errors and create no order.
- [ ] T058 [US4] Implement order placement in `src/components/checkout/CheckoutForm.tsx`: revalidate, build the snapshot via `createOrder` in `src/lib/order-storage.ts`, guard duplicate submits, persist before clearing the cart, redirect to `/order/[orderNumber]`, and keep the cart with a retryable message on failure. Verify: one record per submit, cart clears only on success, and a simulated storage failure keeps the cart.
- [ ] T059 [P] [US4] Add closed-store and empty-cart guards: read `getStoreConfig().isOpen` for a public banner and disabled "Place Order" in `src/components/layout/Header.tsx` and `src/app/checkout/page.tsx`; block the form when the cart is empty/unavailable. Verify: `"isOpen": false` shows the banner and blocks ordering, and restoring `true` re-enables it.
- [ ] T060 [US4] Verify US4 per quickstart VC-005, VC-006, VC-007, and VC-008 against `src/components/checkout/CheckoutForm.tsx` and `src/app/checkout/page.tsx`, recording PASS/FAIL notes and confirming the `FB-YYMMDD-XXXX` order number format. Verify: all four checks pass with no console errors.

**Checkpoint**: A customer can place an order end-to-end.

---

## Phase 7: User Story 5 - View Order Confirmation and Track Status (Priority: P1)

**Goal**: Order confirmation/status page with snapshot details, estimated time, and a visual 4-step tracker (pickup label + cancelled state).

**Independent Test**: Place an order, open `/order/[id]`, refresh, and verify details, totals, estimated time, and tracker rendering.

- [ ] T061 [US5] Build `src/app/order/[id]/page.tsx` as a thin client reader using `loadOrder` from `src/lib/order-storage.ts` with loading, found, and "Order not found" states linking to `/menu`. Verify: a valid id shows the order, an unknown/malformed id shows the friendly state, and refresh preserves the view.
- [ ] T062 [US5] Build `src/components/order/OrderStatusTracker.tsx` using `getStatusSteps`/`getCurrentStepIndex` with 4 text+shape steps, "Ready for Pickup" for pickup, and a prominent cancelled state. Verify: each stored status highlights the correct step and cancelled shows no active steps.
- [ ] T063 [P] [US5] Build `src/components/order/OrderDetails.tsx` with order number, items/options/instructions, subtotal/fee/discount/total, order type, delivery area/address, and the estimate range. Verify: fields match the placed order, totals match checkout, and pickup shows no address.
- [ ] T064 [P] [US5] Handle status edge cases in `src/app/order/[id]/page.tsx`: unknown/malformed records show not-found, cancelled shows terminal state, and pickup labels apply. Verify: corrupting the stored record shows not-found without a crash.
- [ ] T065 [US5] Verify US5 per quickstart VC-011 and VC-012 against `src/app/order/[id]/page.tsx` and `src/components/order/OrderStatusTracker.tsx` (status rendering via `fastbite:orders:v1` edits and unknown id), recording PASS/FAIL notes. Verify: both checks pass with no console errors.

**Checkpoint**: Order confirmation and tracking work independently.

---

## Phase 8: User Story 9 - Browse Deals and Combos (Priority: P3)

**Goal**: Deals page listing items flagged as deals, with empty state.

**Independent Test**: Open `/deals`, confirm deal items appear with prices and add/customize actions; confirm empty state when none exist.

- [ ] T066 [US9] Build `src/app/deals/page.tsx` and `src/components/menu/DealsGrid.tsx` from `getDealItems()` using `MenuItemCard`, including the empty state linking to `/menu`. Verify: `/deals` lists only deal items and clearing deal flags shows the empty state (then restore).
- [ ] T067 [US9] Verify US9 per quickstart (deals listing + add to cart) against `src/app/deals/page.tsx` and `src/components/menu/DealsGrid.tsx`, recording PASS/FAIL notes. Verify: adding a deal opens the same customization/cart flow with no console errors.

---

## Phase 9: User Story 10 - Contact the Restaurant (Priority: P3)

**Goal**: Contact page with address/map, phone, WhatsApp link, and hours from `store.json`.

**Independent Test**: Open `/contact` and confirm map, address, phone, WhatsApp, and hours are displayed and usable on mobile.

- [ ] T068 [US10] Build `src/app/contact/page.tsx`, `src/components/contact/ContactInfo.tsx`, and `src/components/contact/MapEmbed.tsx` from `getStoreConfig()`, using `tel:`/`wa.me` links with `rel="noopener noreferrer"` and a visible address fallback if the map fails. Verify: details render on mobile, links are correct, and the map iframe loads lazily.
- [ ] T069 [US10] Verify US10 per quickstart story-10 scenarios against `src/app/contact/page.tsx` and `src/components/contact/ContactInfo.tsx`, recording PASS/FAIL notes. Verify: phone/WhatsApp actions work with no console errors.

---

## Phase N: Polish & Cross-Cutting Concerns

**Purpose**: Quality gates that apply across all stories.

- [ ] T070 Accessibility audit across `src/components/**` and `src/app/**`: keyboard reachability, visible focus, modal/drawer focus trap and return, input labels, image alt text, `aria-current`/`aria-live`. Verify: a keyboard-only pass through menu → customize → cart → checkout works.
- [ ] T071 Responsive/contrast audit at 360px, 768px, and 1440px on all pages and the cart drawer; fix issues in `src/app/globals.css` and affected components. Verify: no horizontal scroll, 44px targets, WCAG 2.1 AA contrast, and no color-only state.
- [ ] T072 Image/performance pass in `src/components/ui/ImageWithFallback.tsx` and card components: hero `priority`, other images lazy with `sizes`/dimensions, stable aspect ratios. Verify: `npm run build && npm run start` on Fast 4G shows usable content within 3s with no visible CLS.
- [ ] T073 Error/empty/loading audit across `src/app/**` and `src/components/**` (menu, cart, checkout, order, contact, deals); add `src/app/error.tsx` if a route can fail to render. Verify: normal flows have zero console errors/warnings and simulated failures show messages, not blank screens.
- [ ] T074 Remove dead code, unused exports/imports, and debug logging; confirm placement (data in `src/data`, types in `src/types`, logic in `src/lib`) across `src/**`. Verify: `npm run lint` and `npm run typecheck` pass with no warnings.
- [ ] T075 Boundary audit across `src/**` and `public/**`: no JSON import outside `src/data/index.ts`; no shared interface outside `src/types/`; only `fastbite:cart:v1`/`fastbite:checkout:v1`/`fastbite:orders:v1` storage keys; no DB/ORM, auth/login, payment SDK, `/admin` route, or admin component. Verify: audit commands find zero violations and `npm run build` passes.
- [ ] T076 Final quality gate: run `npm run lint`, `npm run typecheck`, `npm run build`, and `npm run start` defined in `package.json`. Verify: all exit 0 and the build output has no errors/warnings.
- [ ] T077 Execute the full `specs/001-fast-food-ordering/quickstart.md` Phase 1 checklist (VC-001..VC-015 and VC-020, excluding deferred admin checks) and record PASS/FAIL for each in this `tasks.md`. Verify: every in-scope check passes; failures are listed with the file to fix.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies.
- **Foundational (Phase 2)**: depends on Setup; BLOCKS all user stories.
- **US1 (Phase 3)**: depends on Foundational; independent of other stories.
- **US2 (Phase 4)**: depends on Foundational + `MenuItemCard` (T036) from US1.
- **US3 (Phase 5)**: depends on Foundational + Header (T032); can run in parallel with US2.
- **US4 (Phase 6)**: depends on US2 (add-to-cart) and US3 (summary/promo); also uses US1 menu.
- **US5 (Phase 7)**: depends on US4 (order creation).
- **US9 (Phase 8)**: depends on US1 card/grid (T036); independent of checkout.
- **US10 (Phase 9)**: depends on Foundational + Header/Footer only.
- **Polish (Phase N)**: depends on all in-scope stories.

### Within Foundational

Types (T008–T010) → data seed (T011–T015) → loader (T016) → pure lib (T017–T025) → cart reducer
(T026) → provider (T027) → hook (T028) → UI primitives (T029–T031) → shell (T032). Data seed tasks
can run in parallel; pure lib tasks depend on types and can run in parallel with each other
(sequence T021 → T022).

### Within Each User Story

UI primitives → card/grid → page composition → interaction wiring → edge states → verification task.

### Parallel Opportunities

- T002, T003, T004, T006, T007 can run in parallel after T001.
- T008, T009, T010 can run in parallel.
- T011–T015 (JSON seed files) can run in parallel.
- T017–T025 (pure lib files) can run in parallel once types exist; sequence T021 → T022.
- T029–T031 (UI primitives) can run in parallel.
- T034/T035 can run in parallel; T038/T039 can run in parallel.
- US2 and US3 can proceed in parallel once T036/T032 exist.
- US9 and US10 can proceed in parallel with US4/US5.

### Parallel Example: Foundational data seed

```bash
# After T008–T010 (types) complete, run these in parallel:
Task: "T011 Seed src/data/categories.json"
Task: "T012 Seed src/data/menu-items.json"
Task: "T013 Seed src/data/option-groups.json + src/data/options.json"
Task: "T014 Seed src/data/delivery-areas.json + src/data/promo-codes.json"
Task: "T015 Seed src/data/reviews.json + src/data/store.json"
```

### Parallel Example: US1

```bash
# After T033, these can run in parallel:
Task: "T034 Build src/components/home/CategoryShortcuts.tsx"
Task: "T035 Build reviews/delivery notice components"
Task: "T038 Build src/components/menu/CategoryNav.tsx"
Task: "T039 Build src/components/menu/SearchBar.tsx"
```

---

## Implementation Strategy

### MVP First

- **Browsable MVP**: US1 alone (Home + Menu browse/search).
- **End-to-end MVP**: US1 → US2 → US3 → US4 → US5 (browse, customize, cart, checkout, confirmation)
  is the smallest slice that delivers a working order.
- **Increment 2**: US9 (Deals) and US10 (Contact) add marketing/trust pages without touching the
  ordering loop.

### Incremental Delivery

1. Setup + Foundational → foundation ready.
2. US1 → verify VC-001/VC-002 → demo browsable menu.
3. US2 → verify VC-003 → demo customization.
4. US3 → verify VC-004 → demo cart/promo/persistence.
5. US4 → verify VC-005..VC-008 → demo order placement.
6. US5 → verify VC-011/VC-012 → demo confirmation/tracking.
7. US9 + US10 → verify → demo deals/contact.
8. Polish → full quickstart + quality gates.

### Parallel Team Strategy

With multiple developers after Foundational: Developer A takes US1 → US2; Developer B takes US3 →
US4; Developer C takes US5 + US9/US10. Coordinate file ownership for `CartProvider` and
`CheckoutForm` to avoid conflicts.

---

## Notes

- No `[P]` task may modify a file owned by another in-flight task.
- No new dependencies may be added by any task (Constitution Principle I).
- No DB/auth/payment/admin code; no `/admin` route; no test runner in Phase 1.
- Every story ends with a verification task; a story is not complete without recorded results.
- Update the task checkboxes only after the verification step passes.
