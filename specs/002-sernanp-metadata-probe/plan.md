# Implementation Plan: SERNANP Metadata Probe

**Branch**: 002-sernanp-metadata-probe | **Date**: 2026-10-23 | **Spec**: [`spec.md`](specs/002-sernanp-metadata-probe/spec.md)

**Input**: Feature specification from `/specs/002-sernanp-metadata-probe/spec.md`

**Status**: Draft (design phase in progress; implementation and live execution pending)

---

## Summary

This plan defines the implementation design for a **two-layer metadata research CLI** that retrieves, validates and preserves official SERNANP ArcGIS layer metadata without asserting verified spatial-query feasibility. Implementation is complete in design form only; no code has been written and no live source requests have been executed.

The probe issues one HTTP GET request per approved URL with an explicitly configured timeout, preserving all response content including errors and partial responses. Each outcome is recorded independently in `evidence/local/`. Valid metadata requires FR-20 validation (successful HTTP, complete body, valid JSON object matching layer ID, name non-empty string, type="Feature Layer").

**Critical boundary**: Live SERNANP source execution remains a separate research operation to verify availability and observe response structure; this design does not depend on live requests.

---

## Technical Context
- **Primary Dependencies**: None beyond Node.js standard library (native `fetch` API); no external packages approved for this feature
- **Storage**: Local JSON files under `evidence/local/`; evidence records as structured JSON with English property names
- **Testing**: Jest 30.5.2 via `babel-jest`, transforms modules to CommonJS; tests live in `scripts/__tests__/` using mocks/synthetic data, no live service calls
- **Target Platform**: Windows PowerShell (reference environment); npm execution via `npm.cmd`
- **Project Type**: CLI research script with CLI orchestration and evidence persistence
- **Performance Goals**: None domain-specific; bounded per-execution scope (two layers maximum)
- **Constraints**: 
  - No authentication implementation or access restriction bypass
  - No automatic retries; exactly one request per URL per execution
  - Timeout must be explicitly configured as positive finite number
  - HTTP 200 may contain ArcGIS error; valid metadata requires no `error` property and matching layer ID
  - Missing properties remain unknown in records
- **Scale/Scope**: Two approved SERNANP endpoints (layer IDs 1 and 8); bounded evidence records per execution run
- **Constraints**: No environment variables set for this feature

**Implementation notes**: This plan document contains the concrete implementation design for Feature 002. No placeholders remain after verification against spec.md requirements.

## Proposed Source Structure

All source and evidence paths below are relative to the repository root. These are proposed paths, not implemented files.

### Research source files

- `scripts/sernanp-metadata-probe.js`: CLI configuration validation, orchestration of both approved layers, execution identity and final reporting.
- `scripts/sernanp-request.js`: One request per approved layer, timeout through body reading, observed stages and received-content preservation.
- `scripts/sernanp-metadata.js`: Deterministic FR-20 validation and metadata extraction without changing source values.
- `scripts/sernanp-evidence.js`: Evidence persistence, distinct execution records, partial-body preservation and explicit write-failure reporting.

Configuration parsing remains in the CLI module. No generic connector framework is introduced.

### Offline tests

- `scripts/__tests__/sernanp-metadata-probe.test.js`
- `scripts/__tests__/sernanp-request.test.js`
- `scripts/__tests__/sernanp-metadata.test.js`
- `scripts/__tests__/sernanp-evidence.test.js`

Test data and mocks remain inside the relevant test files. No separate fixtures or __mocks__ directory is introduced. Tests do not contact live sources.

### Evidence

Real execution evidence is stored under repository-root `evidence/local/`. Collision-safe execution identity and the evidence layout are defined separately in the evidence design. Source files and live evidence are not stored inside the feature specification directory.

### Feature documentation

Planning artifacts remain under `specs/002-sernanp-metadata-probe/`. Companion design documents remain pending. Task generation is a separate step after plan review.

### Scope

Every valid execution processes both approved layers, 1 and 8, with independent outcomes. No layer-selection option is introduced.

## Proposed CLI Contract

**Design proposal for review; not implemented.**

Entry point: `node scripts/sernanp-metadata-probe.js --timeout-ms <milliseconds>`.

### Arguments

