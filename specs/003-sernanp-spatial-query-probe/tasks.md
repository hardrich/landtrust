---
description: "Stage 1 tasks for candidate acquisition and observation"
---

# Tasks: SERNANP Point-Query Feasibility — Stage 1

**Input**: Accepted Stage 1 scope from [spec.md](./spec.md), [plan.md](./plan.md), [data-model.md](./data-model.md), [CLI contract](./contracts/cli.md), and [module contracts](./contracts/modules.md).

**Scope**: Candidate acquisition and structural observation for approved layers 1 and 8 only. Richard's acceptance covers this task breakdown and Stage 1 decisions. It does not authorize implementation or a live request. Any future live candidate acquisition requires separate explicit authorization.

**Out of scope**: Stages 2–4, geometry eligibility/topology, point derivation, projection or geometry dependencies, human candidate approval, point queries, and territorial or product conclusions. Do not modify Feature 002 behavior or evidence.

**Tests**: Deterministic offline tests are required by FR-017. All source access in tests must be controlled; tests make zero SERNANP requests and use only test-owned temporary storage or controlled filesystem substitutes.

**Organization**: One user story for Stage 1. Tasks are ordered by dependency and test-first within each module boundary.

## Phase 1: Stage 1 Candidate Acquisition and Observation (US1, Priority: P1)

**Goal**: Make one bounded, explicit-timeout GET attempt for each approved layer, in order 1 then 8, preserve available source bytes and facts in query-specific evidence, and report structural observations without geometry-validity or point-readiness claims.

**Independent Test**: With injected request, time, and filesystem dependencies, verify fixed approved request parameters, strict source-outcome distinctions, exact delivered-byte preservation, structural observations, exclusive persistence, sequential orchestration, accepted CLI exit behavior, and no live access from tests.

### Request Boundary

- [ ] T001 [US1] Add controlled offline request tests in `scripts/__tests__/sernanp-spatial-query-request.test.js` for the exact approved layer 1/8 URLs, GET with `URLSearchParams`, all fixed candidate parameters, one request per layer, explicit timeout behavior, observed HTTP facts, and expected failure with no response.
- [ ] T002 [US1] Implement the Stage 1 request boundary in `scripts/sernanp-spatial-query-request.js`: internally resolve only the approved layer endpoints, issue one GET using the accepted fixed parameters, enforce the explicit timeout through body reading, preserve every complete delivered chunk unchanged, apply the 16 MiB response threshold, and return observable request/body outcomes without decoding or interpreting JSON.

### Candidate Response Interpretation

- [ ] T003 [US1] Add controlled offline interpretation tests in `scripts/__tests__/sernanp-query-interpretation.test.js` for complete one-feature observation with each transfer-flag state (absent, false, true, invalid), valid empty response, zero-feature true/invalid transfer state, multiple features, HTTP failure with parseable JSON, malformed UTF-8/JSON, unexpected roots/rows/attributes, own ArcGIS `error`, missing versus explicit-null attributes, and safe descriptive geometry counts/extents without topology claims.
- [ ] T004 [US1] Implement candidate-acquisition structural interpretation in `scripts/sernanp-query-interpretation.js`: decode and parse only complete captured bodies, preserve original source values and transfer-flag state, report the documented response and geometry structure, and never infer topology validity, geometry eligibility, CRS suitability, or a derived point.

### Query-Specific Evidence

- [ ] T005 [US1] Add controlled offline persistence tests in `scripts/__tests__/sernanp-spatial-query-evidence.test.js` for the Feature 003 evidence layout, exact retained response-body bytes and unapproved extracted geometry snapshots, no-response and incomplete-body records, exclusive collisions, write/close failures, body/snapshot-before-record ordering, manifest-last ordering, preservation of earlier/partial files, and omission of unattempted layer records.
- [ ] T006 [US1] Implement Stage 1 evidence persistence in `scripts/sernanp-spatial-query-evidence.js`: create a unique stage directory exclusively, persist available response bodies and unapproved structural snapshots before referencing records, write attempted layer records and the manifest last, record stage-byte accounting and threshold outcomes supplied by orchestration, and preserve existing or partial files on failure without retry, repair, overwrite, or cleanup.

### CLI Orchestration and Reporting

- [ ] T007 [US1] Add deterministic offline orchestration and CLI-core tests in `scripts/__tests__/sernanp-spatial-query-probe.test.js` for strict Stage 1 arguments, help/configuration import safety, sequential non-overlapping layer attempts, independent explicit timeouts, source-failure persistence followed by the next attempt, local-failure stop behavior, stage-threshold prevention of the next request, exit codes 0/1/2, and manifest ordering.
- [ ] T008 [US1] Implement Stage 1 orchestration and direct-entry reporting in `scripts/sernanp-spatial-query-probe-core.js` and `scripts/sernanp-spatial-query-probe.js`: require `--stage candidate-acquisition --authorization-ref <id> --timeout-ms <milliseconds>`, validate configuration before identity/evidence/request work, attempt layers 1 then 8 sequentially, persist each available outcome before continuing, and apply the accepted exit-code contract. Keep imports side-effect free; the authorization reference records external approval but does not create or verify it.
- [ ] T009 [US1] Add an offline cross-module acceptance test in `scripts/__tests__/sernanp-spatial-query-probe.test.js` using the real request, interpretation, orchestration, and evidence modules with controlled source responses and test-owned storage; verify all accepted positive, empty, source-failure, malformed, transfer-state, byte-threshold, ordering, and persistence distinctions without network access.

### Stage 1 Review

- [ ] T010 [US1] Review Stage 1 implementation against FR-001, FR-002, FR-006, FR-007, FR-010, FR-011, FR-015, FR-016, the candidate-acquisition scenarios in FR-017, FR-019, FR-020, SC-002, SC-003, SC-006, and SC-007; run the focused offline tests plus repository lint and format checks, inspect the actual diff and Git status, and record offline verification in `specs/003-sernanp-spatial-query-probe/quickstart.md`. Do not run a live request or mark Feature 003 complete.

**Stage 1 checkpoint**: Stage 1 is complete only when its offline acceptance criteria, persistence/reporting behavior, and scoped review are verified. This checkpoint does not complete Feature 003, establish source availability or geometry eligibility, authorize a live request, or permit point queries.

## Dependencies and Execution Order

1. T001 → T002: request tests define the approved request boundary before implementation.
2. T003 → T004: interpretation tests define structural observation and failure states before implementation.
3. T005 → T006: evidence tests define byte preservation, write order, collisions, and failure behavior before implementation.
4. T007 → T008: orchestration tests define CLI, sequencing, timeout, persistence, and exit behavior before implementation.
5. T009 depends on T002, T004, T006, and T008. T010 depends on all preceding Stage 1 tasks.

No task in this file authorizes a SERNANP request. Any future live Stage 1 execution requires separate explicit authorization and an explicitly chosen timeout. Stages 2–4 require their own accepted specifications and review before task generation.

## Requirement Traceability

| Requirement or criterion | Tasks |
| --- | --- |
| FR-001, FR-002, FR-006, FR-007 | T001, T002, T007, T008, T010 |
| FR-010, FR-012, FR-015, FR-020 | T003, T004, T009, T010 |
| FR-011, FR-016 | T005, T006, T009, T010 |
| FR-017 | T001, T003, T005, T007, T009, T010 |
| FR-019, SC-002, SC-003, SC-006, SC-007 | T007, T008, T009, T010 |
