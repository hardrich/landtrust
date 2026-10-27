# Tasks: SERNANP Metadata Probe

**Branch**: 002-sernanp-metadata-probe
**Status**: Accepted and complete after T017 review by Richard.

## Context and Execution Rules

The specification, plan and task decomposition have been accepted by Richard. Task completion and final feature acceptance are recorded below.

The authoritative planning artifacts are:

- [Specification](./spec.md)
- [Plan](./plan.md)
- [Research](./research.md)
- [Data model](./data-model.md)
- [Synthetic contract examples](./contract-examples.md)
- [CLI contract](./contracts/cli.md)
- [Module interfaces](./contracts/modules.md)
- [Quickstart](./quickstart.md)
- [Specification checklist](./checklists/requirements.md)

These tasks organize the accepted design; they do not redefine it.

Implement only the task explicitly assigned by Richard. Stop after its changes and verification. Generated code alone does not establish completion.

Mark a task complete only when its acceptance criteria have been verified. No parallel-execution or invented user-story markers are used.

Use JavaScript, Node.js 24.21.0, native ESM and the existing npm, Jest/Babel, ESLint and Prettier setup. Do not introduce dependencies, TypeScript, fixture directories, automatic retries or a default timeout.

LandTrust property names and maintained documentation use English. Preserve source values and original response-body bytes without translation, trimming, coercion or normalization.

Tests use controlled data and mocks. No implementation task authorizes live source requests.

Run verification commands from the repository root in Windows PowerShell. Capture each command's exit code immediately. A failed check must be reported accurately; do not continue into another task to repair it without assignment.

## Phase 1: Readiness

- [x] T001 Verify implementation readiness without changing files
  - **Dependencies**: None.
  - **Files**: Read-only review of the nine planning artifacts listed above and applicable repository instructions.
  - **Work**: Confirm the current branch, feature-pointer resolution, runtime versions, existing tooling and proposed repository-root source and test paths. Read the complete applicable contracts before implementation.
  - **Acceptance**: The active feature resolves to `specs/002-sernanp-metadata-probe/`; required planning artifacts exist; the environment matches the accepted baseline or discrepancies are explicitly reported.
  - **Verification**: Report actual branch, pointer resolution, `node --version`, `npm.cmd --version` and `git status --short --untracked-files=all`. Do not reinstall dependencies or rerun setup scripts that overwrite planning artifacts.
  - **Stopping boundary**: No file changes, code generation, tests against live sources or implementation. Await explicit assignment of the next task.

## Phase 2: Metadata Interpretation

- [x] T002 Implement strict response decoding and JSON parsing with offline tests
  - **Dependencies**: T001.
  - **Files**: `scripts/sernanp-metadata.js`; `scripts/__tests__/sernanp-metadata.test.js`.
  - **Work**: Implement the documented interpretation stages using a separate copy of complete body bytes. Use UTF-8 `TextDecoder` with `fatal: true` and `ignoreBOM: false`. Preserve the original bytes. Incomplete bodies do not enter decoding or JSON parsing.
  - **Acceptance**: Decoding and parsing states follow `data-model.md`. Invalid UTF-8 and invalid JSON produce their distinct findings. An initial BOM affects only decoded interpretation. No source values are normalized.
  - **Verification**: Run `npm.cmd test -- --runInBand --runTestsByPath scripts/__tests__/sernanp-metadata.test.js`. Cover valid Unicode, invalid UTF-8, a UTF-8 BOM, malformed JSON, an empty complete body and an incomplete body.
  - **Stopping boundary**: No network, filesystem persistence, CLI implementation or metadata recognition beyond this task.

