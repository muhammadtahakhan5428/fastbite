---
id: 0002
title: Plan FastBite storefront architecture
stage: plan
date: 2026-12-17
surface: agent
model: DeepSeek V4.1 Flash Free
feature: 001-fast-food-ordering
branch: 001-fast-food-ordering
user: Muhammad Taha
command: /plan
labels: [plan, architecture, nextjs, typescript, tailwind, phase-1]
links:
  spec: specs/001-fast-food-ordering/spec.md
  ticket: null
  adr: null
  pr: null
files:
  - specs/001-fast-food-ordering/plan.md
  - specs/001-fast-food-ordering/research.md
  - specs/001-fast-food-ordering/data-model.md
  - specs/001-fast-food-ordering/contracts/README.md
  - specs/001-fast-food-ordering/contracts/cart-service.md
  - specs/001-fast-food-ordering/contracts/order-storage.md
  - specs/001-fast-food-ordering/contracts/data-catalog.md
  - specs/001-fast-food-ordering/quickstart.md
  - AGENTS.md
tests:
  - Plan template placeholder scan (no unexplained tokens)
  - Quickstart verification runbook defined (VC-001..VC-015, VC-020; VC-016..VC-019 deferred pending test-dep approval)
---

## Prompt

/plan Create a detailed technical architecture and implementation plan for the fast food restaurant ordering website based on the approved specification.

Tech Stack & Core Rules:
- Framework: Next.js (App Router) with TypeScript
- Styling: Tailwind CSS (Mobile-first responsive design, clean typography, high-contrast food photography overlays)
- State Management: React Context or lightweight custom hook for the shopping cart with automatic `localStorage` persistence
- Data Layer (Phase 1): Clean modular mock JSON data files for categories, menu items, deals/combos, sizes, add-ons, and delivery areas (no external backend database or payment gateways in this phase)

Required Folder Structure & Modularity:
- `src/app/`: App Router pages (Home `/`, Menu `/menu`, Deals `/deals`, Checkout `/checkout`, About & Contact `/contact`, Order Confirmation `/order/[id]`)
- `src/components/`: Reusable UI components separated cleanly (`layout/`, `menu/`, `cart/`, `checkout/`, `ui/`)
- `src/data/`: Static JSON files for menu catalog, add-ons, and delivery zones
- `src/types/`: Strict TypeScript interfaces for MenuItem, CartItem, CustomizationOption, Order, and DeliveryArea
- `src/context/` or `src/hooks/`: Cart state logic (add, remove, update quantity, calculate subtotal/delivery fee/grand total, promo code validation)

Key UI/UX Architecture Requirements:
- Sticky category navigation bar on the Menu page for fast mobile browsing
- Item customization modal supporting size selection, crust/flavor/spice level, extra add-ons, and special instructions
- Slide-over dynamic cart drawer accessible from any page
- Single-page guest checkout flow (Delivery vs. Takeaway toggle, delivery area dropdown with dynamic delivery fee, Cash on Delivery)
- Order confirmation view with generated unique Order ID, estimated delivery time, and visual status tracker (`Order Received` -> `Preparing` -> `Out for Delivery` -> `Delivered`)

Constraints & Out of Scope:
- Keep components modular and strictly typed; do not put business logic directly inside page files
- Optimize image handling for fast loading
- Do NOT include user authentication/login, admin dashboards, online payment gateways, multi-branch logic, or live GPS rider tracking in this plan

## Response snapshot

Ran setup-plan.sh and produced:
- `plan.md`: Next.js 16 App Router + TypeScript 5 strict + Tailwind CSS 4 Phase 1 customer storefront; 7 routes,
  thin pages, components split into layout/menu/cart/checkout/order/contact/ui, Context + useReducer cart,
  pure business logic in `src/lib` (added to requested layout for constitution Principle II), static JSON in
  `src/data` with typed loader, strict types in `src/types`. Constitution Check all 7 gates PASS; explicit
  Scope Alignment section defers admin/auth/payments/GPS/multi-branch (spec FR-041..FR-058) to Phase 2;
  Complexity Tracking records two tradeoffs (localStorage order store, config-driven store status/areas).
- `research.md`: 14 decisions (R1–R14) with rationale/alternatives — RSC vs client split, typed JSON loader,
  versioned localStorage cart hydration, integer minor-unit money, promo rules, order snapshot + FB-YYMMDD-XXXX
  IDs, native `<dialog>` modal/drawer, Tailwind v4 `@theme` tokens, local WebP images + next/image, verification
  without a test framework, validation rules, search/category behavior, map/WhatsApp, state inventory.
- `data-model.md`: catalog entities, cart persisted/hydrated shapes, Order/OrderItem snapshots, validation
  table, status transition map, order number format, relationships.
- `contracts/`: README (no HTTP API in Phase 1), cart-service.md, order-storage.md, data-catalog.md.
- `quickstart.md`: commands, routes, manual checks VC-001..VC-015 + VC-020, deferred Phase 2 list, data tweak matrix.
- Ran update-agent-context.sh opencode (created AGENTS.md); corrected the generated file's structure/commands
  to match the plan (no `npm test`; Next.js `src/` layout).

## Outcome

- ✅ Impact: Complete Phase 1 implementation plan and Phase 0/1 design artifacts ready for /sp.tasks.
- 🧪 Tests: No test dependency added (Principle I); verification via tsc/ESLint/next build + quickstart manual runbook.
- 📁 Files: plan.md, research.md, data-model.md, contracts/*.md (4), quickstart.md, AGENTS.md
- 🔁 Next prompts: /sp.tasks to generate task breakdown; optionally /sp.adr for the localStorage order-store decision.
- 🧠 Reflection: User's plan input excludes admin while the approved spec includes admin stories — resolved by documenting Scope Alignment (deferred Phase 2) rather than silently dropping or building it.

## Evaluation notes (flywheel)

- Failure modes observed: update-agent-context.sh generated an inaccurate generic structure/commands block (backend/frontend, npm test); corrected manually.
- Graders run and results (PASS/FAIL): placeholder scan PASS; constitution gates PASS
- Prompt variant (if applicable): n/a
- Next experiment (smallest change to try): n/a
