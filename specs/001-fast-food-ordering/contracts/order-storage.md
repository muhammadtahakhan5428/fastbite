# Contract: Order Storage, Order Number, and Status — Phase 1

**Date**: 2026-12-17 | **Feature**: `001-fast-food-ordering`
**Types**: `src/types/order.ts` (see [data-model.md](../data-model.md))

Phase 1 has no backend. Orders are stored locally in the browser and read on `/order/[id]`.

## Storage keys and schemas

| Key | Value shape | Version |
|---|---|---|
| `fastbite:cart:v1` | `PersistedCart` (see cart-service.md) | `version: 1` |
| `fastbite:orders:v1` | `{ "version": 1, "orders": { "<orderNumber>": Order } }` | `version: 1` |
| `fastbite:checkout:v1` | `{ "version": 1, "orderType": OrderType, "deliveryAreaId": string \| null }` | `version: 1` |

## `src/lib/order-id.ts`

```ts
// Returns e.g. "FB-261217-K7M2". Must be unique within the given existing IDs.
export function generateOrderNumber(existingOrders: Record<string, Order>, now?: Date): string;
```

- Format: `FB-YYMMDD-XXXX`; `XXXX` from 4 random chars of `ABCDEFGHJKMNPQRSTUVWXYZ23456789`
  generated via `crypto.getRandomValues` (fallback `Math.random` only if `crypto` unavailable).
- Collision against `existingOrders` keys → regenerate; after 10 attempts add a 5th/6th random char.
- Pure aside from randomness; takes `now` for testability.

## `src/lib/storage.ts`

```ts
export type StorageResult<T> = { ok: true; value: T } | { ok: false; error: "UNAVAILABLE" | "QUOTA" | "PARSE" };

export function readJson<T>(key: string): StorageResult<T | null>;   // null = no entry
export function writeJson(key: string, value: unknown): StorageResult<void>;
export function removeKey(key: string): StorageResult<void>;
```

- Must be safe when `window` is undefined (SSR): read returns `{ ok: true, value: null }`, write
  returns `{ ok: false, error: "UNAVAILABLE" }`.
- Never throws and never logs errors to the console for expected failures (Safari private mode,
  disabled storage, quota exceeded, malformed JSON). Malformed JSON → `{ ok: false, error: "PARSE" }`.

## `src/lib/order-storage.ts`

```ts
export type CreateOrderResult =
  | { ok: true; order: Order }
  | { ok: false; error: "STORAGE_FAILED" | "DUPLICATE_ID"; message: string };

export function loadOrders(): Record<string, Order>;       // returns {} on any storage failure
export function loadOrder(orderNumber: string): Order | null;
export function createOrder(input: CreateOrderInput): CreateOrderResult;
export function nextOrderNumber(): string;
```

`CreateOrderInput` contains the validated customer fields, order type, selected area snapshot,
resolved cart lines, promo result, store config snapshot (`estimatedTimeMin/Max`), and `now`.
`createOrder`:

1. Recomputes/validates totals from its inputs (never trusts caller-supplied totals).
2. Generates a unique `orderNumber` against `loadOrders()`.
3. Builds the immutable `Order` snapshot with `status: "RECEIVED"` and `createdAt` ISO string.
4. Writes the updated map to `fastbite:orders:v1`.
5. Returns `{ ok: true, order }` or a typed failure (`STORAGE_FAILED`) so the UI can keep the cart
   and show a retry message.

Order record invariants:

- `order.items.length >= 1`; `order.quantity` is an integer 1..99 per item; `order.subtotal`,
  `order.deliveryFee`, `order.discount`, `order.total` are integers ≥ 0.
- `order.status === "RECEIVED"` at creation in Phase 1.
- `order.total === order.subtotal + order.deliveryFee - order.discount` and `>= 0`.
- `deliveryAreaId`, `deliveryAreaName`, `address` are `null` for `PICKUP`; `deliveryFee === 0`.
- `orderNumber` matches `/^FB-\d{6}-[A-Z2-9]{4,8}$/`.

`loadOrder` returns `null` for unknown, malformed, or wrong-version records (never throws). The
`/order/[id]` page treats `null` as the "Order not found" state (spec FR-040).

## Status rules — `src/lib/order-status.ts` (pure)

```ts
export const ORDER_STEPS: readonly OrderStatus[] = ["RECEIVED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"];

export function canTransition(from: OrderStatus, to: OrderStatus): boolean;
export function transitionOrder(order: Order, to: OrderStatus): { ok: true; order: Order } | { ok: false; error: string };
export function getStatusSteps(orderType: OrderType): Array<{ status: OrderStatus; label: string }>;
export function getCurrentStepIndex(order: Order): number; // -1 for CANCELLED
```

Allowed transitions: `RECEIVED → PREPARING | CANCELLED`, `PREPARING → OUT_FOR_DELIVERY | CANCELLED`,
`OUT_FOR_DELIVERY → DELIVERED`; terminal states have no outgoing transitions.

Step labels: `Received`, `Preparing`, `Out for Delivery` (pickup: `Ready for Pickup`), `Delivered`.
`CANCELLED` → `getCurrentStepIndex` returns `-1` and the tracker renders the cancelled state.

**Phase 1 usage**: no UI calls `transitionOrder`; orders remain `RECEIVED`. These functions exist
for Phase 2 admin and for verification (VC-019-style checks).