- [x] T003 Implement FR-20 recognition, validation reasons and metadata findings with offline tests
  - **Dependencies**: T002.
  - **Files**: `scripts/sernanp-metadata.js`; `scripts/__tests__/sernanp-metadata.test.js`.
  - **Work**: Apply the exact FR-20 rule and documented validation-reason catalog. Evaluate all applicable reasons in catalog order. Use own-property checks without coercion. Preserve overlapping HTTP, ArcGIS and metadata findings.
  - **Acceptance**: `metadataValidation` contains the documented status and reasons array. Incomplete, undecoded or unparsed content produces `not_run` with no validation reasons. Root-structure failures skip property-specific checks. Invalid and mismatching layer IDs are mutually exclusive reasons. Each invalid validation result produces one `metadata_invalid` finding.
  - **Verification**: Run the metadata test file. Cover both requested layer IDs, unsuccessful HTTP status with parseable content, non-object roots, an own `error` property with null or false values, invalid and mismatching IDs, invalid names, wrong types and multiple simultaneous failures.
  - **Stopping boundary**: Do not change the recognition rule, finding catalog or source-access policy.

- [x] T004 Implement exact metadata extraction with offline tests
  - **Dependencies**: T003.
  - **Files**: `scripts/sernanp-metadata.js`; `scripts/__tests__/sernanp-metadata.test.js`.
  - **Work**: Implement all mappings from `data-model.md`: `layerId`, `layerName`, `layerType`, `geometryType`, `spatialReference`, `sourceSpatialReference`, `extent`, `fields`, `capabilities`, `maxRecordCount`, `supportedQueryFormats`, `supportsPagination`, `description` and `copyrightText`.
  - **Acceptance**: Extract values from parsed non-array objects even when recognition is invalid. Preserve returned identity separately from requested identity. Missing paths become null. Nested traversal follows the contract. Do not infer spatial reference from extent or infer source dates from consultation time.
  - **Verification**: Run the metadata test file. Cover every mapping, absent and explicit-null properties, nested paths, original whitespace, unexpected source types, wrong-layer responses and unchanged input bytes.
  - **Stopping boundary**: No new extracted properties, inferred values, network requests or persistence.

## Phase 3: Evidence Persistence

- [x] T005 Implement exclusive execution-directory preparation with offline tests
  - **Dependencies**: T001.
  - **Files**: `scripts/sernanp-evidence.js`; `scripts/__tests__/sernanp-evidence.test.js`.
  - **Work**: Prepare the approved parent path recursively and create the supplied execution ID's final directory with `recursive: false`. Reject collisions without overwriting or retrying.
  - **Acceptance**: The execution path follows `evidence/local/sernanp/<executionId>/`. Existing directories remain unchanged. No existence-check/write race, temporary execution-directory scheme or alternative naming policy is introduced.
  - **Verification**: Run `npm.cmd test -- --runInBand --runTestsByPath scripts/__tests__/sernanp-evidence.test.js`. Cover parent preparation, successful exclusive creation, collision and local filesystem failure. Tests use owned temporary directories or controlled filesystem failures.
  - **Stopping boundary**: No HTTP requests, decoding, CLI implementation or writes to real research evidence.

- [x] T006 Implement exclusive body and per-layer record persistence with offline tests
  - **Dependencies**: T005.
  - **Files**: `scripts/sernanp-evidence.js`; `scripts/__tests__/sernanp-evidence.test.js`.
  - **Work**: Persist the documented body and per-layer filenames using exclusive file creation. Write applicable body evidence before its layer record. Preserve retained bytes for complete, empty and interrupted responses.
  - **Acceptance**: No response, an empty complete body and an incomplete body remain distinct. File collisions and write failures are local errors. Preserve already written files; do not overwrite, repair or delete evidence automatically. Await writes and release owned resources.
  - **Verification**: Run the evidence test file. Verify byte-for-byte preservation, fixed filenames, write order, no-response behavior, zero-byte body files, partial bodies, collisions and failures during writes.
  - **Stopping boundary**: The evidence module does not decode, parse, validate or reinterpret source content.

- [x] T007 Implement the execution manifest with offline tests
  - **Dependencies**: T006.
  - **Files**: `scripts/sernanp-evidence.js`; `scripts/__tests__/sernanp-evidence.test.js`.
  - **Work**: Persist `execution.json` last, after both layer records have been successfully persisted, following the execution-record contract.
  - **Acceptance**: The manifest links layer records in order 1 then 8. It uses exclusive creation. A manifest-write failure remains a local failure and cannot produce a successful execution report. Existing evidence is preserved.
  - **Verification**: Run the evidence test file. Cover exact manifest structure, record references, write order, repeated execution identities, collisions and interrupted manifest writes.
  - **Stopping boundary**: Do not introduce crash recovery, transactional guarantees or fabricated records for unattempted layers.

