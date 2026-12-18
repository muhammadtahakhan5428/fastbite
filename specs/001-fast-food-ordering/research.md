# Research: FastBite Phase 1 Storefront

**Feature**: `001-fast-food-ordering` — customer-facing ordering website
**Date**: 2026-12-17
**Inputs**: [spec.md](./spec.md), [plan.md](./plan.md), `.specify/memory/constitution.md`

All open questions from Technical Context are resolved below. No `NEEDS CLARIFICATION` items
remain.

---

## R1. Rendering Model (Server vs Client Components)

**Decision**: Use the Next.js App Router with static/server rendering for content pages
(Home, Menu shell, Deals, Contact) and `"use client"` only for interactive leaves: Header cart
trigger, CartDrawer, CustomizeDialog, menu search + category filtering, CheckoutForm,
OrderStatusTracker, and the `/order/[id]` reader. The cart provider is a client component mounted
in the root layout so the drawer can open from any route.

**Rationale**: Keeps the first paint light for the 3-second 4G budget (spec SC-003), keeps
business logic out of server pages, and matches the constitution's layer separation. Catalog data
is static JSON, so server components can read it directly with zero network cost.

**Alternatives considered**:
- Fully client-side SPA / all `"use client"`: simpler mental model but larger JS on first load and
  weaker LCP; rejected on performance grounds.
- Per-page cart providers: risk of duplicated state and inconsistent persistence; rejected.

---

## R2. TypeScript Strictness and Typed JSON

**Decision**: `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`, and no
`any` in application code (ESLint `@typescript-eslint/no-explicit-any` as error if the default
config allows the rule without new plugins). Import raw JSON only inside `src/data/index.ts`;
export typed collections plus query helpers (`getCategories()`, `getMenuItemsByCategory(slug)`,
`getOptionGroupsForItem(itemId)`, `getDeliveryAreas(activeOnly)`, `getPromoCode(code)`). Validate
JSON shape at module load with a small hand-written assertion that throws a clear message in
development.

**Rationale**: Keeps the no-dependency constraint and still prevents malformed catalog data from
silently rendering broken UI (spec FR-064, Principle IV). Restricting JSON imports to one module
gives a single seam to add runtime schema validation later.

**Alternatives considered**:
- Zod / Valibot for schema validation: excellent DX, but adds a dependency not explicitly requested
  (Principle I). Rejected for Phase 1.
- `as MenuItem[]` casts everywhere: no runtime safety; rejected.

---

## R3. Cart State Architecture and Persistence

**Decision**: `CartProvider` (client) holds state via `useReducer` with a pure reducer in
`context/cartReducer.ts` and exposes it through `hooks/useCart.ts`. Persisted shape is a minimal,
versioned schema under `localStorage` key `fastbite:cart:v1`:

```json
{ "version": 1, "lines": [{ "menuItemId": "...", "optionIds": ["..."], "quantity": 2, "specialInstructions": "" }], "promoCode": "SAVE10" }
```

Persist only selection IDs/quantity/instructions; recompute names, modifiers, and prices from
`src/data` on hydration so stale prices can never be shown. Hydration pattern: initial state is empty
on server and first client render, then a `useEffect` loads and validates storage and sets a `hydrated`
flag; persistence writes only after hydration. Corrupt JSON, unknown version, unknown item/option
IDs, or non-positive/invalid quantities are handled gracefully (drop invalid lines, keep valid ones,
show no crash). `promoCode` is revalidated on load; invalid codes are cleared with no error toast.

**Rationale**: Spec FR-016 (persistence) and FR-013/FR-018 (price correctness, line merging).
Storing IDs only avoids stale price bugs and keeps storage small. Versioned schema enables future
migrations without breaking existing carts. Hydration-after-mount avoids SSR/CSR mismatch warnings.

**Alternatives considered**:
- Zustand/Redux: extra dependencies not requested; Context + reducer is sufficient for a single
  cart surface.
- Persisting full price snapshots in localStorage: can drift from catalog edits; rejected.
- Reading localStorage during render: causes hydration mismatches; rejected.

