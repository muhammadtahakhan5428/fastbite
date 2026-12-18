# Contract: Cart Service (`src/lib` + `src/context` + `src/hooks`)

**Date**: 2026-12-17 | **Feature**: `001-fast-food-ordering`
**Types**: `src/types/cart.ts`, `src/types/menu.ts` (see [data-model.md](../data-model.md))

## Pricing functions — `src/lib/pricing.ts` (pure)

```ts
// Unit price = item base price + sum of selected option price modifiers.
export function computeUnitPrice(basePrice: number, selectedOptions: SelectedOption[]): number;

// Line total = unit price * quantity. Returns 0 for unavailable lines.
export function computeLineTotal(line: Pick<CartLine, "unitPrice" | "quantity" | "isAvailable">): number;

// Subtotal = sum of lineTotal for available lines only.
export function computeSubtotal(lines: CartLine[]): number;

// Delivery fee = area.deliveryFee for DELIVERY with an active area; 0 otherwise.
export function computeDeliveryFee(
  orderType: OrderType,
  area: DeliveryArea | null,
): number;

// Grand total = max(0, subtotal + deliveryFee - discount). No tax.
export function computeGrandTotal(subtotal: number, deliveryFee: number, discount: number): number;
```

**Invariants** (must hold for every call):

- Inputs are integers ≥ 0 except `priceModifier` which may be ≥ 0 for seeded data.
- `discount <= subtotal`; `grandTotal >= 0`.
- `PICKUP` always yields `deliveryFee === 0`.
- No function mutates its inputs.

**Examples**

| Base | Selected modifiers | Qty | Unit | Line | Subtotal |
|---|---|---|---|---|---|
| 50000 | +15000 (Large), +5000 (Extra Cheese) | 2 | 70000 | 140000 | 140000 |
| 30000 | +0 (Regular) | 1 | 30000 | 30000 | 30000 |
| 40000 | out of stock | 3 | 40000 | 0 | 0 |

## Promo validation — `src/lib/promo.ts` (pure)

```ts
export type PromoRejectionReason =
  | "UNKNOWN"
  | "INACTIVE"
  | "EXPIRED"
  | "MIN_SUBTOTAL_NOT_MET"
  | "INVALID_CONFIG";

export type PromoValidationResult =
  | { ok: true; code: string; discount: number }        // discount already capped at subtotal
  | { ok: false; reason: PromoRejectionReason; message: string }; // user-facing message

export function validatePromoCode(
  inputCode: string,
  subtotal: number,
  promos: PromoCode[],
  now?: Date,
): PromoValidationResult;
```

Rules:

- Normalize input by trimming and uppercasing; empty input → `UNKNOWN` with message
  "Enter a promo code."
- `PERCENT`: `value` must be an integer `1..100`, else `INVALID_CONFIG`.
- `FIXED`: `value` must be a positive integer, else `INVALID_CONFIG`.
- `minSubtotal > 0` and `subtotal < minSubtotal` → `MIN_SUBTOTAL_NOT_MET` (message includes the
  minimum in formatted currency).
- `now >= expiresAt` → `EXPIRED`; `!isActive` → `INACTIVE`.
- `discount = PERCENT ? Math.round(subtotal * value / 100) : value`, then `min(discount, subtotal)`.
- One code per order; applying a new code replaces the previous one.

## Reducer — `src/context/cartReducer.ts` (pure)

```ts
export type CartAction =
  | { type: "HYDRATE"; payload: PersistedCart | null }
  | { type: "ADD_ITEM"; item: MenuItem; selectedOptions: SelectedOption[]; quantity: number; specialInstructions: string }
  | { type: "UPDATE_QUANTITY"; lineId: string; quantity: number }
  | { type: "REMOVE_LINE"; lineId: string }
  | { type: "CLEAR_CART" }
  | { type: "APPLY_PROMO"; code: string | null }
  | { type: "SET_ORDER_TYPE"; orderType: OrderType }
  | { type: "SET_DELIVERY_AREA"; deliveryAreaId: string | null };
```

Rules:

- `ADD_ITEM`: reject unavailable items and missing required groups (reducer is defensive; the UI
  prevents them earlier). Merge into an existing line when `(menuItemId, sorted optionIds,
  specialInstructions)` matches; otherwise append with a new deterministic `lineId`. Clamp quantity
  to `1..99`.
- `UPDATE_QUANTITY`: clamp to `1..99`; `0` is not allowed (use `REMOVE_LINE`).
- Recompute `CartLine` derived prices by looking up the item/options in catalog data passed to the
  reducer (or after resolution); never trust stored price fields.
- `HYDRATE`: replace state with resolved lines, set `hydrated: true`. Invalid entries are dropped
  per the rules in data-model.md §2.
- All actions return a new state object; no mutation.

## Context & hook — `src/context/CartProvider.tsx`, `src/hooks/useCart.ts`

```ts
export interface CartContextValue {
  hydrated: boolean;
  lines: CartLine[];
  promoCode: string | null;
  promoValidation: PromoValidationResult | null; // null when no code entered
  orderType: OrderType;
  deliveryAreaId: string | null;
  cartCount: number;          // sum of quantities of available lines
  subtotal: number;
  deliveryFee: number;
  discount: number;
  grandTotal: number;
  addItem(input: { item: MenuItem; selectedOptions: SelectedOption[]; quantity: number; specialInstructions: string }): void;
  updateQuantity(lineId: string, quantity: number): void;
  removeLine(lineId: string): void;
  clearCart(): void;
  applyPromo(code: string | null): void;
  setOrderType(type: OrderType): void;
  setDeliveryArea(id: string | null): void;
}

export function useCart(): CartContextValue; // throws a descriptive error if used outside CartProvider
```

**Persistence rules**

- Storage key: `fastbite:cart:v1`; schema: `PersistedCart` (data-model.md §2).
- Write only after `hydrated === true`; write on every cart-relevant state change (lines, promo,
  orderType, deliveryAreaId persisted in the same object via an extended `PersistedCart` or kept in
  separate keys — implementation must keep one versioned key for cart lines+promo and may keep
  `fastbite:checkout:v1` for orderType/deliveryAreaId).
- `localStorage` access MUST go through `src/lib/storage.ts`, which catches `SecurityError` /
  `QuotaExceededError` on read and write and returns safe defaults / typed failure. Corrupt JSON or
  version mismatch → treat as empty cart (no throw, no console error).
- Hydration runs in a `useEffect` after mount; components must render a neutral/skeleton state
  until `hydrated` is true to avoid SSR/CSR mismatch warnings.
- `applyPromo(null)` or empty input clears the promo code; invalid codes set `promoValidation` to the
  rejection result and leave `discount` at 0 (totals unchanged).

## Line identity

`lineId` must be deterministic from `menuItemId`, the sorted selected `optionIds`, and
`specialInstructions` (e.g., a stable `key` string joining them with `|`). Two lines with the same
key never coexist; different keys stay separate even for the same menu item.