## Phase 4: Requests and Timeouts

- [x] T008 Implement approved layer requests and observable response facts with offline tests
  - **Dependencies**: T001.
  - **Files**: `scripts/sernanp-request.js`; `scripts/__tests__/sernanp-request.test.js`.
  - **Work**: Implement one GET to the exact approved URL for each supported layer, using validated timeout configuration and testable HTTP, timing and cancellation boundaries. Send no request body and perform no automatic retries.
  - **Acceptance**: Return observed request identity, consultation time, available response URL, HTTP status and original Content-Type according to the contracts. Expected source failures return outcomes; unavailable facts remain null. Authentication restrictions are recorded without implementing authentication or bypasses.
  - **Verification**: Run `npm.cmd test -- --runInBand --runTestsByPath scripts/__tests__/sernanp-request.test.js`. Verify both approved URLs, GET options, one request per attempt, successful headers, unsuccessful HTTP status and failure before a response. All HTTP behavior is mocked.
  - **Stopping boundary**: No live requests, metadata interpretation or filesystem persistence.

- [x] T009 Implement streaming-body preservation and per-layer timeout behavior with offline tests
  - **Dependencies**: T008.
  - **Files**: `scripts/sernanp-request.js`; `scripts/__tests__/sernanp-request.test.js`.
  - **Work**: Keep the timeout active through body reading. Retain received chunks, measure monotonic elapsed duration, record the last observed stage and distinguish the application's timeout from other request or body-reading failures.
  - **Acceptance**: Clear timer resources on every completion path. Preserve incomplete bytes and available HTTP facts. Do not fabricate headers before a response. Apply an independent timeout to each attempt, without retries or automatic adjustment.
  - **Verification**: Run the request test file with controlled clocks, timers and streams. Cover timeout before headers, timeout during reading, ordinary request failure, ordinary body failure, empty and complete bodies, retained partial bytes, stage transitions and timer cleanup. Avoid real waiting as the test mechanism.
  - **Stopping boundary**: No decoding, source-availability conclusions, persistence or live execution.

## Phase 5: CLI and Orchestration

- [x] T010 Implement import-safe CLI configuration parsing with offline tests
  - **Dependencies**: T001.
  - **Files**: `scripts/sernanp-metadata-probe.js`; `scripts/__tests__/sernanp-metadata-probe.test.js`.
  - **Work**: Implement the exact CLI argument contract. Require separate-token `--timeout-ms <milliseconds>` with decimal digits representing an integer from 1 through 2147483647. Allow leading zeros. Accept `--help` only as a standalone argument.
  - **Acceptance**: Reject missing, duplicate, unknown, positional, signed, fractional, exponential and unsupported argument forms. No default, environment fallback, configuration file, arbitrary URL or layer selector is introduced. Importing the module performs no requests, evidence creation or process exit.
  - **Verification**: Run `npm.cmd test -- --runInBand --runTestsByPath scripts/__tests__/sernanp-metadata-probe.test.js`. Cover accepted boundaries and leading zeros, rejected forms, standalone help and import safety.
  - **Stopping boundary**: No source requests or evidence writes. Direct-entry reporting and execution are completed in later tasks.

- [x] T011 Implement sequential two-layer orchestration with offline tests
  - **Dependencies**: T004, T007, T009, T010.
  - **Files**: `scripts/sernanp-metadata-probe.js`; `scripts/__tests__/sernanp-metadata-probe.test.js`.
  - **Work**: Compose configuration, UUID execution identity, directory preparation, request outcomes, metadata interpretation and evidence persistence. Process layer 1 then layer 8, with only one source request active at a time.
  - **Acceptance**: Construct records matching `data-model.md`. A successfully persisted source failure does not prevent the other layer attempt. A blocking local failure stops further requests and preserves existing evidence. Do not fabricate an outcome for an unattempted layer. Write the manifest only after both layer records have been persisted.
  - **Verification**: Run the CLI test file with controlled dependencies. Cover both valid, mixed and both-invalid outcomes; ordering; independent timeouts; distinct execution identities; directory failure; layer persistence failure; manifest failure; and preservation of earlier evidence.
  - **Stopping boundary**: No live execution, new evidence schema or automatic retries.

