# Tasks: SERNANP Metadata Probe

**Branch**: 002-sernanp-metadata-probe  
**Status**: Draft - corrected task decomposition pending Richard's review.

## Execution Rules

The specification, plan, research, data model and contracts define behavior. These tasks do not redefine them.

Implement only the task explicitly assigned by Richard. Stop after its changes and verification. File generation alone does not establish completion.

All tasks are initially unchecked. No parallel-execution or invented user-story markers are used.

Existing feature 001 tooling remains in place. Use JavaScript, Node.js 24.21.0, native ESM and the existing Jest/Babel, ESLint and Prettier configuration. No new dependencies, TypeScript, fixtures directory, retries or default timeout.

Source data and original body bytes remain unchanged. Unit tests use controlled data and mocks without live source requests.

Verification commands below run from the repository root in Windows PowerShell. Capture each exit code immediately. Do not run the live CLI merely to verify an implementation task.

**Purpose**: Verify design documents exist, resolve configuration, obtain explicit authorization before implementation  

- [ ] T001 [P] Pre-check that spec.md, plan.md, data-model.md, research.md exist in `specs/002-sernanp-metadata-probe/`
  - **Dependencies**: None
  - **FR/AS/SC**: N/A (pre-check)
  - **Observable Criteria**: All design documents present at paths verified by `.specify/scripts/powershell/setup-tasks.ps1`
  - **Verification**: Run `.\.specify\scripts\powershell\setup-tasks.ps1` and verify FEATURE_DIR resolves correctly; verify all doc files exist via `Test-Path`
  - **Stopping Boundary**: Any missing design document blocks this phase

**⚠️ REQUIRED**: Explicit authorization from Richard before Phase 1 implementation begins. This file does not authorize implementation; it documents the work required to implement the approved specification and plan.

---

## Phase 1: CLI Configuration and Argument Validation

**Purpose**: Build deterministic argument parsing and validation; reject invalid configuration before any source request  

### Implementation for Phase 1

- [ ] T002 [P] Implement CLI argument parser in `scripts/sernanp-metadata-probe.js` with support for `--timeout-ms` and `--help`
  - **Dependencies**: None (foundation task)
  - **FR/AS/SC**: FR-01, FR-14
  - **Observable Criteria**: `node scripts/sernanp-metadata-probe.js --help` prints usage; `node scripts/sernanp-metadata-probe.js --timeout-ms invalid` exits with code 2 and error message
  - **Verification**: Test exit code 2 for invalid arguments (missing, non-numeric, zero, negative, out of range); verify help displays correctly without requests
  - **Stopping Boundary**: All valid and invalid argument cases verified; T011 not yet implemented

- [ ] T003 [P] Implement CLI validation for `--timeout-ms` accepting only decimal integers from 1 through 2147483647 milliseconds
  - **Dependencies**: T002 (same file)
  - **FR/AS/SC**: FR-01, FR-14, SC-07
  - **Observable Criteria**: Values outside [1..2147483647] rejected with exit code 2; fractional/exponent signs/rejected; no default timeout selected
  - **Verification**: Test boundary values (1, 2147483647) accepted; values outside range rejected; non-numeric inputs rejected
  - **Stopping Boundary**: All numeric validation cases verified

---

## Phase 2: HTTP Request Module with Timeout Control

**Purpose**: Implement bounded HTTP requests with independent abort control for each layer  

### Implementation for Phase 2

- [ ] T004 [P] Implement `scripts/sernanp-request.js` to issue GET request with AbortController-based timeout from 1 through 2147483647 ms
  - **Dependencies**: None (foundation task)
  - **FR/AS/SC**: FR-01, FR-02, FR-10, FR-15, FR-16
  - **Observable Criteria**: Request succeeds or fails with no automatic retry; timeout recorded as explicit outcome; preserved body chunks available on interruption
  - **Verification**: Test successful completion, timeout before headers, timeout during body, network failure distinct from application timeout
  - **Stopping Boundary**: All request states (no_response, headers_received, body_complete) can be produced and verified

- [ ] T005 [P] Implement response state recording in `scripts/sernanp-request.js` capturing configured timeout, elapsed duration, last observed stage and all applicable findings
  - **Dependencies**: T004 (same file)
  - **FR/AS/SC**: FR-01, FR-02, FR-03, FR-10, FR-15, FR-16, FR-17
  - **Observable Criteria**: Record contains requested URL, httpStatus, responseUrl, contentType, elapsedMs (monotonic), lastObservedStage, findings array
  - **Verification**: Verify exact stage strings ("no_response", "headers_received", "body_complete"); verify overlapping findings for combined conditions
  - **Stopping Boundary**: All observable states from FR-04 verified

---

## Phase 3: Metadata Validation and Extraction