- `--timeout-ms` is required for an execution and has no default.
- Its value must use decimal digits representing a positive safe integer in milliseconds. Signs, fractions, exponent notation, zero and nonnumeric values are rejected.
- The supported upper bound must be verified against the selected Node.js timeout mechanism before implementation; values outside that supported range must be rejected rather than silently clamped.
- `--help` displays usage without requests or evidence creation. It is accepted only as a standalone argument.
- Unknown arguments, duplicate options, missing values and positional arguments are configuration errors.
- There is no layer-selection argument, configuration file or environment-variable fallback for timeout configuration.

### Execution scope

After successful configuration validation, each execution processes both approved layers, 1 and 8. Each layer receives the configured timeout independently, covering request initiation through response-body reading. Scheduling is defined in Execution Flow.

Configuration errors cause no source requests. Help and invalid configuration must not create execution evidence.

### Proposed exit codes

- `0`: Both layers produced valid metadata under FR-20 and all required evidence was persisted.
- `1`: Evidence was persisted for both layers, but at least one source outcome was not valid metadata, including timeout, HTTP failure, malformed content or unexpected metadata.
- `2`: Configuration error, unexpected local execution error or evidence-persistence failure. This takes precedence over codes 0 and 1.

Source failure can produce useful research evidence while still returning code 1. Exit 0 does not establish territorial coverage, successful spatial queries or purchase safety.

Console reporting must identify the execution record when available and distinguish source outcomes from local errors. It must never claim successful evidence persistence after a write failure.

## Proposed Evidence Record Structure

**Design proposal for review; not implemented.**

### Execution identity and storage

- Create an executionId using native crypto.randomUUID().
- Store each live execution under repository-root evidence/local/sernanp/<executionId>/.
- Create the execution directory exclusively, without recursive creation of that final directory. An existing execution directory is a local error; never reuse or overwrite it.
- Parent directories may be created recursively.
- Use fixed filenames within the unique directory: execution.json, layer-1.json, layer-8.json, layer-1-body.bin and layer-8-body.bin.
- Create evidence files exclusively. Existing files cause a persistence error rather than replacement.
- UUID-based directory names and fixed filenames avoid Windows-invalid timestamp characters.

### Execution record

execution.json records:

- schemaVersion: the evidence format version.
- executionId: identifier shared by the layer records.
- evidenceKind: live for real source execution; synthetic for controlled test records.
- startedAt and finishedAt: UTC consultation timestamps.
- timeoutMs: the explicit configuration applied independently to each layer.
- layerRecords: references to the two layer record files.
- exitCode: the aggregate outcome defined by the CLI contract.

The execution record is written after layer processing. Its presence does not replace validation of the referenced files. If persistence fails, partial files may remain for diagnosis; the CLI reports the local error and exits 2 without claiming a complete evidence set.

### Per-layer record

Each layer JSON record contains these English properties:

- executionId and evidenceKind.
- requestedLayerId: 1 or 8.
- requestedUrl: the exact approved URL from FR-01.
- responseUrl: the actual final response URL, or null when unavailable.
- consultedAt: the UTC request-start timestamp.
- timeoutMs and elapsedMs: configured budget and measured elapsed duration.
- lastObservedStage: no_response, headers_received or body_complete.
- httpStatus: the actual HTTP status, or null when unavailable.
- bodyFile: reference to the stored body bytes, or null if no response was received.
- receivedByteCount: number of response-body bytes actually retained.
- bodyComplete: true only when body reading completed normally.
- findings: an array preserving applicable network, timeout, HTTP, body-read, JSON, ArcGIS and metadata-validation findings.
- metadataValidation: valid, invalid or not_run, with reasons.
- metadata: extracted known source properties, with absent summary properties represented as null.

Use null for unavailable JSON record values, not undefined. Zero bytes and no HTTP response are different observations and must remain distinguishable.

### Original and partial body preservation

- Retain the byte chunks exposed by the response body stream.
- Persist their concatenation as the corresponding body.bin file without JSON parsing or reserialization of that file.
- These are response-body bytes exposed by the HTTP client, not a capture of encrypted or compressed network traffic.
- Decode a separate copy for JSON parsing and validation; interpretation must not replace the original body evidence.
- When reading fails or times out, persist retained chunks and mark bodyComplete false.
- When an HTTP response was received but no body bytes were retained, preserve an empty body file and the appropriate completeness and error facts.
- When no HTTP response was received, do not invent a body file or HTTP status.

### Findings and extracted values

Findings have English program-defined codes and retain available original error messages and source error details. Findings are not mutually exclusive: an HTTP failure and malformed response body can both remain recorded.