- [x] T012 Implement direct CLI entry, reporting and exit-code behavior with offline tests
  - **Dependencies**: T011.
  - **Files**: `scripts/sernanp-metadata-probe.js`; `scripts/__tests__/sernanp-metadata-probe.test.js`.
  - **Work**: Connect direct invocation to the reviewed orchestration and console contract while preserving import safety.
  - **Acceptance**: Help exits 0 without evidence or requests. Invalid configuration exits 2. Both valid layers with persisted evidence exit 0. Completed persisted outcomes with at least one invalid layer exit 1. Local execution or persistence failure exits 2 and takes precedence. Report the execution location when available and distinguish source outcomes from local failures.
  - **Verification**: Run the CLI test file. Verify all exit paths and reporting boundaries. Any subprocess checks must remain offline. Confirm output makes no territorial coverage, spatial-query feasibility or purchase-safety claim.
  - **Stopping boundary**: Do not run the real probe against SERNANP.

## Phase 6: Combined Offline Verification

- [x] T013 Verify the complete implementation offline
  - **Dependencies**: T012.
  - **Files**: Read-only review of implemented feature files and existing configuration.
  - **Work**: Verify that all four feature test files are discovered and that existing feature 001 tests remain successful. Review coverage against FR-01 through FR-20 and AS-01 through AS-18.
  - **Acceptance**: Required offline checks succeed and their actual outcomes are reported. No claim of source availability follows from passing tests.
  - **Verification**: Run `npm.cmd test`, `npm.cmd run lint` and `npm.cmd run format:check`. Capture each exit code immediately. Report failures and uncovered cases accurately.
  - **Stopping boundary**: Do not fix unrelated files or run live requests. Any required correction must be assigned explicitly before repeating the affected checks.

## Phase 7: Live Research Gate

- [x] T014 Review readiness and obtain explicit live-execution authorization
  - **Dependencies**: T013.
  - **Files**: Read-only review of the actual diff, offline results, CLI contract and quickstart.
  - **Work**: Report implemented scope, verification outcomes, unresolved limitations and the exact proposed live command. Request Richard's explicit authorization and timeout value for one live execution.
  - **Acceptance**: Offline readiness is documented. Live authorization and the explicit timeout are obtained before T015. Specification, plan or task acceptance alone does not authorize source requests.
  - **Verification**: Review `git diff --check`, relevant changes and `git status --short --untracked-files=all`. Confirm the proposed command processes both approved layers without retries.
  - **Stopping boundary**: This task performs no source requests. Remain at the gate until Richard supplies explicit authorization and a valid timeout value.

- [x] T015 Perform one explicitly authorized live execution
  - **Dependencies**: T014 and Richard's explicit live authorization with a valid timeout value.
  - **Files**: Ignored execution evidence under `evidence/local/sernanp/`.
  - **Work**: Run the reviewed CLI once with the authorized `--timeout-ms` value. The execution processes layer 1 then layer 8 according to the accepted contract.
  - **Acceptance**: Record the actual exit code and available evidence. Preserve source failures and incomplete outcomes honestly. Do not require successful metadata retrieval to report what occurred.
  - **Verification**: Inspect available records and body evidence against the data model. Confirm evidence remains ignored and no reviewed evidence is promoted automatically.
  - **Stopping boundary**: No automatic rerun, separate layer-specific execution, timeout adjustment, evidence promotion or vulnerability remediation.

## Phase 8: Results and Acceptance