Line identity: a line is uniquely keyed by `(menuItemId, sorted optionIds, specialInstructions)`.
Identical configurations merge by summing quantity (FR-018). `lineId` is a deterministic string
from that key so React keys and removal are stable.

---

## R4. Money Representation and Formatting

**Decision**: Store all prices as integer **minor units** (e.g., 50000 = Rs 500.00, or 500 for a
zero-decimal currency). Define currency display in `store.json`:
`{ "code": "PKR", "locale": "en-PK", "symbol": "Rs", "fractionDigits": 0 }` (defaults are
configurable, not hardcoded). Format through one `formatMoney(amount)` helper in `lib/format.ts`.
Percent discounts round half-up with `Math.round`. All arithmetic is integer-safe.

**Rationale**: Eliminates floating-point drift in the pricing formula (spec FR-013) so totals are
deterministic and testable. Currency defaults are a documented assumption (spec Assumptions: single
store-configured currency; region hint from JazzCash/Easypaisa in the original brief), and changing
the config adapts the entire UI.

**Alternatives considered**:
- Decimal/float currency strings: rounding errors at totals; rejected.
- Hardcoded "Rs" everywhere: violates FR-063 design consistency/configurability; rejected.

---

## R5. Pricing, Promo Codes, and Totals Rules

**Decision**: Pure functions in `lib/pricing.ts` and `lib/promo.ts`:

- `unitPrice(item, selectedOptions) = item.basePrice + sum(option.priceModifier)`
- `lineTotal = unitPrice * quantity`
- `subtotal = sum(lineTotal for available lines)`
- `deliveryFee = orderType === "DELIVERY" ? selectedArea.deliveryFee : 0`
- `discount = applyPromo(promo, subtotal)` where:
  - `PERCENT`: `Math.round(subtotal * value / 100)` with `0 < value <= 100`
  - `FIXED`: `value` (minor units)
  - result capped at `subtotal`; invalid/expired/below-minimum codes return a typed rejection
    reason with a user-facing message.
- `grandTotal = max(0, subtotal + deliveryFee - discount)`

Promo JSON shape: `{ "code": "SAVE10", "discountType": "PERCENT", "value": 10,
"minSubtotal": 0, "expiresAt": "2027-01-01T00:00:00.000Z", "isActive": true }`. One code per
order, no stacking. Expiry is compared against current time; an expired code returns
`EXPIRED`. Discount applies to subtotal only, never to the delivery fee.

**Rationale**: Matches spec FR-013, FR-020, FR-023 and the Assumptions section. Pure functions are
directly unit-testable and reused by cart summary, checkout summary, and order creation.

**Alternatives considered**:
- Promo logic inside the promo form component: violates Principle II and hard to verify; rejected.
- Multiple stacked codes / promo admin UI: out of Phase 1 scope; rejected.

---

## R6. Order Persistence, Order Number, and Status Page Without a Backend

**Decision**:

- Store placed orders in `localStorage` under `fastbite:orders:v1` as a map keyed by order number.
- Order numbers are human-readable: `FB-YYMMDD-XXXX` where `XXXX` is 4 uppercase base32 characters
  from `crypto.getRandomValues`; regenerate on collision with an existing stored order.
- Order records store a full **snapshot**: item name, base price, selected option labels/modifiers,
  quantity, line total, special instructions, delivery area name/fee, promo code + discount,
  totals, customer fields, estimated time range, status `RECEIVED`, `createdAt` ISO timestamp.
- On successful placement: snapshot is persisted first, then the cart is cleared, then navigate to
  `/order/[orderNumber]`. If persistence fails (quota/private mode), show an error and do not clear
  the cart (FR-033).
- `/order/[id]/page.tsx` renders a thin client reader that looks up the ID in local storage:
  loading state → found order (details + status tracker) → friendly "Order not found" state with a
  link to `/menu` (FR-040).
- `lib/order-status.ts` implements the transition map
  (`RECEIVED → PREPARING → OUT_FOR_DELIVERY → DELIVERED`; cancel allowed only from `RECEIVED` or
  `PREPARING`) and step labels (pickup replaces "Out for Delivery" with "Ready for Pickup"). No UI
  trigger exists in Phase 1; status remains `RECEIVED`. This keeps the engine ready for Phase 2 and
  verifiable now.

