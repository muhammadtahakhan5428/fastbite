<!--
SYNC IMPACT REPORT
==================
Version change: (unratified template) → 1.0.0
Bump rationale: Initial ratification. First concrete version of the constitution; no prior
governed version existed to be backward compatible with.

Modified principles:
  - [PRINCIPLE_1_NAME]  → I. Approved Stack & Simplicity (NON-NEGOTIABLE)
  - [PRINCIPLE_2_NAME]  → II. Modular Architecture
  - [PRINCIPLE_3_NAME]  → III. Code Quality
  - [PRINCIPLE_4_NAME]  → IV. Error Handling & Resilience
  - [PRINCIPLE_5_NAME]  → V. UI/UX Standards
  - [PRINCIPLE_6_NAME]  → VI. Scope Discipline
  - [PRINCIPLE__DESCRIPTION] → VII. Verification First (NON-NEGOTIABLE)

Added sections:
  - Technology & Dependency Constraints (was [SECTION_2_NAME])
  - Development Workflow & Quality Gates (was [SECTION_3_NAME])
  - Governance (populated from [GOVERNANCE_RULES])

Removed sections:
  - None.

Templates requiring updates:
  ✅ .specify/templates/plan-template.md      (Constitution Check gates filled in)
  ✅ .specify/templates/spec-template.md      (mandatory Verification Plan section)
  ✅ .specify/templates/tasks-template.md     (verification + modularity task coverage)
  ✅ .opencode/command/sp.constitution.md     (no agent-specific references found)
  ✅ opencode.md                              (points at this constitution; still accurate)

Follow-up TODOs:
  - TODO(PROJECT_NAME): "Speckitplus" was inferred from the repository directory name; no
    README or product doc exists yet. Rename the title if the product ships under another name.
-->

# Speckitplus Constitution

## Core Principles

### I. Approved Stack & Simplicity (NON-NEGOTIABLE)

Use only the approved project stack and its already-declared dependencies.

- The approved stack is the one recorded in the feature plan's Technical Context (or the
  repository README once it exists). It MUST be treated as the single source of truth.
- FastBite's approved stack (amended 2026-12-20): Next.js App Router + React + TypeScript +
  Tailwind CSS; FastAPI + Pydantic v2 + SQLAlchemy 2 + Alembic + Uvicorn; Neon Postgres for
  catalog, store config, delivery areas, promos, and orders; MySQL for contact messages only;
  ImageKit for image auth/upload. Browser code calls FastAPI only; local `src/data` JSON is a
  development fallback, not the production data source.
- New runtime, build, or tooling dependencies MUST NOT be added unless the user explicitly
  requests them. If a dependency appears necessary, stop and ask, stating: the package, why
  the language standard library and existing dependencies are insufficient, the added
  bundle/maintenance/security cost, and the rejected alternative.
- Prefer platform built-ins and the smallest API surface that satisfies the requirement
  (YAGNI). Speculative configuration, plugin stacks, and "just in case" libraries are
  prohibited.
- Framework migrations, language swaps, and architectural rewrites MUST NOT be bundled into
  feature work.

**Rationale**: Every dependency is a permanent maintenance, security, and onboarding cost.
A small, boring stack keeps the project auditable and keeps upgrade work predictable.

### II. Modular Architecture

Keep code strictly modular with explicit separation of concerns.

- Structure/markup, styling, business logic, and data/API access MUST live in dedicated
  files or modules. A single file MUST NOT mix all four concerns.
- Data and API access MUST be isolated behind a dedicated layer (for example `services/`,
  `api/`, `data/`, or `lib/`). UI and business logic MUST NOT call network, storage, or
  third-party SDK primitives directly.
- Each module MUST have one reason to change and one clear responsibility; compose modules
  rather than duplicating their behavior.
- Modules MUST communicate through explicit exports/interfaces. Reaching into another
  module's internal state or private helpers is prohibited.
