---
id: 0003
title: Refine plan data and type constraints
stage: plan
date: 2026-12-17
surface: agent
model: DeepSeek V4.1 Flash Free
feature: 001-fast-food-ordering
branch: 001-fast-food-ordering
user: Muhammad Taha
command: /plan (refinement)
labels: [plan, constraints, data-layer, types, localStorage, scope]
links:
  spec: specs/001-fast-food-ordering/spec.md
  ticket: null
  adr: null
  pr: null
files:
  - specs/001-fast-food-ordering/plan.md
  - specs/001-fast-food-ordering/contracts/data-catalog.md
tests:
  - Placeholder scan on plan.md (no unresolved template tokens)
---

## Prompt

Update plan.md to strictly keep data in src/data/ and types in src/types/, ensure cart state uses localStorage persistence, and remove any database, authentication, or payment gateway setup from Phase 1.

## Response snapshot

Updated `specs/001-fast-food-ordering/plan.md`:
- Storage/Technical Context now states: `localStorage` only (versioned `fastbite:cart:v1`,
  `fastbite:checkout:v1`, `fastbite:orders:v1`); all catalog/config data only in `src/data/*.json`,
  read only through `src/data/index.ts`; all shared interfaces only in `src/types/*.ts`; no database,
  ORM, migrations, server storage, external API, or backend.
- Dependencies/constraints explicitly exclude database clients, auth libraries, and payment SDKs;
  COD only with no payment step.
- Replaced "Scope Alignment" with "Phase 1 Exclusions (Hard Boundaries)": no database, no
  authentication/login/sessions/protected routes, no payment gateway, no admin dashboard; behavior
  consequences documented (status stays RECEIVED, store status from store.json, active areas only).
- Structure Decision enforces data/types placement and single JSON import seam.
- Constitution gates I/II/VI updated to reflect the hard boundaries; Complexity Tracking wording
  tightened.
- Aligned `contracts/data-catalog.md` type locations (PromoCode in `types/menu.ts`; cart types in
  `types/cart.ts`).

## Outcome

- ✅ Impact: Plan now strictly enforces src/data for data, src/types for types, localStorage cart persistence, and zero database/auth/payment setup.
- 🧪 Tests: Placeholder scan PASS.
- 📁 Files: specs/001-fast-food-ordering/plan.md, specs/001-fast-food-ordering/contracts/data-catalog.md
- 🔁 Next prompts: /sp.tasks to generate the Phase 1 task list.
- 🧠 Reflection: Kept the customer-facing store-status/availability behaviors verifiable via JSON config while removing all management/auth setup.

## Evaluation notes (flywheel)

- Failure modes observed: none
- Graders run and results (PASS/FAIL): placeholder scan PASS
- Prompt variant (if applicable): n/a
- Next experiment (smallest change to try): n/a