**Rationale**: Phase 1 has no backend/database (user constraint). localStorage is the only durable
option available in-browser, and a snapshot protects order history from later catalog changes
(FR-053 intent). The format satisfies "unique readable order number" (spec FR-032) and `/order/[id]`
works across refresh.

**Consequences / limitations** (documented in plan and quickstart): order history exists only on
the device/browser that placed it; clearing site data loses it; other devices see "Order not found".
`localStorage` is synchronous and wrapped by `lib/storage.ts` to swallow access errors (Safari
private mode) and surface typed failures.

**Alternatives considered**:
- Next.js Route Handler with in-memory map: loses orders on server restart / serverless cold starts
  and is not durable; still effectively a fake backend. Rejected.
- URL-encoded order payload on the confirmation page: ugly links, size limits, tamperable/leaky;
  rejected.
- Serverless KV/DB: explicitly out of scope; rejected.

---

## R7. Accessible Modal and Drawer Primitives

**Decision**: Build the item customization modal (`CustomizeDialog`) and cart slide-over
(`CartDrawer`) on the native HTML `<dialog>` element via `showModal()`/`close()`, styled with
Tailwind. Rely on the browser's built-in focus trap, Escape-to-close, inert background, and
top-layer behavior; handle backdrop click by checking `event.target === dialogRef.current`; return
focus to the trigger after close (`dialog` does this natively when the trigger retains focus); add
`aria-labelledby`, close button with `aria-label`, and Escape handling without custom key traps.
Style the drawer as a right-side slide-over using Tailwind positioning inside the dialog element.

**Rationale**: Zero dependencies, meets spec FR-015 / VC-014 keyboard requirements, and avoids
hand-rolled focus traps. Works in all evergreen browsers.

**Alternatives considered**:
- Radix UI / Headless UI Dialog: robust but new dependencies not requested (Principle I); rejected.
- Custom div + manual focus trap: error-prone, duplicates platform behavior; rejected.
- `<dialog>` with `show()` (non-modal): no focus trap; rejected.

---

## R8. Styling, Design Tokens, and Theme

**Decision**: Tailwind CSS v4 with CSS-first config. `src/app/globals.css` defines `@theme`
tokens used everywhere (no raw hex values in components): a crisp warm-white background, charcoal
text, surface/border tokens, and an energetic deep-red/amber accent chosen so white text on accent
and accent text on white both meet WCAG 2.1 AA (≥4.5:1); semantic tokens for success, warning, and
danger; radius, shadow, spacing scale; container width; z-index layers. Default Tailwind breakpoints
(mobile-first: base styles for 360px, `sm/md/lg` upward). Headings via `next/font` (system-safe
fallback). State is never conveyed by color alone: out-of-stock badges, error messages, and active
step indicators include text/icon/shape.

**Rationale**: Satisfies spec FR-059..FR-063 and Principle V: tokens in one place, high contrast
over food photography (dark overlay gradients behind hero text), consistent spacing.

**Alternatives considered**:
- `tailwind.config.js` JS theme extension: Tailwind v4 prefers CSS-first `@theme`; rejected as
  unnecessary config.
- Tailwind CSS v3: older, no reason to pin older major; rejected.
- Third-party UI kit (shadcn/ui etc.): adds code/dependency surface not requested; rejected.

**Theme choice**: Crisp light surface with dark text and red/amber accent (spec suggested "warm
dark or crisp white"; light base is easier to keep AA-compliant on food imagery and prints cleanly
on mobile). Hero/banner overlays use a dark scrim token behind white text.

---

## R9. Image Handling and Performance

**Decision**: Serve product and hero images from `public/images/food/*.webp` (Phase 1 ships
placeholder WebP/SVG assets so the build has real files). Render them with `next/image` using
explicit `width`/`height` (or `fill` inside an aspect-ratio wrapper), `sizes` matching the grid
breakpoints, `priority` only on the home hero image, and default lazy loading elsewhere.
`ImageWithFallback` is a small client component that swaps to `/images/placeholder.svg` on error
(FR-007, edge case "image fails to load"). Remote images, if ever used later, must be allowlisted
in `next.config.ts` `images.remotePatterns` — no remote hosts are enabled in Phase 1.