- [x] T016 Record actual verification outcomes and limitations
  - **Dependencies**: T015.
  - **Files**: `specs/002-sernanp-metadata-probe/quickstart.md` only.
  - **Work**: Append a clearly labeled verification record while preserving the existing instructions. Record the actual environment, commands, offline outcomes, authorized live outcome, exit codes, evidence references and observed limitations.
  - **Acceptance**: Distinguish documented instructions, synthetic tests and live observations. An interrupted or failed execution is not described as a complete evidence set. Source failures do not establish permanent unavailability or territorial risk.
  - **Verification**: Review the added record against actual outputs and inspect the diff. Do not publish raw source bodies or invent missing timestamps, facts or outcomes.
  - **Stopping boundary**: Do not regenerate planning artifacts, broaden project documentation or make feasibility claims.

- [x] T017 Review final feature acceptance with Richard
  - **Dependencies**: T016.
  - **Files**: Read-only review; task-status updates in this file only after verification and Richard's acceptance.
  - **Work**: Review SC-01 through SC-09, implementation changes, offline verification, live observations and recorded limitations. Distinguish satisfied, unresolved and explicitly deferred items.
  - **Acceptance**: Richard accepts the feature's actual outcomes and limitations. Mark tasks complete only where their work and verification are complete. Deferred work must not be reported as passed.
  - **Verification**: Review the final diff, evidence references, verification record and repository status. Confirm no unsupported coverage, spatial-query or purchase-safety conclusion was added.
  - **Stopping boundary**: Closing this feature does not close all E0-T07 source research or authorize additional sources, monitoring, retries or vulnerability remediation.
  - **Acceptance note**: Richard accepted Feature 002 for metadata retrieval, interpretation and evidence preservation, based on the outcomes recorded in [quickstart.md](./quickstart.md). The first live attempt failed before HTTP responses and its cause remains unestablished; the second returned valid metadata for both layers. Metadata success does not establish spatial-query feasibility, district coverage, purchase safety or future service reliability. The dependency vulnerability remains deferred. Console diagnostics may display nested runtime causes, but the current evidence schema does not persist them. Further E0-T07 source research remains pending.

## Requirement Traceability

The following mappings identify primary task coverage. Task acceptance still requires the complete authoritative specification and contracts.

### Functional Requirements

| Requirement | Primary tasks |
| --- | --- |
| FR-01 | T008, T009, T011 |
| FR-02 | T002, T006, T009 |
| FR-03 | T011 |
| FR-04 | T002, T003, T008, T009 |
| FR-05 | T004, T008, T011 |
| FR-06 | T004 |
| FR-07 | T004 |
| FR-08 | T004 |
| FR-09 | T005, T006, T007 |
| FR-10 | T008, T009, T011 |
| FR-11 | T012 |
| FR-12 | T002 through T013 |
| FR-13 | T003, T008 |
| FR-14 | T010 |
| FR-15 | T009 |
| FR-16 | T008, T009 |
| FR-17 | T006, T009 |
| FR-18 | T005, T007, T011 |
| FR-19 | T008, T009, T012 |
| FR-20 | T003 |

### Acceptance Scenarios

| Scenario | Primary tasks |
| --- | --- |
| AS-01 | T003, T011 |
| AS-02 | T011 |
| AS-03 | T008 |
| AS-04 | T003, T008 |
| AS-05 | T002 |
| AS-06 | T003 |
| AS-07 | T003 |
| AS-08 | T004 |
| AS-09 | T004, T006 |
| AS-10 | T012 |
| AS-11 | T008, T011 |
| AS-12 | T013 |
| AS-13 | T010 |
| AS-14 | T009 |
| AS-15 | T006, T009 |
| AS-16 | T005, T007, T011 |
| AS-17 | T003 |
| AS-18 | T003 |

### Success Criteria

| Criterion | Primary tasks |
| --- | --- |
| SC-01 | T011 |
| SC-02 | T006 |
| SC-03 | T008, T011 |
| SC-04 | T002, T003, T008 |
| SC-05 | T015, T016 |
| SC-06 | T012, T016 |
| SC-07 | T009, T010 |
| SC-08 | T005, T006, T009 |
| SC-09 | T003 |

## Review Gate

The task decomposition was reviewed and accepted before implementation. Task completion is recorded above, and the T017 acceptance note records Richard's review of the actual outcomes and limitations. The recorded live executions received separate authorization through T014. Any future live execution requires a new explicit authorization.
