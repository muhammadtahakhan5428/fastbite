---
id: 0001
title: Ratify project constitution v1.0.0
stage: constitution
date: 2026-12-17
surface: agent
model: DeepSeek V4.1 Flash Free
feature: none
branch: main
user: Muhammad Taha
command: /constitution
labels: [constitution, governance, principles, initial-ratification]
links:
  spec: null
  ticket: null
  adr: null
  pr: null
files:
  - .specify/memory/constitution.md
  - .specify/templates/plan-template.md
  - .specify/templates/spec-template.md
  - .specify/templates/tasks-template.md
tests:
  - Manual validation: no unexplained bracket tokens, no vague "should", no trailing whitespace
---

## Prompt

## User Input

```text
/constitution Create a strict, practical project constitution based on these core engineering principles:

1. Tech Stack & Simplicity: Stick strictly to the approved project stack and avoid installing extra dependencies or frameworks unless explicitly requested.
2. Modular Architecture: Keep code strictly modular with clean separation of concerns (separate structure, styling, business logic, and data/API layers into dedicated files). No monolithic single-file code.
3. Code Quality: Write clean, readable, self-documenting code with meaningful variable/function names. Remove dead code and avoid unnecessary abstractions.
4. Error Handling & Resilience: Always handle edge cases gracefully (empty states, invalid inputs, failed requests) without crashing the app or leaving silent console errors.
5. UI/UX Standards (if frontend): Enforce mobile-first responsiveness, clean spacing, accessible contrast, and consistent design tokens across all views.
6. Scope Discipline: Only modify files directly relevant to the current task. Never refactor or break unrelated working code.
7. Verification First: Every feature must include clear verification steps (manual checks or tests) before being marked complete.
```

You **MUST** consider the user input before proceeding (if not empty).

## Outline

You are updating the project constitution at `.specify/memory/constitution.md`. This file is a TEMPLATE containing placeholder tokens in square brackets (e.g. `[PROJECT_NAME]`, `[PRINCIPLE_1_NAME]`). Your job is to (a) collect/derive concrete values, (b) fill the template precisely, and (c) propagate any amendments across dependent artifacts.

Follow this execution flow:

1. Load the existing constitution template at `.specify/memory/constitution.md`.
   - Identify every placeholder token of the form `[ALL_CAPS_IDENTIFIER]`.
   **IMPORTANT**: The user might require less or more principles than the ones used in the template. If a number is specified, respect that - follow the general template. You will update the doc accordingly.

2. Collect/derive values for placeholders:
   - If user input (conversation) supplies a value, use it.
   - Otherwise infer from existing repo context (README, docs, prior constitution versions if embedded).
   - For governance dates: `RATIFICATION_DATE` is the original adoption date (if unknown ask or mark TODO), `LAST_AMENDED_DATE` is today if changes are made, otherwise keep previous.
   - `CONSTITUTION_VERSION` must increment according to semantic versioning rules:
     - MAJOR: Backward incompatible governance/principle removals or redefinitions.
     - MINOR: New principle/section added or materially expanded guidance.
     - PATCH: Clarifications, wording, typo fixes, non-semantic refinements.
   - If version bump type ambiguous, propose reasoning before finalizing.

3. Draft the updated constitution content:
   - Replace every placeholder with concrete text (no bracketed tokens left except intentionally retained template slots that the project has chosen not to define yet—explicitly justify any left).
   - Preserve heading hierarchy and comments can be removed once replaced unless they still add clarifying guidance.
   - Ensure each Principle section: succinct name line, paragraph (or bullet list) capturing non-negotiable rules, explicit rationale if not obvious.
   - Ensure Governance section lists amendment procedure, versioning policy, and compliance review expectations.

4. Consistency propagation checklist (convert prior checklist into active validations):
   - Read `.specify/templates/plan-template.md` and ensure any "Constitution Check" or rules align with updated principles.
   - Read `.specify/templates/spec-template.md` for scope/requirements alignment—update if constitution adds/removes mandatory sections or constraints.
   - Read `.specify/templates/tasks-template.md` and ensure task categorization reflects new or removed principle-driven task types (e.g., observability, versioning, testing discipline).
   - Read each command file in `.specify/templates/commands/*.md` (including this one) to verify no outdated references (agent-specific names like CLAUDE only) remain when generic guidance is required.
   - Read any runtime guidance docs (e.g., `README.md`, `docs/quickstart.md`, or agent-specific guidance files if present). Update references to principles changed.

5. Produce a Sync Impact Report (prepend as an HTML comment at top of the constitution file after update):
   - Version change: old → new
   - List of modified principles (old title → new title if renamed)
   - Added sections
   - Removed sections
   - Templates requiring updates (✅ updated / ⚠ pending) with file paths
   - Follow-up TODOs if any placeholders intentionally deferred

6. Validation before final output:
   - No remaining unexplained bracket tokens.
   - Version line matches report.
   - Dates ISO format YYYY-MM-DD.
   - Principles are declarative, testable, and free of vague language ("should" → replace with MUST/SHOULD rationale where appropriate).

7. Write the completed constitution back to `.specify/memory/constitution.md` (overwrite).

8. Output a final summary to the user with:
   - New version and bump rationale.
   - Any files flagged for manual follow-up.
   - Suggested commit message (e.g., `docs: amend constitution to vX.Y.Z (principle additions + governance update)`).

Formatting & Style Requirements:

- Use Markdown headings exactly as in the template (do not demote/promote levels).
- Wrap long rationale lines to keep readability (<100 chars ideally) but do not hard enforce with awkward breaks.
- Keep a single blank line between sections.
- Avoid trailing whitespace.

If the user supplies partial updates (e.g., only one principle revision), still perform validation and version decision steps.

If critical info missing (e.g., ratification date truly unknown), insert `TODO(<FIELD_NAME>): explanation` and include in the Sync Impact Report under deferred items.

Do not create a new template; always operate on the existing `.specify/memory/constitution.md` file.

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

Created Speckitplus Constitution v1.0.0 (ratified 2026-12-17) with 7 principles:
I. Approved Stack & Simplicity (NON-NEGOTIABLE), II. Modular Architecture, III. Code Quality,
IV. Error Handling & Resilience, V. UI/UX Standards, VI. Scope Discipline,
VII. Verification First (NON-NEGOTIABLE); plus Technology & Dependency Constraints,
Development Workflow & Quality Gates, and Governance sections. Prepended a Sync Impact
Report. Propagated principles into plan-template (7 Constitution Check gates), spec-template
(mandatory Verification Plan + edge-case prompts), and tasks-template (verification task per
user story, design tokens and state components in Setup, scoped cleanup). Flagged
TODO(PROJECT_NAME) since "Speckitplus" was inferred from the repo folder name.

## Outcome

- ✅ Impact: Project constitution ratified from template placeholders to v1.0.0 and synced across plan/spec/tasks templates.
- 🧪 Tests: Manual validation passed (no unexplained bracket tokens, no vague "should", no trailing whitespace, ISO dates).
- 📁 Files: .specify/memory/constitution.md, .specify/templates/plan-template.md, .specify/templates/spec-template.md, .specify/templates/tasks-template.md
- 🔁 Next prompts: Confirm project name; run /sp.specify for the first feature.
- 🧠 Reflection: Fresh scaffold had no README/specs/commands dir; commands live in .opencode/command/ and contain no agent-specific references.

## Evaluation notes (flywheel)

- Failure modes observed: none
- Graders run and results (PASS/FAIL): validation PASS
- Prompt variant (if applicable): n/a
- Next experiment (smallest change to try): n/a