**Rationale**: Meets the ≤3s 4G target and FR-062 without adding an image CDN or dependency.
Local assets avoid runtime network variance and remote-pattern security surface.

**Alternatives considered**:
- `<img>` tags: no automatic sizing/srcset/optimization; rejected.
- External unsplash URLs: adds network dependency and next.config remote patterns; rejected for a
  mock-data Phase 1 (local placeholders are deterministic and offline-friendly).
- Third-party image CDN: new external dependency; rejected.

---

## R10. Verification Strategy Without Adding a Test Framework

**Decision**: Phase 1 verification consists of:

1. Static gates: `npm run typecheck` (`tsc --noEmit`), `npm run lint` (ESLint via Next default
   config), `npm run build` (production build must succeed with no errors/warnings in the build
   output).
2. Manual quickstart checks (`quickstart.md`) covering happy paths and edge cases from spec
   VC-001..VC-015 (Phase 1 subset), including cart persistence across reload, invalid promo,
   out-of-stock/unavailable item behavior, closed-store state, validation errors, keyboard modal,
   responsive 360/768/1440, and console-clean runs.
3. Pure functions in `src/lib` are written as deterministic modules with documented examples in
   `contracts/` so they can be unit-tested without a framework today (quick manual `node --test`
   is not added to the app; unit test suite deferred pending approval to add a dev dependency).

**Rationale**: The user's stack list did not include a test library, and Principle I forbids adding
dependencies unless explicitly requested. Principle VII allows manual verification when no harness
exists. Type-check, lint, and production build still catch most integration mistakes.

**Alternatives considered**:
- `create-next-app` defaults only (no extra testing): chosen.
- Adding Vitest + Testing Library preemptively: fast feedback but violates the dependency rule until
  the owner approves; rejected for now (recommended follow-up: approve Vitest if desired).
- Playwright E2E: heavy dependency; rejected.

---

## R11. Checkout Validation and Field Rules

**Decision**: Pure validators in `lib/validation.ts` used by `CheckoutForm` and order creation:

- `name`: trimmed, 1–80 chars, required.
- `phone`: trimmed, digits only after removing spaces/dashes? (decision: reject any non-digit after
  trim; allow optional leading `+`? Spec says numeric, min 10 digits — accept digits only,
  `^\d{10,15}$`; show "Phone must be numeric and at least 10 digits").
- `orderType`: `DELIVERY | PICKUP`, required.
- `deliveryAreaId`: required and must reference an active `DeliveryArea` when `DELIVERY`.
- `address`: required when `DELIVERY`, trimmed 5–200 chars; hidden and not validated for `PICKUP`.
- `notes`: optional, max 300 chars.
- Item special instructions: optional, max 200 chars, counter shown.
- Field-level errors shown inline, inputs preserved; submit disabled while submitting; double-submit
  guarded by a `submitting` flag (FR-028, FR-033).

**Rationale**: Matches spec FR-025..FR-028 and FR-034. Pure functions are easy to verify and reused
in order creation.

**Alternatives considered**:
- HTML `required`/`pattern` only: inconsistent browser messages and weak mobile UX; rejected.
- Validation library: new dependency; rejected.

---

## R12. Search and Category Navigation Behavior

**Decision**: Menu page holds a client-side filter state: `activeCategory` (slug or "all") and
`query`. `CategoryNav` renders categories in `sortOrder` as sticky horizontal tabs (`position:
sticky`, horizontal overflow-x scroll with momentum, active state visually distinct and
`aria-current`). Clicking a tab filters the grid to that category (not just scrolls). Search input
filters items by name and description case-insensitively with a small `useDeferredValue` for
responsiveness; debounce is unnecessary for a ~40-item local catalog. Combined filtering: category +
query. Empty result shows `EmptyState` with "Clear search" action. Home category shortcut cards link
to `/menu?category=<slug>` and the menu page initializes `activeCategory` from the query param.

