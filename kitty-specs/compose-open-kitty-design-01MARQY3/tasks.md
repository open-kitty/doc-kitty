# Tasks: Compose Doc Kitty with Open Kitty Design

Mission `compose-open-kitty-design-01MARQY3`. Plan: [plan.md](plan.md). Spec: [spec.md](spec.md).

**Sequencing**:

- WP01, WP02 and WP09 have no dependencies, so they can start now.
- WP03 and WP04 follow WP02 (ADRs proposed).
- WP05 follows WP01 and WP02. WP06 follows WP05.
- WP07 documents WP03–WP06.
- **WP08 is blocked** on `@open-kitty/design` being published and on a 0.10.0 release. **WP10 is blocked** on WP08 and WP09 (the Operator: retire after item 7).

**MVP**: WP01 (licence cleanup) and WP02 (ADRs for the Architect).

## Subtask Index

| ID | Description | WP | Parallel |
|---|---|---|---|
| T001 | Correct the licence comments | WP01 | |
| T002 | Drop Swansea from every font stack | WP01 | |
| T003 | Re-capture the golden css.txt | WP01 | |
| T004 | Record the marks' provenance | WP01 | |
| T005 | Changelog fragment | WP01 | |
| T006 | Finalise ADR-0094 | WP02 | |
| T007 | Write ADR-0095: theme deck styling, deck-route injection, Persona base layout | WP02 | |
| T008 | Write ADR-0096: diagram sentinel coverage | WP02 | |
| T009 | Validate | WP02 | |
| T010 | Add Persona to BASE_KIND_LAYOUTS | WP03 | |
| T011 | Move the neutral Persona rules into the global component sheet | WP03 | |
| T012 | Tests | WP03 | |
| T013 | Changelog fragment | WP03 | |
| T014 | Add the PlantUML style block to the preamble | WP04 | |
| T015 | Pin the Mermaid variables and recolour the arrowheads | WP04 | |
| T016 | Build-lane guard test | WP04 | |
| T017 | Docs and fragment | WP04 | |
| T018 | Spike: `?url` CSS from a generated virtual module, in dev and build | WP05 | |
| T019 | Extend the contract and the merge | WP05 | |
| T020 | Create `virtual:doc-kitty/deck` | WP05 | |
| T021 | Make DeckLayout use the theme's lists | WP05 | |
| T022 | Move the Spec Kitty deck onto the field | WP05 | |
| T023 | Tests and fragment | WP05 | |
| T024 | Gate on the Architect's decision | WP06 | |
| T025 | Inject the route conditionally | WP06 | |
| T026 | Tests | WP06 | |
| T027 | Fragment | WP06 | |
| T028 | Update theming.md | WP07 | |
| T029 | Update consumer-setup.md | WP07 | |
| T030 | Validate | WP07 | |
| T031 | Check that it is unblocked | WP08 | |
| T032 | Supply-chain check | WP08 | |
| T033 | Switch both sites | WP08 | |
| T034 | Verify | WP08 | |
| T035 | Move the two molecules | WP09 | |
| T036 | Byte-identical check | WP09 | |
| T037 | Tests | WP09 | |
| T038 | Check that it is unblocked | WP10 | |
| T039 | Remove the theme and its export | WP10 | |
| T040 | Update the dependents | WP10 | |
| T041 | Migration guide and fragment | WP10 | |

## Work Packages

### WP01 – Spec Kitty theme licence cleanup (#533)

- **Prompt**: [tasks/WP01-spec-kitty-licence-cleanup.md](tasks/WP01-spec-kitty-licence-cleanup.md)
- **Requirements**: FR-008
- **Dependencies**: none
- **Subtasks**:

T001 Correct the licence comments (WP01)
T002 Drop Swansea from every font stack (WP01)
T003 Re-capture the golden css.txt (WP01)
T004 Record the marks' provenance (WP01)
T005 Changelog fragment (WP01)

### WP02 – Propose the deck/Persona ADR and the diagram ADR

- **Prompt**: [tasks/WP02-propose-adrs.md](tasks/WP02-propose-adrs.md)
- **Requirements**: FR-001, FR-004
- **Dependencies**: none
- **Subtasks**:

