# Contracts: FastBite Phase 1 Storefront

**Feature**: `001-fast-food-ordering` | **Date**: 2026-12-17

## Why there are no HTTP API contracts

Phase 1 has **no backend**: the data layer is static JSON bundled with the Next.js app, and
orders live in the browser's `localStorage`. There are no REST/GraphQL endpoints to document.
Instead, these contracts define the stable module boundaries and data shapes that pages and
components depend on. Any future Phase 2 backend (admin, payments) MUST preserve these shapes or
provide an explicit migration.

| Contract | File | Consumed by |
|---|---|---|
| Cart service, pricing, promo, reducer actions | [cart-service.md](./cart-service.md) | `context/`, `components/cart/`, `components/checkout/`, `components/menu/` |
| Order storage, order number, status rules | [order-storage.md](./order-storage.md) | `components/checkout/`, `app/order/[id]/`, `lib/order-*` |
| Catalog loader & data schema | [data-catalog.md](./data-catalog.md) | `app/`, `components/`, `context/`, `lib/` |

## Cross-cutting contract rules

1. **Money**: all amounts are integer minor units. No function accepts or returns float currency.
2. **Purity**: everything in `src/lib/` is a pure function with no React, DOM, or `localStorage`
   access except `storage.ts` / `order-storage.ts`, which isolate browser storage.
3. **Nullability**: callers must handle `null`/missing results explicitly; no function throws for
   expected invalid user input — invalid input returns a typed result/error.
4. **Naming**: functions and fields match `src/types/*.ts` exactly; no duplicate type definitions.
5. **No business logic in pages**: pages only compose components and pass data from the loader.