**Rationale**: Matches spec FR-005, FR-006 and the user's "sticky category navigation bar for fast
mobile browsing". No extra dependency or server round-trip.

**Alternatives considered**:
- Separate `/menu/[category]` routes: more pages, slower transitions for a small catalog; rejected.
- Scroll-spy anchors instead of filtering: the spec says tabs filter items; rejected.

---

## R13. Contact Page Map and WhatsApp Link

**Decision**: `MapEmbed` renders a lazily-loaded Google Maps `<iframe>` using the store's branch
address (or configured embed URL in `store.json`), with a strong text alternative/address visible
outside the iframe. Phone link is `tel:`, WhatsApp link is `https://wa.me/<number>?text=<prefilled
order message>` opened in a new tab with `rel="noopener noreferrer"`. All branch details come from
`store.json`.

**Rationale**: Spec FR-010 and user story 10; keeps branch details config-driven so the placeholder
brand/address is editable in one place.

**Alternatives considered**:
- Interactive map library (Leaflet/Mapbox): new dependency and API keys; rejected for a contact
  address embed.

---

## R14. Error, Empty, and Loading State Inventory

**Decision**: Define a shared state component set (`EmptyState`, `ErrorState`, `LoadingSkeleton`)
and ensure every data-driven view uses one where applicable:

| View | Loading | Empty | Error / Invalid |
|------|---------|-------|-----------------|
| Home featured/deals | skeleton cards | section hidden with fallback copy | placeholder image, render available items |
| Menu grid | skeleton cards (initial hydration) | "No items in this category" + reset | "No items match your search" + clear; unavailable badge |
| CustomizeDialog | n/a (data local) | n/a | missing required group disables Add; max-length message |
| Cart drawer | hydration skeleton row | "Your cart is empty" + Browse Menu | unavailable line notice + remove action |
| Checkout | n/a | empty-cart state blocks form | field errors inline; store-closed banner; submit failure banner with retry |
| Order page | loading spinner | n/a | "Order not found" + link to menu; corrupted record treated as not found |
| Contact | map loading placeholder | n/a | map failure shows address + "Open in Maps" link |
| Global | — | — | `not-found.tsx`; root `error.tsx` boundary if needed |

**Rationale**: Principle IV and spec FR-064 require explicit state handling; a single inventory
prevents omissions and keeps components consistent.

**Alternatives considered**:
- Per-component ad-hoc states: inconsistent copy and easy to miss; rejected.

---

## Summary of Resolved Unknowns

| Unknown | Resolution |
|---------|------------|
| Next.js major/version & rendering approach | Next.js 16 App Router, RSC for content pages, client leaves (R1) |
| How to type static JSON without a schema library | Typed loader wrapper in `src/data/index.ts` with dev assertions (R2) |
| Cart persistence & hydration approach | Context + reducer + versioned localStorage, IDs only, hydrate after mount (R3) |
| Money representation | Integer minor units + single formatting helper + store currency config (R4) |
| Promo code rules | JSON codes: PERCENT/FIXED, min subtotal, expiry, capped at subtotal, no stacking (R5) |
| Where orders live without a backend | localStorage order map + snapshot + `FB-YYMMDD-XXXX` number (R6) |
| Accessible modal/drawer implementation | Native `<dialog>` + Tailwind (R7) |
| Tailwind version/config & theme | Tailwind CSS v4 `@theme` tokens, light high-contrast theme, AA color pairs (R8) |
| Image strategy | Local WebP assets under `public/images/food`, `next/image`, priority hero only, fallback component (R9) |
| Test strategy under dependency constraint | tsc + ESLint + next build + manual quickstart; no test dep added (R10) |
| Validation rules | Pure validators with exact field rules (R11) |
| Search / sticky category behavior | Client-side filter state + `useDeferredValue`, category query param from home (R12) |
| Contact map/WhatsApp | Lazy iframe from store config + `tel:`/`wa.me` links (R13) |
| Error/empty/loading coverage | Shared state components + per-view inventory (R14) |