T006 Finalise ADR-0094 (WP02)
T007 Write ADR-0095: theme deck styling, deck-route injection, Persona base layout (WP02)
T008 Write ADR-0096: diagram sentinel coverage (WP02)
T009 Validate (WP02)

### WP03 – Persona as a base kind layout

- **Prompt**: [tasks/WP03-persona-base-layout.md](tasks/WP03-persona-base-layout.md)
- **Requirements**: FR-006
- **Dependencies**: WP02
- **Subtasks**:

T010 Add Persona to BASE_KIND_LAYOUTS (WP03)
T011 Move the neutral Persona rules into the global component sheet (WP03)
T012 Tests (WP03)
T013 Changelog fragment (WP03)

### WP04 – Diagram sentinel coverage for PlantUML and Mermaid

- **Prompt**: [tasks/WP04-diagram-sentinel-coverage.md](tasks/WP04-diagram-sentinel-coverage.md)
- **Requirements**: FR-007
- **Dependencies**: WP02
- **Subtasks**:

T014 Add the PlantUML style block to the preamble (WP04)
T015 Pin the Mermaid variables and recolour the arrowheads (WP04)
T016 Build-lane guard test (WP04)
T017 Docs and fragment (WP04)

### WP05 – Theme deck field, deck virtual module and DeckLayout defaults (#535)

- **Prompt**: [tasks/WP05-theme-deck-field.md](tasks/WP05-theme-deck-field.md)
- **Requirements**: FR-002, FR-003, FR-005
- **Dependencies**: WP01, WP02
- **Subtasks**:

T018 Spike: `?url` CSS from a generated virtual module, in dev and build (WP05)
T019 Extend the contract and the merge (WP05)
T020 Create `virtual:doc-kitty/deck` (WP05)
T021 Make DeckLayout use the theme's lists (WP05)
T022 Move the Spec Kitty deck onto the field (WP05)
T023 Tests and fragment (WP05)

### WP06 – Conditional deck-route injection

- **Prompt**: [tasks/WP06-deck-route-injection.md](tasks/WP06-deck-route-injection.md)
- **Requirements**: FR-004
- **Dependencies**: WP05
- **Subtasks**:

T024 Gate on the Architect's decision (WP06)
T025 Inject the route conditionally (WP06)
T026 Tests (WP06)
T027 Fragment (WP06)

### WP07 – Theme contract and consumer docs

- **Prompt**: [tasks/WP07-contract-docs.md](tasks/WP07-contract-docs.md)
- **Requirements**: FR-011
- **Dependencies**: WP03, WP04, WP05, WP06
- **Subtasks**:

T028 Update theming.md (WP07)
T029 Update consumer-setup.md (WP07)
T030 Validate (WP07)

### WP08 – Doc Kitty's own sites on openKittyTheme (blocked)

- **Prompt**: [tasks/WP08-sites-on-open-kitty-theme.md](tasks/WP08-sites-on-open-kitty-theme.md)
- **Requirements**: FR-009
- **Dependencies**: WP07
- **Subtasks**:

T031 Check that it is unblocked (WP08)
T032 Supply-chain check (WP08)
T033 Switch both sites (WP08)
T034 Verify (WP08)

### WP09 – Move ReferenceItem and RelatedCard into core components

- **Prompt**: [tasks/WP09-move-shared-molecules.md](tasks/WP09-move-shared-molecules.md)
- **Requirements**: FR-010
- **Dependencies**: none
- **Subtasks**:

T035 Move the two molecules (WP09)
T036 Byte-identical check (WP09)
T037 Tests (WP09)

### WP10 – Retire the Spec Kitty theme (blocked)

- **Prompt**: [tasks/WP10-retire-spec-kitty-theme.md](tasks/WP10-retire-spec-kitty-theme.md)
- **Requirements**: FR-010
- **Dependencies**: WP08, WP09
- **Subtasks**:

T038 Check that it is unblocked (WP10)
T039 Remove the theme and its export (WP10)
T040 Update the dependents (WP10)
T041 Migration guide and fragment (WP10)
