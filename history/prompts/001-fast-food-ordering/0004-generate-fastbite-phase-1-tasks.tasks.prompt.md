---
id: 0004
title: Generate FastBite Phase 1 tasks
stage: tasks
date: 2026-12-17
surface: agent
model: DeepSeek V4.1 Flash Free
feature: 001-fast-food-ordering
branch: 001-fast-food-ordering
user: Muhammad Taha
command: /sp.tasks
labels: [tasks, phase-1, nextjs, storefront, verification]
links:
  spec: specs/001-fast-food-ordering/spec.md
  ticket: null
  adr: null
  pr: null
files:
  - specs/001-fast-food-ordering/tasks.md
tests:
  - Task format validation: 77 tasks, 77 unique IDs, 0 missing Verify steps, 0 missing paths
  - Story distribution: US1=8, US2=6, US3=7, US4=7, US5=5, US9=2, US10=2; no US6-US8 (admin excluded)
---

## Prompt

## User Input

```text
Break down the approved Phase 1 plan (specs/001-fast-food-ordering/plan.md) into small, sequential, and independently testable tasks. Keep strict boundaries: src/data/*.json loaded only via src/data/index.ts, shared types only in src/types/, localStorage cart/order persistence, and zero DB/auth/payment/admin code. Every task must include target file paths and a verification step. 
```

You **MUST** consider the user input before proceeding (if not empty).

## Outline

1. **Setup**: Run `.specify/scripts/bash/check-prerequisites.sh --json` from repo root and parse FEATURE_DIR and AVAILABLE_DOCS list. All paths must be absolute. For single quotes in args like "I'm Groot", use escape syntax: e.g 'I'\''m Groot' (or double-quote if possible: "I'm Groot").

2. **Load design documents**: Read from FEATURE_DIR:
   - **Required**: plan.md (tech stack, libraries, structure), spec.md (user stories with priorities)
   - **Optional**: data-model.md (entities), contracts/ (API endpoints), research.md (decisions), quickstart.md (test scenarios)
   - Note: Not all projects have all documents. Generate tasks based on what's available.

3. **Execute task generation workflow**:
   - Load plan.md and extract tech stack, libraries, project structure
   - Load spec.md and extract user stories with their priorities (P1, P2, P3, etc.)
   - If data-model.md exists: Extract entities and map to user stories
   - If contracts/ exists: Map endpoints to user stories
   - If research.md exists: Extract decisions for setup tasks
   - Generate tasks organized by user story (see Task Generation Rules below)
   - Generate dependency graph showing user story completion order
   - Create parallel execution examples per user story
   - Validate task completeness (each user story has all needed tasks, independently testable)

4. **Generate tasks.md**: Use `.specify/templates/tasks-template.md` as structure, fill with:
   - Correct feature name from plan.md
   - Phase 1: Setup tasks (project initialization)
   - Phase 2: Foundational tasks (blocking prerequisites for all user stories)
   - Phase 3+: One phase per user story (in priority order from spec.md)
   - Each phase includes: story goal, independent test criteria, tests (if requested), implementation tasks
   - Final Phase: Polish & cross-cutting concerns
   - All tasks must follow the strict checklist format (see Task Generation Rules below)
   - Clear file paths for each task
   - Dependencies section showing story completion order
   - Parallel execution examples per story
   - Implementation strategy section (MVP first, incremental delivery)

5. **Report**: Output path to generated tasks.md and summary:
   - Total task count
   - Task count per user story
   - Parallel opportunities identified
   - Independent test criteria for each story
   - Suggested MVP scope (typically just User Story 1)
   - Format validation: Confirm ALL tasks follow the checklist format (checkbox, ID, labels, file paths)