Extracted metadata preserves source values and types exactly. Do not translate names, trim stored strings, coerce identifiers or replace source values with inventory expectations. The validation-only whitespace check in FR-20 must not modify the stored name.

A response can be metadataValidation valid only when all FR-20 conditions hold. Incomplete bodies are not parsed as complete metadata. Missing optional properties do not invalidate otherwise recognizable metadata.

### Persistence failures

If initial evidence-directory preparation fails, make no source requests. A later write failure is a local error with exit code 2, preserving already written files without overwriting or deleting them. Report the path and available error details. Do not claim the evidence set was saved successfully.

The precise JSON contract and finding-code catalog will be reconciled in data-model.md before implementation.

## Execution Flow

**Design proposal for review; not implemented.**

1. Validate CLI configuration before creating evidence or making requests. Standalone --help prints usage and exits 0. Invalid configuration prints an error and exits 2.

2. Generate executionId and prepare its exclusive directory under evidence/local/sernanp/. If preparation fails, make no requests and exit 2.

3. Process approved layers sequentially in order 1, then 8. This keeps only one source request active at a time. The configured timeout applies independently to each layer; it is not shared between layers.

4. For each layer, record request-start time and start monotonic elapsed-time measurement. Use scripts/sernanp-request.js to issue one GET to its exact approved URL without a request body or automatic retries. The timeout remains active through body reading and is cleared when the attempt finishes.

5. Retain received body chunks and available response facts. Record the last observed stage, elapsed duration and all applicable findings. Network failure or timeout before a response must not fabricate HTTP facts. Interrupted reading preserves retained bytes and marks the body incomplete.

6. Interpret a separate copy of complete body content through scripts/sernanp-metadata.js. Apply FR-20 without coercing or changing source values. Record overlapping HTTP, parsing, ArcGIS and validation findings. Incomplete bodies are not accepted as complete metadata.

7. Persist the layer body when applicable and its JSON record through scripts/sernanp-evidence.js using exclusive file creation. A successfully recorded source failure does not prevent processing the other layer.

8. If a local execution or persistence error prevents reliable continuation, stop issuing further source requests, preserve already written evidence and report exit 2. Do not fabricate an outcome for an unattempted layer or claim the evidence set is complete.

9. After both layers have been processed and their evidence persisted, derive exit 0 only when both satisfy FR-20; otherwise derive exit 1. Write execution.json last, linking both layer records. A failure writing this record overrides the result with exit 2.

10. Print the execution location when available and summarize each attempted layer. Report source outcomes separately from local failures. No exit code establishes territorial coverage, spatial-query feasibility or purchase safety.

The timeout bounds each network attempt, including body reading. It is not an overall deadline for local interpretation or filesystem operations. Technical timeout limits and response-decoding details remain subject to documentation verification in research.md.

## Test Strategy and FR Coverage Mapping

**Planned offline verification; no tests for this feature have been implemented or executed.**

Tests use the existing Jest/Babel configuration. All source responses, clocks and failure conditions are controlled. Unit tests never contact SERNANP. Live research execution is a separate operation, not an exception inside the unit suite.

### Test responsibilities

- `scripts/__tests__/sernanp-metadata-probe.test.js`: configuration, both-layer orchestration, independent source outcomes, reporting and aggregate exit codes.
- `scripts/__tests__/sernanp-request.test.js`: approved requests, timeouts, HTTP facts, streamed body chunks, interruptions and observed stages.
- `scripts/__tests__/sernanp-metadata.test.js`: FR-20 recognition, overlapping findings, extracted properties and original-value preservation.
- `scripts/__tests__/sernanp-evidence.test.js`: evidence paths, exclusive creation, byte preservation, distinct executions and persistence errors.

Test data and mocks remain inside each relevant test file. Temporary filesystem tests, where needed, use isolated directories and clean up only directories they created. No fixtures or __mocks__ directory is introduced.

### Requirement coverage