- Shared helpers MUST live in one canonical location. Copy-pasted forks of the same logic
  MUST be consolidated when touched.
- Monolithic single-file implementations are rejected at review and MUST be split before the
  task is marked complete.

**Rationale**: Separated layers are independently testable, replaceable, and reviewable.
Mixed-concern files are where regressions and hidden coupling accumulate.

### III. Code Quality

Write clean, readable, self-documenting code.

- Names MUST be meaningful and pronounceable. Variables, functions, and files describe
  intent; abbreviations, encodings, and single letters are prohibited except for
  conventional loop indices.
- Self-documenting code is the default. Comments MUST explain *why* a decision was made,
  never restate *what* the code already says.
- Dead code MUST be deleted, not commented out. Unused imports, variables, exports, flags,
  and styles MUST be removed in the same change that orphans them.
- No premature abstraction: introduce a shared abstraction when a pattern repeats for the
  third time, not the first.
- Functions MUST do one thing. Use guard clauses to avoid deep nesting, and keep units small
  enough to read without scrolling.
- Project-configured formatting and linting MUST pass before a task is marked complete.

**Rationale**: Readable code is cheaper to change than clever code. Deleting dead code
prevents future readers from trusting paths that no longer run.

### IV. Error Handling & Resilience

Handle edge cases gracefully; never crash and never fail silently.

- Every user-facing flow MUST define behavior for: empty state, loading state, invalid
  input, and failure (network, API, storage, or permission error).
- Inputs MUST be validated at the boundary. External data (API responses, storage, URL
  parameters, user input) MUST NOT be trusted or assumed well-formed.
- Failed requests MUST be caught, surfaced to the user in plain language, and logged with
  enough context to diagnose. Empty catch blocks, swallowed promises, and unhandled
  rejections are prohibited.
- A single failed request, missing field, or malformed payload MUST NOT crash the app or
  render a blank screen. Degrade gracefully with fallbacks, partial data, or a retry path.
- Normal operation MUST leave the console free of errors and warnings.
- Error states MUST preserve user input wherever recovery is possible.

**Rationale**: Users hit empty accounts, flaky networks, and bad data on day one. Resilience
is a feature, not a hardening pass.

### V. UI/UX Standards

Enforce mobile-first responsiveness, clean spacing, and accessible contrast.

- Implement for the smallest supported viewport first, then scale up with `min-width`
  breakpoints.
- Layouts MUST remain usable without horizontal scrolling from 320px to 1440px, and
  interactive targets MUST be at least 44×44px.
- Spacing, color, typography, radius, and elevation MUST come from shared design tokens. Hard
  coded one-off values in views are prohibited.
- Contrast MUST meet WCAG 2.1 AA (4.5:1 for body text, 3:1 for large text and UI
  boundaries). Color alone MUST NOT convey meaning.
- Every interactive element MUST be keyboard reachable with a visible focus state. Images
  MUST have alternative text and form fields MUST have labels.
- Each view MUST have one clear primary action and consistent component patterns.

**Rationale**: Mobile-first and token-driven UI prevents retrofit work, and accessibility is
a correctness requirement rather than a polish item. This principle governs any user-facing
surface (web, mobile, desktop); backend-only work inherits its user-facing message clarity.

### VI. Scope Discipline

Change only what the current task requires.

- Modify only files directly relevant to the current task or spec. Every changed file MUST
  be justifiable against that task.
- Refactoring, reformatting, renaming, or "cleaning up" unrelated working code in the same
  change is prohibited. Land it as its own explicitly requested task.
- Drive-by dependency bumps, config edits, and style rewrites are prohibited.
- If the required change would break an unrelated feature, stop and report the conflict
  instead of proceeding.
- Code you did not author and do not understand MUST NOT be deleted or altered without
  explicit approval.

**Rationale**: Minimal diffs keep reviews honest and keep regressions attributable. Unrelated
edits hide the change that actually mattered.

### VII. Verification First (NON-NEGOTIABLE)

No feature is complete until it has been verified.