**Purpose**: Implement FR-20 deterministic recognition; extract available metadata without substitution  

### Implementation for Phase 3

- [ ] T006 [P] Implement `scripts/sernanp-metadata.js` to validate response against FR-20 conditions without coercion or normalization
  - **Dependencies**: None (foundation task)
  - **FR/AS/SC**: FR-04, FR-06, FR-19, SC-04, SC-09
  - **Observable Criteria**: Returns valid/invalid/not_run status; reasons array contains English program-defined codes; does not modify source values
  - **Verification**: Test each condition (HTTP success, JSON parse, root object, no error, id integer matching requested layer, nonempty name, type === "Feature Layer")
  - **Stopping Boundary**: All FR-20 conditions verified with valid and invalid examples for both layers

- [ ] T007 [P] Implement metadata extraction in `scripts/sernanp-metadata.js` mapping source paths to LandTrust properties without translation or normalization
  - **Dependencies**: T006 (same file)
  - **FR/AS/SC**: FR-05, FR-06, FR-07, SC-04
  - **Observable Criteria**: Extracts layerId, name, type, geometryType, spatialReference, extent, fields, capabilities, maxRecordCount, supportedQueryFormats, description, copyrightText from source object
  - **Verification**: Verify exact source path extraction; verify missing properties are null; verify whitespace preserved in name; verify nested objects preserved
  - **Stopping Boundary**: All mapped properties verified with sample responses

---

## Phase 4: Evidence Persistence with Exclusive Creation

**Purpose**: Implement exclusive directory and file creation preserving original response bytes  

### Implementation for Phase 4

- [ ] T008 [P] Implement `scripts/sernanp-evidence.js` to create evidence directory exclusively using recursive mkdir with `false`; fail on existing directory
  - **Dependencies**: None (foundation task)
  - **FR/AS/SC**: FR-09, FR-11, SC-02, SC-08
  - **Observable Criteria**: Creates `evidence/local/sernanp/<executionId>/`; fails if existing; parent directories created recursively; no timestamp characters in name
  - **Verification**: Verify exclusive creation with wx flag; verify existing directory causes failure; verify collision safety via UUID-based executionId
  - **Stopping Boundary**: Exclusive creation verified without overwrites

- [ ] T009 [P] Implement per-layer record writing to `layer-X.json` and body file `layer-X-body.bin` before layer record, then write execution.json last after both layers
  - **Dependencies**: T008 (same file)
  - **FR/AS/SC**: FR-02, FR-09, FR-10, SC-02, SC-06
  - **Observable Criteria**: Persists `execution.json`, `layer-1.json`, `layer-8.json`; persists body files as binary without reserialization; writes execution.json after both layer records
  - **Verification**: Verify fixed filenames regardless of source Content-Type; verify byte-for-byte preservation of received chunks; verify write order (body before record, execution last)
  - **Stopping Boundary**: Write order and exclusive creation verified

- [ ] T010 [P] Implement UTF-8 decoding on separate copy using `TextDecoder` with fatal=true and ignoreBOM=false; preserve original bytes separately
  - **Dependencies**: T009 (same file)
  - **FR/AS/SC**: FR-02, FR-04, FR-10
  - **Observable Criteria**: Decodes valid UTF-8 with fatal mode producing TypeError on invalid input; ignores initial BOM; preserves original bytes in body.bin file
  - **Verification**: Test decoding of multibyte characters, invalid UTF-8 (exception), BOM presence in raw file but absent in decoded copy
  - **Stopping Boundary**: Decoding behavior verified against research.md recommendations

---

## Phase 5: Offline Jest Tests for Core Components

**Purpose**: Implement deterministic unit tests; no live SERNANP requests  

### Implementation for Phase 5

- [ ] T011 [P] Implement CLI argument validation tests in `scripts/__tests__/sernanp-metadata-probe.test.js` covering missing, invalid, and boundary timeout values
  - **Dependencies**: None (foundation task)
  - **FR/AS/SC**: FR-14, SC-07, SC-08
  - **Observable Criteria**: Tests pass deterministically without network; tests verify exit code 2 for all invalid arguments
  - **Verification**: Run `jest scripts/__tests__/sernanp-metadata-probe.test.js` and verify all test assertions pass
  - **Stopping Boundary**: All CLI validation cases tested and verified

- [ ] T012 [P] Implement HTTP request tests in `scripts/__tests__/sernanp-request.test.js` covering timeout states, network failures, body chunks, interrupted streaming
  - **Dependencies**: None (foundation task)
  - **FR/AS/SC**: FR-01, FR-02, FR-03, FR-04, FR-10, FR-15, FR-16, FR-17, SC-01, SC-04
  - **Observable Criteria**: Tests pass with controlled mocks; verify all stage states; verify body chunk preservation on interruption
  - **Verification**: Run `jest scripts/__tests__/sernanp-request.test.js`; ensure mocking covers timeout during headers and during body reading
  - **Stopping Boundary**: All request states can be produced deterministically and verified