| Requirement | Planned observable verification |
| --- | --- |
| FR-01 | One GET per approved URL, no request body and no automatic retry |
| FR-02 | Complete, malformed and error response bytes remain preserved independently of validation |
| FR-03 | A source failure on one layer does not discard the other layer's outcome |
| FR-04 | Network, HTTP, JSON, ArcGIS and unexpected-response findings remain distinguishable, including overlapping conditions |
| FR-05 | Consultation time remains separate from source dates; absent source dates remain unknown |
| FR-06 | Available identity, geometry, spatial-reference, extent and field values are extracted without inventory substitution |
| FR-07 | Available capabilities, limits, formats, pagination, descriptions and attribution are preserved |
| FR-08 | Missing optional properties remain unknown without erasing known values |
| FR-09 | Real evidence targets evidence/local/ and is not promoted automatically |
| FR-10 | Provenance preserves available response facts without fabricating missing HTTP information |
| FR-11 | Reports do not claim spatial-query feasibility, coverage or territorial assessment |
| FR-12 | Unit execution makes no live requests and synthetic evidence remains distinguishable |
| FR-13 | Access restrictions are recorded without authentication implementation or bypass |
| FR-14 | Missing or invalid timeout configuration prevents requests and evidence creation |
| FR-15 | Each layer has its own timeout through body reading; expiration does not trigger retries |
| FR-16 | Configured timeout, elapsed duration and last observed stage match controlled events |
| FR-17 | Interrupted streaming preserves exact received chunks and marks the body incomplete |
| FR-18 | Successive executions have distinct records; collisions never overwrite evidence |
| FR-19 | Original error details remain available without inferred infrastructure causes or automatic adaptation |
| FR-20 | Both valid layer IDs and each invalid recognition condition are covered without coercing source values |

### Scenario and failure verification

AS-01 through AS-18 guide the behavioral cases. Coverage includes valid metadata, independently failed layers, absent responses, HTTP errors, invalid JSON, ArcGIS errors with HTTP 200, wrong-layer metadata, optional omissions, provenance, scope limits, invalid configuration, timeout, interrupted reading and successive executions.

Use deterministic timer control for timeout tests, without real-duration sleeps. Streaming cases must simulate chunks followed by completion, rejection or timeout; returning one long string is not sufficient to verify partial-body preservation.

Verify exact retained bytes and original values, including names with surrounding whitespace. Validation may inspect whitespace but must not alter stored source values.

Verify CLI exit codes 0, 1 and 2, including precedence of local persistence failures. Help and invalid configuration perform no requests. Directory-preparation failure prevents requests. A later persistence failure must not produce a success claim.

Tests must assert behavior and persisted results. Static array-length checks, console-log inspection and filename-pattern checks alone do not establish requirement compliance.

### Later live research verification

After implementation review and explicit authorization, execute the probe against the two approved URLs with a supplied timeout. Record actual source outcomes and evidence paths. Failure remains useful research evidence and must not be concealed. Live results do not determine whether deterministic unit tests pass.


Phase 1 is implementation of core functionality without source availability verification. The priority order is:

1. **data-model.md**: Define JSON schemas for evidence records and CLI contract (implementation reference, design-only)
2. **scripts/probe.js**: CLI entry point with argument parsing and orchestration logic
3. **scripts/request-layer.ts**: HTTP client with timeout control and error handling
4. **tests/__tests__/probe.test.js**: Comprehensive unit tests mocking fetch and validation
5. **feature-contract.md**: Document CLI arguments and validation rules (reference)
6. **quickstart.md**: Usage guide and environment verification steps
7. **source probes**: Manual research execution to verify endpoint format and JSON structure (not a test task)

**No code execution required yet**. The design document serves as the spec for the speckit-implement agent. Source availability is determined at runtime, not through initial implementation planning.

## Risks and Deferrals

| Item | Status | Decision Point |
|------|--------|----------------|
| Endpoint format verification | Deferred to source probe phase | Research task during live execution; affects evidence record structure only |
| Authentication requirements | Not implemented per FR-10 (unimplemented) | Explicitly deferred; not blocked by design |
| Retry logic | Not implemented per constraint | Design explicitly rejects automatic retries for deterministic behavior |
| Cross-origin CORS headers | Handled via browser fetch standard | Native fetch handles CORS preflight automatically |
| Large response handling | Streaming body capture proposed | Trade-off: full-text vs streaming; design favors full-body capture per FR-17 |

## Verification Plan (design review, not execution)

Before implementation begins, verify the following:

1. **Node.js 24.21.0 availability**: node --version output must match exactly; do not proceed with different version
2. **npm/cmd availability**: Windows PowerShell must have npm.cmd accessible for package management
3. **Specification consistency**: spec.md requirements (FR-01 through FR-20) matched in implementation design
4. **Constitution compliance**: All six constitutional principles documented and passable; no violations identified
5. **Source list finalized**: Layer IDs 1 and 8 are the only approved endpoints; no additional probes planned

**Implementation decision**: Proceed to speckit-implement phase once Node.js version verified and spec/plan alignment confirmed.
