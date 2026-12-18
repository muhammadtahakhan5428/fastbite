# Data Model: FastBite Phase 1 Storefront

**Feature**: `001-fast-food-ordering`
**Date**: 2026-12-17
**Source**: [spec.md](./spec.md) §Key Entities, user's full data model, [research.md](./research.md)

All money values are **integer minor units** of the store currency (e.g., PKR with 0 decimal
places → `50000` renders as `Rs 500`; USD with 2 decimals → `500` renders as `$5.00`). Never use
floating-point money in storage or arithmetic. All IDs are stable strings (`slug` style lower-kebab
for catalog records).

Names of the reference data fields follow the user's data model (`id`, `categoryId`, etc.) so the
JSON stays self-explanatory; TypeScript interfaces live in `src/types/*.ts`.

---

## 1. Catalog Entities (`src/data/*.json`)

### Category — `categories.json`

| Field | Type | Rules |
|-------|------|-------|
| `id` | `string` | Unique, e.g., `cat-burgers` |
| `name` | `string` | Display name, non-empty |
| `slug` | `string` | Unique URL-safe lowercase, e.g., `burgers` |
| `sortOrder` | `number` | Integer ≥ 0; ordering of tabs and home shortcuts |

```ts
export interface Category {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
}
```

Seeder categories: Burgers, Pizzas, Sides, Deals, Drinks, Desserts.

### MenuItem — `menu-items.json`

| Field | Type | Rules |
|-------|------|-------|
| `id` | `string` | Unique, e.g., `item-classic-smash` |
| `categoryId` | `string` | Must reference a `Category.id` |
| `name` | `string` | Non-empty |
| `description` | `string` | Short, non-empty |
| `basePrice` | `number` | Integer ≥ 0 (minor units) |
| `imageUrl` | `string` | Path under `/images/food/...` (or valid URL); missing/failed image → placeholder |
| `isAvailable` | `boolean` | `false` = "Out of Stock" on customer UI, cannot add to cart |
| `isFeatured` | `boolean` | Shown in home Trending/Best-sellers |
| `isDeal` | `boolean` | Shown on `/deals`; hero uses first featured deal |

```ts
export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  basePrice: number;
  imageUrl: string;
  isAvailable: boolean;
  isFeatured: boolean;
  isDeal: boolean;
}
```

### ItemOptionGroup — `option-groups.json`

| Field | Type | Rules |
|-------|------|-------|
| `id` | `string` | Unique |
| `menuItemId` | `string` | References `MenuItem.id` |
| `name` | `string` | e.g., `Size`, `Spice Level`, `Crust`, `Add-ons` |
| `isRequired` | `boolean` | At least one option must be selected before Add to Cart |
| `allowMultiple` | `boolean` | `false` = single-select (radio); `true` = multi-select (checkbox) |

```ts
export interface ItemOptionGroup {
  id: string;
  menuItemId: string;
  name: string;
  isRequired: boolean;
  allowMultiple: boolean;
}
```

### ItemOption — `options.json`

| Field | Type | Rules |
|-------|------|-------|
| `id` | `string` | Unique |
| `groupId` | `string` | References `ItemOptionGroup.id` |
| `label` | `string` | Non-empty |
| `priceModifier` | `number` | Integer; may be ≥ 0 (e.g., size +20000, extra cheese +5000); negative allowed only if explicitly needed (not seeded) |

```ts
export interface ItemOption {
  id: string;
  groupId: string;
  label: string;
  priceModifier: number;
}
```