- Every feature and task MUST list explicit verification steps before implementation starts:
  exact commands, URLs, inputs, and expected outcomes, or automated tests.
- Verification MUST cover the happy path plus at least one empty, invalid, or failure case
  for each user-facing flow.
- Automated tests MUST be added when the project has a test harness or the specification
  requests them. Otherwise manual verification steps MUST be recorded in the task list.
- Completion MUST NOT be claimed from code reading alone. Run the build, lint, tests, and the
  affected flows, and record the observed result.
- Adjacent flows touched by the change MUST be checked for regressions.
- When verification cannot run (missing environment, credentials, or device), say so
  explicitly and mark the work unverified rather than complete.

**Rationale**: Unverified work is unshipped work. Recording the exact check makes the result
reproducible by the next person.

## Technology & Dependency Constraints

- The approved stack and versions are declared in the feature plan's Technical Context. That
  declaration is authoritative for implementation.
- Adding any dependency requires explicit user approval, recorded in the plan's Complexity
  Tracking table or in an ADR, including the cost and the rejected simpler alternative.
- Secrets and tokens MUST NOT be hardcoded. Use environment configuration (`.env`) and
  document required variables.
- Public interfaces (API routes, function contracts, data shapes) MUST NOT be invented. When
  a contract is missing, ask a targeted clarifying question instead of guessing.
- Version pinning, lockfiles, and existing build configuration MUST be left intact unless the
  task is explicitly about them.

## Development Workflow & Quality Gates

Work proceeds through: clarify → specify → plan → tasks → implement → verify.

- **Plan gate**: `plan.md` MUST contain a completed Constitution Check covering all seven
  principles. Any violation MUST be justified in the Complexity Tracking table; unjustified
  violations block the plan.
- **Task gate**: Every user story phase MUST include tasks for modular file placement, error
  and empty-state handling, and verification. A story with no verification task is
  incomplete.
- **Implementation gate**: Formatting and linting pass, no dead code or debug leftovers, no
  new dependencies without approval, and no unrelated files touched.
- **Definition of Done**: Acceptance scenarios pass; edge cases handled; verification steps
  executed and their results recorded; diff limited to task-relevant files.
- **Review gate**: Reviewers check the diff against Principles I–VII and reject changes that
  mix concerns, exceed scope, or lack verification evidence.

## Governance

- **Supremacy**: This constitution supersedes personal preference, existing habit, and any
  conflicting repository documentation. When guidance conflicts, the constitution wins. If a
  principle itself is wrong, amend it here rather than working around it.
- **Amendments**: Changes MUST be proposed as a pull request to
  `.specify/memory/constitution.md` that includes the rationale, the updated Sync Impact
  Report, and updates to every affected template or command file. Amendments require
  approval from the repository owner/maintainer before merge.
- **Versioning**: Semantic versioning applies to this document.
  - MAJOR: a principle is removed or redefined in a backward-incompatible way.
  - MINOR: a principle or section is added, or guidance is materially expanded.
  - PATCH: clarifications, wording, and typo fixes with no semantic change.
  Version, Ratified, and Last Amended MUST be updated together.
- **Compliance review**: `/sp.plan`, `/sp.tasks`, and `/sp.analyze` MUST validate artifacts
  against this constitution. Constitution violations are CRITICAL findings and MUST be fixed
  or explicitly justified before merge. The constitution is re-read at the start of each
  planning cycle and reviewed for drift at each release.
- **Runtime guidance**: Agent and contributor behavior is defined in `opencode.md`; templates
  under `.specify/templates/` MUST stay consistent with this document.

**Version**: 1.1.0 | **Ratified**: 2026-12-17 | **Last Amended**: 2026-12-20

**Amendment 1.1.0 (2026-12-20)**: Updated Technology & Dependency Constraints to record the
owner-approved full-stack migration to Next.js + FastAPI, Neon Postgres, MySQL contact storage,
and ImageKit. Core principles I-VII are unchanged.