- [ ] T013 [P] Implement metadata validation tests in `scripts/__tests__/sernanp-metadata.test.js` covering all FR-20 conditions for both valid and invalid responses
  - **Dependencies**: None (foundation task)
  - **FR/AS/SC**: FR-06, FR-19, SC-04, SC-09
  - **Observable Criteria**: Tests pass with controlled JSON; verify valid/invalid status determinism
  - **Verification**: Run `jest scripts/__tests__/sernanp-metadata.test.js`; ensure all conditions are tested with both layers
  - **Stopping Boundary**: All FR-20 validation cases verified with valid and invalid samples

- [ ] T014 [P] Implement evidence persistence tests in `scripts/__tests__/sernanp-evidence.test.js` covering exclusive creation, write order, byte preservation, collision safety
  - **Dependencies**: None (foundation task)
  - **FR/AS/SC**: FR-02, FR-09, FR-10, SC-02, SC-06, SC-08
  - **Observable Criteria**: Tests pass deterministically with mocked filesystem; verify exact byte preservation; verify collision handling
  - **Verification**: Run `jest scripts/__tests__/sernanp-evidence.test.js`; verify body file byte-for-byte matches received chunks
  - **Stopping Boundary**: All persistence states verified, including empty and partial bodies

---

## Phase 6: Combined Offline Verification and Integration

**Purpose**: End-to-end verification without live requests; quality gates before authorization  

### Implementation for Phase 6

- [ ] T015 [P] Implement synthetic execution test in `scripts/__tests__/sernanp-metadata-probe.test.js` orchestrating request, metadata, and evidence with mocked data
  - **Dependencies**: T002, T004, T006, T009 (same directory structure allowed)
  - **FR/AS/SC**: SC-01, SC-02, SC-07, SC-08, SC-09
  - **Observable Criteria**: Synthetic run produces distinct execution records; independent layer outcomes; correct exit code for various combinations
  - **Verification**: Run `jest scripts/__tests__/sernanp-metadata-probe.test.js --runInBand` and verify complete synthetic flow
  - **Stopping Boundary**: Full end-to-end flow verified with valid, mixed, and invalid scenarios

- [ ] T016 [P] Implement two-layer orchestration test verifying independent outcomes, proper ordering (layer 1 then layer 8), and aggregate exit code calculation
  - **Dependencies**: T002, T004, T006
  - **FR/AS/SC**: FR-03, FR-15, SC-01, SC-04
  - **Observable Criteria**: Each layer processed independently; exit code reflects combined outcomes (0=both valid, 1=at least one invalid)
  - **Verification**: Test independent success/failure for all combinations; verify sequential processing order
  - **Stopping Boundary**: All two-layer outcome combinations verified

---

## Phase 7: Documentation and Live Research Execution Gate

**Purpose**: Document synthesis of evidence contract and establish explicit authorization gate  

### Implementation for Phase 7

- [ ] T017 [P] Generate `specs/002-sernanp-metadata-probe/contract-examples.md` with synthetic illustrative cases covering valid metadata, HTTP failures, timeout scenarios, invalid JSON, ArcGIS errors, wrong-layer responses
  - **Dependencies**: None (foundation task)
  - **FR/AS/SC**: FR-11, SC-02, SC-06
  - **Observable Criteria**: Examples describe observable behavior without fabricating real source observations; distinguishes synthetic from live evidence
  - **Verification**: Review document for clarity and coverage of requirement scenarios
  - **Stopping Boundary**: All notable failure and success patterns documented

- [ ] T018 [P] Cross-document consistency review linking specification, plan, data model, research and contract examples; verify no contradictions or missing mappings between design artifacts
  - **Dependencies**: None (foundation task)
  - **FR/AS/SC**: N/A (design review task)
  - **Observable Criteria**: All FR requirements traced through spec to implementation; all AS scenarios covered by tests; all SC criteria verifiable; no contradictions identified
  - **Verification**: Manual cross-document review; verify plan acceptance from Richard before proceeding
  - **Stopping Boundary**: No inconsistencies found; design documents reconcile

- [ ] T019 [P] Prepare explicit authorization request documenting completed tasks, verified tests and readiness for live research execution against approved SERNANP URLs
  - **Dependencies**: None (foundation task)
  - **FR/AS/SC**: SC-05 (authorization required before live research)
  - **Observable Criteria**: Authorization request specifies test coverage, identifies unresolved items if any, confirms compliance with all requirements and constitution principles
  - **Verification**: Await explicit authorization from Richard; confirm before running T020+
  - **Stopping Boundary**: Authorization received or explicitly refused

---