Option order inside a group is the array order (no `sortOrder` field, matching the user's model).

### DeliveryArea — `delivery-areas.json`

| Field | Type | Rules |
|-------|------|-------|
| `id` | `string` | Unique |
| `areaName` | `string` | Non-empty |
| `deliveryFee` | `number` | Integer ≥ 0 (minor units) |
| `isActive` | `boolean` | Only active areas appear in checkout; inactive rejected on order |

```ts
export interface DeliveryArea {
  id: string;
  areaName: string;
  deliveryFee: number;
  isActive: boolean;
}
```

### PromoCode — `promo-codes.json`

Preconfigured mock codes (admin management out of scope in Phase 1).

| Field | Type | Rules |
|-------|------|-------|
| `code` | `string` | Uppercase normalized, unique (e.g., `SAVE10`, `FLAT200`) |
| `discountType` | `"PERCENT" \| "FIXED"` | How `value` is interpreted |
| `value` | `number` | PERCENT: integer 1–100; FIXED: integer minor units ≥ 1 |
| `minSubtotal` | `number` | Integer ≥ 0; code rejected if subtotal below this |
| `expiresAt` | `string` | ISO-8601 UTC timestamp; expired if `now >= expiresAt` |
| `isActive` | `boolean` | Inactive codes are rejected |

```ts
export interface PromoCode {
  code: string;
  discountType: "PERCENT" | "FIXED";
  value: number;
  minSubtotal: number;
  expiresAt: string;
  isActive: boolean;
}
```

### Review — `reviews.json`

```ts
export interface Review {
  id: string;
  author: string;
  rating: number; // integer 1..5
  text: string;
  date: string;   // ISO-8601
}
```

### StoreConfig — `store.json`

```ts
export interface StoreConfig {
  isOpen: boolean;
  currency: { code: string; locale: string; symbol: string; fractionDigits: number };
  estimatedTimeMin: number; // e.g., 30 (minutes)
  estimatedTimeMax: number; // e.g., 45
  branch: {
    name: string;
    address: string;
    phone: string;           // display + tel: source
    whatsapp: string;        // digits only, international format for wa.me
    hours: string;           // display text, e.g., "11:00 AM – 2:00 AM daily"
    mapEmbedUrl: string;     // Google Maps embed URL for the branch address
  };
}
```

---

## 2. Cart Entities (client state, `src/types/cart.ts`)

### Persisted shape — `localStorage` key `fastbite:cart:v1`

```ts
export interface PersistedCart {
  version: 1;
  lines: PersistedCartLine[];
  promoCode: string | null;
}

export interface PersistedCartLine {
  menuItemId: string;
  optionIds: string[];          // flattened selected option IDs (sorted on save for stable identity)
  quantity: number;             // integer 1..99
  specialInstructions: string;  // trimmed, max 200 chars
}
```

### Hydrated view model (derived, never persisted)

```ts
export interface SelectedOption {
  groupId: string;
  groupName: string;
  optionId: string;
  label: string;
  priceModifier: number;
}

export interface CartLine {
  lineId: string;               // stable hash/key from (menuItemId + sorted optionIds + instructions)
  menuItemId: string;
  name: string;
  imageUrl: string;
  quantity: number;
  basePrice: number;
  selectedOptions: SelectedOption[];
  unitPrice: number;            // basePrice + sum(priceModifier)
  lineTotal: number;            // unitPrice * quantity
  specialInstructions: string;
  isAvailable: boolean;         // false if item missing from catalog or isAvailable === false
}
```

### Cart state (reducer state)

```ts
export type OrderType = "DELIVERY" | "PICKUP";

export interface CartState {
  hydrated: boolean;
  lines: CartLine[];
  promoCode: string | null;
  orderType: OrderType;         // default "DELIVERY" (checkout UI state; may persist alongside cart)
  deliveryAreaId: string | null; // selection used by checkout/pricing preview
}
```

### Cart selectors (pure, `src/lib/pricing.ts`)

```ts
computeSubtotal(lines: CartLine[]): number;          // sum of available line totals
computeDiscount(promo: PromoCode | null, subtotal: number): PromoValidationResult;
computeDeliveryFee(orderType: OrderType, area: DeliveryArea | null): number;
computeGrandTotal(subtotal: number, deliveryFee: number, discount: number): number;
```

Invariants:

- `unitPrice === basePrice + Σ selected option.priceModifier` (FR-013).
- `lineTotal === unitPrice × quantity`.
- Unavailable lines contribute `0` to subtotal and must be removed before checkout.
- `deliveryFee === 0` for `PICKUP` or when no area is selected.
- `0 ≤ discount ≤ subtotal`; `grandTotal ≥ 0`.
- No tax line: `grandTotal = subtotal + deliveryFee − discount`.

### Catalog → Cart hydration rules

On load, each persisted line is resolved against `src/data`:

1. Unknown `menuItemId` or unknown option ID → drop the line (corrupt/stale).
2. `quantity` not an integer in `1..99` → clamp to valid range or drop if unrecoverable.
3. Item exists but `isAvailable === false` → keep line with `isAvailable: false` and show the
   unavailable notice (user can remove).
4. Required option groups missing options (data changed) → treat line as unavailable.
5. `promoCode` resolves to a valid code and still passes `minSubtotal`/expiry/active checks → keep;
   otherwise clear it silently.

---

## 3. Order Entities (`src/types/order.ts`)

### OrderStatus

```ts
export type OrderStatus =
  | "RECEIVED"
  | "PREPARING"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED";
```

### Order — persisted in `localStorage` map `fastbite:orders:v1[orderNumber]`

```ts
export interface Order {
  id: string;                    // same as orderNumber for lookup simplicity (or internal uuid)
  orderNumber: string;           // unique readable: FB-YYMMDD-XXXX (4 uppercase base32 chars)
  customerName: string;
  customerPhone: string;
  orderType: OrderType;
  deliveryAreaId: string | null; // null for PICKUP
  deliveryAreaName: string | null;
  address: string | null;        // null for PICKUP
  notes: string;                 // optional, "" if none
  items: OrderItem[];            // snapshot (see below)
  subtotal: number;
  deliveryFee: number;
  discount: number;
  promoCode: string | null;
  total: number;                 // == grandTotal at placement time
  status: OrderStatus;           // RECEIVED at creation in Phase 1
  estimatedTimeMin: number;      // snapshot of store config at placement
  estimatedTimeMax: number;
  createdAt: string;             // ISO-8601 timestamp
}
```

### OrderItem — snapshot of a customized line at placement

```ts
export interface OrderItem {
  menuItemId: string;
  itemName: string;
  quantity: number;
  unitPrice: number;             // includes option modifiers at time of order
  lineTotal: number;
  selectedOptions: Array<{ groupName: string; label: string; priceModifier: number }>;
  specialInstructions: string;
}
```

Snapshot rationale: historical orders MUST remain accurate after menu edits/promotions
(spec FR-053 intent, even though admin is deferred). Order records are immutable after creation in
Phase 1.

### Local storage wrapper (order-storage contract)

- Key: `fastbite:orders:v1` → `{ version: 1, orders: Record<string, Order> }`.
- Reads validate minimal shape; any parse error or wrong version yields an empty store (never
  throws into render).
- Writes catch `QuotaExceededError`/security errors and return a typed `{ ok: false, error }` so
  checkout can show a failure message and keep the cart (FR-033).

---

## 4. Validation Rules (from spec FR-025..FR-034)

| Field / Rule | Rule |
|---|---|
| Customer name | Required, trimmed, 1–80 chars |
| Customer phone | Required, trimmed, digits only `^\d{10,15}$` (at least 10 digits, numeric) |
| Order type | Required, one of `DELIVERY`, `PICKUP` |
| Delivery area | Required when `DELIVERY`; must exist and have `isActive === true`; not required/ignored for `PICKUP` |
| Address | Required when `DELIVERY`, trimmed 5–200 chars; not required/ignored for `PICKUP` |
| Order notes | Optional, max 300 chars |
| Special instructions | Optional, max 200 chars |
| Cart | At least one available line; no unavailable lines; store must be open |
| Promo code | Optional, uppercase-normalized; validated against rules in R5; invalid codes never block checkout but are not applied |
| Quantity | Integer 1–99 per line |
| Store | `store.isOpen === true` required to place an order (FR-031) |

Validation produces field-keyed error messages (`Record<FieldName, string>`); order creation
re-validates server-of-record-style before persistence and never trusts the UI state alone.

---

## 5. State Transitions (implemented pure, UI deferred to Phase 2)

Defined in `src/lib/order-status.ts`:

```text
RECEIVED ──► PREPARING ──► OUT_FOR_DELIVERY ──► DELIVERED
   │              │
   └──────────────┴──► CANCELLED
```

Allowed transitions:

| From | To |
|---|---|
| `RECEIVED` | `PREPARING`, `CANCELLED` |
| `PREPARING` | `OUT_FOR_DELIVERY`, `CANCELLED` |
| `OUT_FOR_DELIVERY` | `DELIVERED` |
| `DELIVERED` | *(none — terminal)* |
| `CANCELLED` | *(none — terminal)* |

Display steps for the 4-step tracker: `Received → Preparing → Out for Delivery → Delivered`. For
`PICKUP` orders the third step label is `Ready for Pickup`. `CANCELLED` replaces the tracker with a
prominent cancelled state. Attempting a disallowed transition returns a typed error and leaves the
record unchanged.

---

## 6. Order Number Format

- Pattern: `FB-YYMMDD-XXXX` (e.g., `FB-261217-K7M2`), generated by `lib/order-id.ts`.
- Date segment from local clock; random suffix 4 chars from alphabet `ABCDEFGHJKMNPQRSTUVWXYZ23456789`
  (no ambiguous `0/O/1/I/L`) via `crypto.getRandomValues`.
- Uniqueness enforced against keys already in `fastbite:orders:v1`; retry on collision (max 10
  attempts, then append extra random chars).

---

## 7. Relationships

```text
Category 1──* MenuItem 1──* ItemOptionGroup 1──* ItemOption
DeliveryArea 1──* Order (DELIVERY only, nullable for PICKUP)
Order 1──* OrderItem (snapshots MenuItem + selected options)
PromoCode 0..1 ──1 Order (code snapshot + discount amount stored)
StoreConfig 1 ──* Order (estimated time snapshot at creation)
Cart (device-local) ──references── MenuItem / ItemOption by id; never stored in order tables
```
