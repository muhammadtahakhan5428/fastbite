# Contract: Catalog Data Loader (`src/data`)

**Date**: 2026-12-17 | **Feature**: `001-fast-food-ordering`
**Types**: `src/types/menu.ts`, `src/types/order.ts`

Static JSON is the only catalog source in Phase 1. Components and pages MUST NOT import
`*.json` directly; they import typed helpers from `src/data/index.ts`. This keeps JSON
shape validation in one place and makes swapping to an API a one-file change later.

## Modules and function signatures

```ts
// src/data/index.ts
import type {
  Category, MenuItem, ItemOptionGroup, ItemOption, DeliveryArea, PromoCode, Review, StoreConfig,
} from "@/types";

export function getCategories(): Category[];                                  // sorted by sortOrder asc
export function getCategoryBySlug(slug: string): Category | null;
export function getMenuItems(): MenuItem[];
export function getMenuItemById(id: string): MenuItem | null;
export function getMenuItemsByCategory(categoryId: string): MenuItem[];
export function getFeaturedItems(): MenuItem[];                               // isFeatured === true
export function getDealItems(): MenuItem[];                                   // isDeal === true
export function getOptionGroupsForItem(menuItemId: string): ItemOptionGroup[];
export function getOptionsForGroup(groupId: string): ItemOption[];
export function getOptionById(id: string): { group: ItemOptionGroup; option: ItemOption } | null;
export function getDeliveryAreas(options?: { activeOnly?: boolean }): DeliveryArea[];
export function getDeliveryAreaById(id: string): DeliveryArea | null;
export function getPromoCodes(): PromoCode[];
export function getReviews(): Review[];
export function getStoreConfig(): StoreConfig;
```

## Rules

1. **Single JSON import seam**: only `src/data/index.ts` imports the `*.json` files. Each JSON file
   must be an array of objects (except `store.json`, a single object), using the exact field names
   in data-model.md §1.
2. **Dev-time validation**: at module load in development (`process.env.NODE_ENV !== "production"`),
   run a lightweight assertion per file: required fields present with expected primitive types,
   IDs unique, `categoryId`/`menuItemId`/`groupId` references resolve, prices are integers ≥ 0.
   Throw an Error prefixed with `[data]` naming the file and record so misconfiguration fails fast
   during development. Production builds skip assertions for speed.
3. **Sorting**: functions return deterministic, copy-safe arrays (or the module does not expose
   mutable shared arrays). Callers must treat returned arrays as read-only.
4. **Missing data behavior**:
   - `getMenuItemById`/`getCategoryBySlug`/`getDeliveryAreaById`/`getOptionById` return `null` when
     not found.
   - `getStoreConfig()` always returns a valid object (if `store.json` is malformed, the dev
     assertion throws; production falls back to a documented default object).
5. **Referential integrity** (enforced by dev assertions):
   - `MenuItem.categoryId` ∈ categories.
   - `ItemOptionGroup.menuItemId` ∈ menu items.
   - `ItemOption.groupId` ∈ option groups.
   - Every required option group has at least one option.
6. **No mutation**: consumers never write to the loaded data. Admin editing is Phase 2.

## Data volume (seeded Phase 1 mock set)

| File | Minimum records | Notes |
|---|---|---|
| `categories.json` | 6 | Burgers, Pizzas, Sides, Deals, Drinks, Desserts with sortOrder 0..5 |
| `menu-items.json` | ≥ 24 (≥ 3 per category + deals) | Include ≥ 3 unavailable items, ≥ 4 featured, ≥ 4 deals across categories |
| `option-groups.json` | ≥ 8 | Include `Size` (required, single), `Spice Level`/`Flavor` (required or optional, single), `Add-ons` (optional, multi) on relevant items |
| `options.json` | ≥ 25 | Include ≤ 0 modifiers (e.g., Regular +0) and positive modifiers |
| `delivery-areas.json` | ≥ 4 | ≥ 3 active with varied fees; ≥ 1 inactive for verification |
| `promo-codes.json` | ≥ 4 | One valid PERCENT, one valid FIXED, one expired, one inactive/below-minimum case |
| `reviews.json` | ≥ 3 | Static curated customer reviews |
| `store.json` | 1 | `isOpen: true`, PKR currency config, 30–45 min estimate, branch details, map embed URL |

## Type location

All interfaces live in `src/types/` and are re-exported from `src/types/index.ts`:

- `src/types/menu.ts` — `Category`, `MenuItem`, `ItemOptionGroup`, `ItemOption`, `PromoCode`
- `src/types/cart.ts` — `PersistedCart`, `PersistedCartLine`, `CartLine`, `SelectedOption`,
  `CartState`, `CartAction`, `OrderType`
- `src/types/order.ts` — `Order`, `OrderItem`, `OrderStatus`, `DeliveryArea`, `StoreConfig`, `Review`

No `any` in exported signatures. JSON loader return types are the interfaces above; any internal
`unknown` narrowing stays inside `src/data/index.ts`.