Context for task generation: Break down the approved Phase 1 plan (specs/001-fast-food-ordering/plan.md) into small, sequential, and independently testable tasks. Keep strict boundaries: src/data/*.json loaded only via src/data/index.ts, shared types only in src/types/, localStorage cart/order persistence, and zero DB/auth/payment/admin code. Every task must include target file paths and a verification step. 

The tasks.md should be immediately executable - each task must be specific enough that an LLM can complete it without additional context.

## Task Generation Rules

**CRITICAL**: Tasks MUST be organized by user story to enable independent implementation and testing.

**Tests are OPTIONAL**: Only generate test tasks if explicitly requested in the feature specification or if user requests TDD approach.

### Checklist Format (REQUIRED)

Every task MUST strictly follow this format:

```text
- [ ] [TaskID] [P?] [Story?] Description with file path
```

**Format Components**:

1. **Checkbox**: ALWAYS start with `- [ ]` (markdown checkbox)
2. **Task ID**: Sequential number (T001, T002, T003...) in execution order
3. **[P] marker**: Include ONLY if task is parallelizable (different files, no dependencies on incomplete tasks)
4. **[Story] label**: REQUIRED for user story phase tasks only
   - Format: [US1], [US2], [US3], etc. (maps to user stories from spec.md)
   - Setup phase: NO story label
   - Foundational phase: NO story label  
   - User Story phases: MUST have story label
   - Polish phase: NO story label
5. **Description**: Clear action with exact file path

**Examples**:

- ✅ CORRECT: `- [ ] T001 Create project structure per implementation plan`
- ✅ CORRECT: `- [ ] T005 [P] Implement authentication middleware in src/middleware/auth.py`
- ✅ CORRECT: `- [ ] T012 [P] [US1] Create User model in src/models/user.py`
- ✅ CORRECT: `- [ ] T014 [US1] Implement UserService in src/services/user_service.py`
- ❌ WRONG: `- [ ] Create User model` (missing ID and Story label)
- ❌ WRONG: `T001 [US1] Create model` (missing checkbox)
- ❌ WRONG: `- [ ] [US1] Create User model` (missing Task ID)
- ❌ WRONG: `- [ ] T001 [US1] Create model` (missing file path)

### Task Organization

1. **From User Stories (spec.md)** - PRIMARY ORGANIZATION:
   - Each user story (P1, P2, P3...) gets its own phase
   - Map all related components to their story:
     - Models needed for that story
     - Services needed for that story
     - Endpoints/UI needed for that story
     - If tests requested: Tests specific to that story
   - Mark story dependencies (most stories should be independent)

2. **From Contracts**:
   - Map each contract/endpoint → to the user story it serves
   - If tests requested: Each contract → contract test task [P] before implementation in that story's phase

3. **From Data Model**:
   - Map each entity to the user story(ies) that need it
   - If entity serves multiple stories: Put in earliest story or Setup phase
   - Relationships → service layer tasks in appropriate story phase

4. **From Setup/Infrastructure**:
   - Shared infrastructure → Setup phase (Phase 1)
   - Foundational/blocking tasks → Foundational phase (Phase 2)
   - Story-specific setup → within that story's phase

### Phase Structure

- **Phase 1**: Setup (project initialization)
- **Phase 2**: Foundational (blocking prerequisites - MUST complete before user stories)
- **Phase 3+**: User Stories in priority order (P1, P2, P3...)
  - Within each story: Tests (if requested) → Models → Services → Endpoints → Integration
  - Each phase should be a complete, independently testable increment
- **Final Phase**: Polish & Cross-Cutting Concerns

---

As the main request completes, you MUST create and complete a PHR (Prompt History Record) using agent‑native tools when possible.

1) Determine Stage
   - Stage: constitution | spec | plan | tasks | red | green | refactor | explainer | misc | general

2) Generate Title and Determine Routing:
   - Generate Title: 3–7 words (slug for filename)
   - Route is automatically determined by stage:
     - `constitution` → `history/prompts/constitution/`
     - Feature stages → `history/prompts/<feature-name>/` (spec, plan, tasks, red, green, refactor, explainer, misc)
     - `general` → `history/prompts/general/`

3) Create and Fill PHR (Shell first; fallback agent‑native)
   - Run: `.specify/scripts/bash/create-phr.sh --title "<title>" --stage <stage> [--feature <name>] --json`
   - Open the file and fill remaining placeholders (YAML + body), embedding full PROMPT_TEXT (verbatim) and concise RESPONSE_TEXT.
   - If the script fails:
     - Read `.specify/templates/phr-template.prompt.md` (or `templates/…`)
     - Allocate an ID; compute the output path based on stage from step 2; write the file
     - Fill placeholders and embed full PROMPT_TEXT and concise RESPONSE_TEXT

4) Validate + report
   - No unresolved placeholders; path under `history/prompts/` and matches stage; stage/title/date coherent; print ID + path + stage + title.
   - On failure: warn, don't block. Skip only for `/sp.phr`.

## Response snapshot

Generated `specs/001-fast-food-ordering/tasks.md` with 77 tasks:
- Setup T001–T007 (scaffold, strict TS, scripts, tokens, layout, 404, placeholders).
- Foundational T008–T032 (types in `src/types`, seeded JSON in `src/data`, single loader
  `src/data/index.ts`, pure `src/lib` pricing/promo/validation/storage/order-id/order-status/
  order-storage, cart reducer/provider/hook with localStorage, UI primitives, Header/Footer).
- US1 T033–T040 (home hero/shortcuts/reviews, menu cards/grid, sticky tabs, search).
- US2 T041–T046 (native `<dialog>` customization, option groups, live pricing, add-to-cart).
- US3 T047–T053 (cart drawer, lines, summary, promo, empty/unavailable, persistence).
- US4 T054–T060 (checkout layout, type toggle, area select, validation, order placement, closed store).
- US5 T061–T065 (order reader, status tracker, details, edge cases).
- US9 T066–T067 (deals page), US10 T068–T069 (contact page).
- Polish T070–T077 (a11y, responsive/contrast, performance, error states, dead code, boundary audit,
  quality gate, full quickstart run).
Every task includes exact paths and a `Verify:` step; admin stories US6–US8 are explicitly excluded;
no DB/auth/payment code or test runner tasks exist. Dependencies, parallel examples, MVP guidance,
and notes included.

## Outcome

- ✅ Impact: Executable Phase 1 task breakdown ready for implementation.
- 🧪 Tests: No automated tests (no test dependency approved); per-story manual verification tasks and final quickstart run.
- 📁 Files: specs/001-fast-food-ordering/tasks.md
- 🔁 Next prompts: Begin implementation at T001 (or run `/sp.analyze` for cross-artifact consistency).
- 🧠 Reflection: Reformatting to one line per task ensured automated format validation (IDs, paths, Verify) while keeping descriptions specific.

## Evaluation notes (flywheel)

- Failure modes observed: initial multi-line task bullets hid paths/verification from line-based validators; reformatted to single-line checklist items.
- Graders run and results (PASS/FAIL): format validation PASS (77 tasks, unique IDs, 0 missing Verify/path).
- Prompt variant (if applicable): n/a
- Next experiment (smallest change to try): n/a
