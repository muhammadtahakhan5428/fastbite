# speckitplus Development Guidelines

Auto-generated from all feature plans. Last updated: 2026-12-17

## Active Technologies

- TypeScript 5.x (`strict`), Node.js 20+ (verified on v25.9.0 locally), npm 11.x
- Next.js 16 (App Router, React 19), Tailwind CSS 4 (`@theme` tokens)
- Browser `localStorage` (versioned cart + order keys); static JSON catalog in `src/data`
- No backend, auth, admin, payment gateway, or test framework in Phase 1 (001-fast-food-ordering)

## Project Structure

```text
src/
├── app/          # App Router pages (thin compositions only)
├── components/   # layout/ menu/ cart/ checkout/ order/ contact/ ui/
├── context/      # CartProvider + cartReducer
├── hooks/        # useCart, useLocalStorageState
├── lib/          # pure business logic (pricing, promo, validation, order-*, storage, format)
├── data/         # static JSON catalog + typed loader (index.ts)
└── types/        # strict shared TypeScript interfaces
public/images/food/   # WebP food assets + placeholder.svg
specs/001-fast-food-ordering/  # spec, plan, research, data-model, contracts, quickstart
```

## Commands

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck  # tsc --noEmit
npm run lint       # eslint .
npm run build
npm run start
```

No `npm test` script exists in Phase 1 (no test runner dependency). Verification is manual per
`specs/001-fast-food-ordering/quickstart.md` plus typecheck/lint/build.

## Code Style

- Strict TypeScript; no `any` in exported or application signatures.
- Money is integer minor units; format only via `src/lib/format.ts`.
- Business logic stays out of pages/components (`src/lib`); JSON imports only inside
  `src/data/index.ts`.
- Mobile-first Tailwind with design tokens from `src/app/globals.css`; no raw hex values in components.
- Accessibility: native `<dialog>` for modal/drawer, 44×44px targets, WCAG 2.1 AA contrast.

## Recent Changes

- 001-fast-food-ordering: Planned Next.js 16 + TypeScript + Tailwind 4 Phase 1 storefront with
  static JSON data, Context/localStorage cart, localStorage order store, and 7 public routes.

<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