## Phase 8: Live Research Execution (Authorization Required)

**Purpose**: Execute against actual SERNANP sources; record real outcomes as research evidence  

- [ ] T020 [US1] Execute probe against layer 1 URL with explicit timeout authorization obtained from Richard
  - **Dependencies**: All tasks T001 through T018 completed; Phase 6 verification passed
  - **FR/AS/SC**: FR-01 through FR-20 (live execution); SC-05
  - **Observable Criteria**: Real evidence directory created at `evidence/local/sernanp/<executionId>/`; real HTTP response received or failure recorded; actual layer metadata (or lack thereof) observed
  - **Verification**: Compare evidence against `data-model.md` record structure; verify original response bytes available; verify no fabrication of unavailable facts
  - **Stopping Boundary**: Authorization revoked OR authorization confirmed and execution complete

- [ ] T021 [US1] Execute probe against layer 8 URL with explicit timeout authorization obtained from Richard (independent outcome from T020)
  - **Dependencies**: All tasks T001 through T018 completed; Phase 6 verification passed
  - **FR/AS/SC**: FR-01 through FR-20 (live execution); SC-05
  - **Observable Criteria**: Real evidence directory with independent outcome from T020's execution record
  - **Verification**: Compare outcomes between layers; verify no cross-contamination of failure modes
  - **Stopping Boundary**: Authorization revoked OR authorization confirmed and execution complete

---

## Phase 9: Acceptance Verification and Final Documentation

**Purpose**: Validate against success criteria, document results, prepare for future use  

### Implementation for Phase 9

- [ ] T022 [US1] Verify acceptance criteria SC-01 through SC-09 against implementation review; identify any uncovered requirement cases
  - **Dependencies**: All tasks completed or authorized live execution executed
  - **FR/AS/SC**: SC-01 through SC-09 (all requirements verified)
  - **Observable Criteria**: All success criteria satisfied; all FR-01 through FR-20 conditions verifiable through tests and design documents
  - **Verification**: Cross-check test coverage against requirement table in plan.md; verify no uncovered acceptance scenarios remain
  - **Stopping Boundary**: All SC criteria satisfied or explicitly deferred

- [ ] T023 [P] Update project documentation with feature overview, architecture summary, usage examples, and future enhancement suggestions in `docs/`
  - **Dependencies**: None (foundation task)
  - **FR/AS/SC**: N/A (documentation task)
  - **Observable Criteria**: Documentation file present with accurate information reflecting implementation decisions and results
  - **Verification**: Document content matches feature objectives and implementation approach
  - **Stopping Boundary**: Documentation complete and reviewed

- [ ] T024 [P] Run quickstart.md validation against implementation; confirm all Windows PowerShell commands work as documented
  - **Dependencies**: None (foundation task)
  - **FR/AS/SC**: SC-06 (distinguish synthetic from live evidence); plan.md quickstart section
  - **Observable Criteria**: All commands execute in reference environment; outputs match expected behavior
  - **Verification**: Execute quickstart.md instructions and verify each step completes successfully
  - **Stopping Boundary**: Quickstart validation passed

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 0 (Pre-check)**: No dependencies - starts immediately after feature creation
- **Phase 1 through T023**: Implementation tasks; T001 through T024 must complete in sequence with correct dependencies per task description
- **T020 and T021**: Authorized live execution only proceeds after all implementation tasks (T001-T019) complete AND Phase 6 verification passes

### Within Each User Story Area

- Tests written before implementation (T011 through T014, T015 through T016, T020 and T021)
- Implementation tasks ordered by dependencies
- Authorization required for live execution gates
- No automatic adaptation, retries or permanent-unavailability claims
- All evidence-based, deterministic behavior verified offline before live research

### Parallel Opportunities

- T002 through T010 (Phase 1 through Phase 4 implementation): Independent modules can work in parallel
- T011 through T016 (Phase 5 test suites): Can be implemented in parallel by different developers
- T020 and T021 (live execution): Authorized independently if authorization obtained after T019 review

---

## Open Questions and Deferrals

- **OQ-Resolved**: OQ-01 and OQ-02 from spec.md resolved as FR-20 minimum recognition rule and explicit timeout configuration; no defaults or fallbacks selected
- **Deferral**: Live execution authorization required before T020-T021; not an implementation blocker for offline testing phases
- **No Changes**: No changes to scope, dependencies, tooling or repository structure beyond these tasks

---

## Notes

- **[P]** tasks = different files, no internal phase dependencies within the same task group
- All user story tasks (T020-T024) remain unchecked awaiting authorization or readiness confirmation
- Implementation begins after Phase 0 verification; this file documents work required to complete the specification
- Tests must pass deterministically without live SERNANP requests before authorization for Phase 8
- No implementation, testing or source execution occurs unless explicitly authorized per task dependencies
