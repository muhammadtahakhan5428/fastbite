# Quickstart: FastBite Phase 1 Storefront

**Feature**: `001-fast-food-ordering` | **Branch**: `001-fast-food-ordering`
**Plan**: [plan.md](./plan.md) | **Spec**: [spec.md](./spec.md)

This is the manual verification runbook for the Phase 1 customer storefront. Follow it after
implementation to prove the feature works (Constitution Principle VII). Admin/login/payments are
out of scope for Phase 1 (see plan.md §Scope Alignment).

## Prerequisites

- Node.js 20 or newer (verified locally on v25.9.0)
- npm 11.x (on Windows PowerShell, if script execution is blocked, use `npm.cmd` — e.g.,
  `npm.cmd install`)
- A modern browser with DevTools (mobile viewport emulation for checks)

## Setup & Commands

```bash
npm install                 # install approved dependencies only
npm run dev                 # start dev server at http://localhost:3000
npm run typecheck           # tsc --noEmit (must pass with zero errors)
npm run lint                # eslint . (must pass with zero errors)
npm run build               # production build must succeed without errors/warnings
npm run start               # serve the production build (after build) for performance checks
```

**Routes**:

| Route | Purpose |
|---|---|
| `/` | Home: hero deal + Order Now, category shortcuts, trending, reviews, delivery notice |
| `/menu` | Sticky category tabs, search, product cards, customization modal |
| `/deals` | Deal/combos grid |
| `/checkout` | Cart summary + guest checkout form (Delivery/Pickup, area, COD) |
| `/contact` | Address + map embed, phone, WhatsApp link, hours |
| `/order/[id]` | Order confirmation, totals, estimated time, 4-step status tracker |
| any unknown path | Friendly not-found page |

**Cart drawer**: open from the header cart trigger on any route. Data lives in browser
`localStorage` under `fastbite:cart:v1`, `fastbite:checkout:v1`, `fastbite:orders:v1`.

## Manual Verification Checks

Mark each check PASS only after running it against the implementation.

### Core flows

- [ ] **VC-001 (Home, 360px)**: Open `/` in a 360px-wide viewport → hero deal with "Order Now"
      CTA, category shortcuts, trending grid, reviews, and delivery-timing notice are visible; no
      horizontal scroll; "Order Now" goes to `/menu`; a category shortcut opens `/menu` with that
      category active.
- [ ] **VC-002 (Menu browse/search)**: On `/menu`, switch category tabs; search a real item, then a
      nonsense term → sticks tabs visible while scrolling, list filters by category, search filters
      by name/description; nonsense shows "no results" with a working clear/reset action; empty
      category (if any) shows an empty state.
- [ ] **VC-003 (Customize item)**: Open a customizable item, select options, change quantity,
      add special instructions, add to cart → "Add to Cart" disabled until required groups are
      chosen; displayed total matches `(base + modifiers) × quantity`; cart line shows the chosen
      options and instructions; Escape and close button close the modal and focus returns to the
      trigger; Tab does not escape the open modal.
- [ ] **VC-004 (Cart & promo)**: Add two configurations of the same item, change quantity, remove a
      line, apply a valid promo code, apply an invalid code, refresh the page → totals update
      immediately; same configuration merges, different configuration stays separate; invalid code
      shows a message and leaves totals unchanged; discount never exceeds subtotal; cart and totals
      survive refresh exactly; empty cart shows "Your cart is empty" + Browse Menu link.
- [ ] **VC-005 (Delivery checkout)**: With an active delivery area, complete checkout with valid
      name/phone/address as Delivery → delivery fee equals the selected area's fee; placing the
      order creates it with status "Received", generates `FB-YYMMDD-XXXX`, clears the cart, and
      redirects to `/order/[id]` showing order number, items, totals, and estimated time (30–45
      min).
- [ ] **VC-006 (Pickup checkout)**: Complete checkout as Self-Pickup → address/area fields are
      hidden or not required; delivery fee is 0; confirmation page shows "Ready for Pickup" as the
      third tracker step.
- [ ] **VC-007 (Validation)**: Submit checkout with blank name, letter phone, 9-digit phone, and no
      address for Delivery → field-level errors appear, no order is created, entered values remain;
      clicking "Place Order" repeatedly while submitting creates only one order.
- [ ] **VC-008 (Store closed)**: Set `"isOpen": false` in `src/data/store.json`, reload the app,
      open `/menu` and `/checkout` → a closed-store banner appears on public pages and "Place Order"
      is disabled; direct submit is rejected; restore `true` to re-enable ordering.
- [ ] **VC-009 (Availability)**: Open `/menu` with seeded unavailable items → they show "Out of
      Stock" and have no working add-to-cart; add an available item, then set that item's
      `isAvailable: false` in `src/data/menu-items.json` and reload → the cart line is flagged
      unavailable, excluded from the total, and checkout stays blocked until removed.
- [ ] **VC-010 (Delivery areas)**: Open checkout's area selector → only active areas are listed; the
      seeded inactive area is absent; selecting different areas changes the delivery fee shown in
      the summary.
- [ ] **VC-011 (Order status page)**: Place an order, note the ID, refresh `/order/[id]` → order
      details and "Received" tracker persist. Change the stored order status in DevTools
      (`fastbite:orders:v1` → set `status` to `PREPARING`/`OUT_FOR_DELIVERY`/`DELIVERED`/`CANCELLED`)
      and reload → the 4-step tracker highlights the corresponding step; `CANCELLED` shows the
      cancelled state. (Admin-driven transitions are Phase 2; this verifies rendering.)
- [ ] **VC-012 (Route guards)**: Open `/order/NOT-A-REAL-ID` and a random unknown URL → friendly
      "order not found" with link to `/menu`; unknown route shows the custom not-found page.

### Resilience, accessibility, performance

- [ ] **VC-013 (Resilience)**: Corrupt `fastbite:cart:v1` in DevTools (set to `{bad json`), reload →
      app renders normally with an empty cart and no crash/blank screen. Simulate offline/network
      failure (or block image requests) → images fall back to the placeholder; no blank screens.
      In normal flows, the browser console has zero errors and warnings.
- [ ] **VC-014 (Keyboard)**: Tab through header → menu → open customize modal → select an option →
      close with Escape → continue to checkout → visible focus indicator at every step; modal keeps
      focus inside; focus returns to the trigger after close.
- [ ] **VC-015 (Responsive & contrast)**: At 360px, 768px, and 1440px on every public page and the
      cart drawer → no horizontal scroll, tap targets ≥ 44×44px, text over hero/banners meets
      WCAG 2.1 AA contrast, and state is not conveyed by color alone.
- [ ] **VC-020 (Performance)**: With `npm run build && npm run start`, load `/` in DevTools mobile
      throttling (Fast 4G) → page is usable within 3 seconds; hero image loads eagerly and other
      food images lazy-load; CLS is not visibly disruptive.

### Deferred to Phase 2 (NOT expected in Phase 1)

Admin sign-in (`/admin`), live order management, admin menu/area editors, admin store toggle,
real-time order updates from admin, automated order-status transitions, payments, accounts,
multi-branch, GPS tracking.

> Note: An automated test suite is intentionally not added in Phase 1 (no test dependency was
> approved — Constitution Principle I). If the owner approves adding a test runner, add unit tests
> for `src/lib/pricing.ts`, `promo.ts`, `validation.ts`, `order-id.ts`, `order-status.ts` and map
> them to spec VC-016..VC-019.

## Data tweaks for verification

| Scenario | Edit | Reload |
|---|---|---|
| Store closed | `src/data/store.json` → `"isOpen": false` | any public page |
| Out-of-stock item | `src/data/menu-items.json` → target `"isAvailable": false` | `/menu` |
| Inactive area | `src/data/delivery-areas.json` → target `"isActive": false` | `/checkout` |
| Expired / invalid promo | `src/data/promo-codes.json` → set `expiresAt` in the past or `isActive: false` | `/checkout` |

Remember to restore all seeded data after verification.
