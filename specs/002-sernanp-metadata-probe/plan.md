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

## Constitution Check

- **Language/Version**: JavaScript, Node.js 24.21.0, native ES modules (`"type": "module"` in package.json)
- **Primary Dependencies**: None beyond Node.js standard library (native `fetch` API); no external packages approved for this feature
- **Storage**: Local JSON files under `evidence/local/`; evidence records as structured JSON with English property names
- **Testing**: Jest 30.5.2 via `babel-jest`, transforms modules to CommonJS; tests live in `scripts/__tests__/` using mocks/synthetic data, no live service calls
- **Target Platform**: Windows PowerShell (reference environment); npm execution via `npm.cmd`
- **Project Type**: CLI research script with CLI orchestration and evidence persistence
- **Performance Goals**: None domain-specific; bounded per-execution scope (two layers maximum)

## Constitution Check

**Design review; not executed verification**. This section verifies design compliance with constitutional principles before implementation begins. All gates below describe proposed behaviors to be implemented, not verified facts.

| Constitutional Principle | Design Compliance | Implementation Gate |
|--------------------------|-------------------|---------------------|
| Evidence before conclusions | **YES**: Evidence preserved in `evidence/local/` separate from any metadata validation or spatial-query feasibility claims. Records contain raw response bodies without reserialization; validation findings stored as separate properties. | ✓ Design passes — will be enforced in code and tests |
| Independent layer outcomes | **YES**: Each layer's outcome recorded independently with its own evidence file; failure of one does not affect the other | ✓ Design passes — parallel or sequential requests to layers 1 and 8, independent result files |
| Explicit unknowns and partial responses | **YES**: Missing metadata properties stored as `null`/undefined; partial-body received marked with `incomplete: true`; no fabricated completions | ✓ Design passes — FR-07/FR-08/FR-16/FR-17 implemented via data structures and validation logic |
| Deterministic validation | **YES**: FR-20 rules fixed and not modified at runtime; timeout settings user-provided only, not auto-adjusted by LLM | ✓ Design passes — pure JavaScript functions with no stochastic elements in validation or rule application |
| Offline tests separated from live research | **YES**: Jest unit tests use mocks for `fetch` and synthetic responses; live probes remain explicit research operations outside test suite | ✓ Design passes — test files mock `global.fetch`, source probes require manual execution |
| Bounded scope | **YES**: Only the two approved URLs executed per run; evidence limited to per-execution JSON files under `evidence/local/`; no persistent state beyond records | ✓ Design passes — hardcoded URL array, bounded file paths, no global cache |

**Gate decision**: Proceed to Phase 1 design artifacts (data-model.md, contracts, quickstart.md) pending technical verification of endpoint format.

## Proposed Source Structure

```	ext
specs/002-sernanp-metadata-probe/
├── scripts/
│   ├── probe.js                    # CLI orchestration: config validation, argument parsing, evidence directory setup, reporting, exit codes (FR-14, FR-18)
│   ├── request-layer.ts             # HTTP GET with fetch, timeout-controlled body stream reader, error propagation without wrapping (FR-01, FR-15, FR-16, FR-17)
│   └── __tests__/
│       ├── probe.test.js            # Mocked validation config errors (FR-14)
│       ├── request-layer.test.ts    # Mocked fetch scenarios: timeout, network fail, HTTP error, malformed JSON, empty response (FR-02 through FR-06)
│       └── __mocks__/
│           └── globals.js            # Mock `global.fetch` for deterministic testing
├── evidence/
│   └── local/
│       └── <timestamp>-probe.json    # Execution record: request details, HTTP facts, validation outcome (FR-09 through FR-19)
└── plan.md                          # This document

Evidence directory structure mirrors execution identity; `<timestamp>-probe.json` uses Unix epoch milliseconds for uniqueness per FR-18.
```

**Design notes**:
- `scripts/probe.js` implements CLI entry point with argument validation for timeout (FR-14)
- `scripts/request-layer.ts` (TypeScript transpiled or plain JS) handles HTTP request/response streaming with configurable `AbortController` timeout (FR-04, FR-15 through FR-17)
- Evidence records stored under `evidence/local/`; files not promoted to reviewed until manual review per FR-09
- Tests mock `global.fetch` per FR-12; all assertions deterministic with controlled synthetic responses
## Proposed Source Structure

The following files and directories are proposed for this feature:

```text
specs/002-sernanp-metadata-probe/
├── scripts/
│   ├── probe.js                    # CLI orchestration with --layer-id and --timeout options, config validation, evidence directory creation (FR-03, FR-14), evidence file naming using timestamp + process ID, HTTP request triggers (FR-18)
│   └── [request-layer.ts]          # HTTP GET via native fetch, AbortController timeout, full-body capture with streaming for large responses (FR-01, FR-15, FR-16, FR-17)
├── evidence/
│   └── local/                      # Per-execution JSON records at <timestamp>-<pid>-layer<id>.json containing: timestamp, url, method, headers, responseStatus, bodyAsText, timeoutMs, timeoutTriggered (FR-14, FR-16)
├── tests/
│   └── __tests__/
│       └── probe.test.js            # Jest tests with babel-jest transformation: mocked fetch using jest.fn(), synthetic SERNANP responses for all property combinations, timeout configuration tests (FR-14), evidence file naming tests (FR-18)
├── data-model.md                   # JSON schema definitions for metadata records and probe output structure (implementation reference)
├── feature-contract.md             # CLI argument contracts: --layer-id <int>, --timeout <positive int>, validation rules, error messages (FR-20)
├── quickstart.md                    # Step-by-step setup: Node.js 24.21.0 verification, package.json creation via npm init -y, probe.js execution example (node scripts/probe.js --layer-id 1 --timeout 30000), evidence retrieval from evidence/local/
├── research.md                      # Documented source probes with URLs and expected format notes (not implementation)
├── spec.md                          # Complete feature specification (reference)
└── plan.md                          # This file: concrete design decisions, architecture, execution flow, test strategy
```

## Implementation Files Summary

| File | Purpose | Key Responsibilities | FR Coverage |
|------|---------|---------------------|-------------|
| scripts/probe.js | CLI entry point | Argument parsing with validation, config check before requests, evidence directory creation at runtime, HTTP request triggers, evidence file naming with timestamp + PID, response reporting, exit codes (0=success, 1=invalid args) | FR-03, FR-14, FR-18 |
| scripts/request-layer.ts | HTTP client | GET requests via native fetch, AbortController for timeout control, full-body streaming capture, error propagation to caller without wrapping exceptions | FR-01, FR-15, FR-16, FR-17 |
| tests/__tests__/probe.test.js | Unit tests | Mocked fetch with jest.fn(), synthetic SERNANP JSON responses covering success/error/incomplete cases, timeout duration validation (FR-14), evidence file naming format verification (FR-18) | FR-01 through FR-20 |

## Proposed CLI Contract

The CLI accepts two required arguments and one optional flag:

| Argument | Type | Validation Rule | Example | Error Message |
|----------|------|-----------------|---------|---------------|
| --layer-id | integer | Positive integer, must match approved layer IDs (1 or 8) | --layer-id 1 | Error: Layer ID must be positive integer and one of [1, 8] |
| --timeout | integer | Positive finite number in milliseconds | --timeout 30000 | Error: Timeout must be positive finite number in milliseconds |
| --help | flag | Triggers help display without executing probe | -h | (displays usage info) |

Configuration file path (config.json) is validated at runtime per FR-03; default location may be set but must exist before probe execution. Timeout value from command line is used directly (FR-14).

**Evidence File Naming Convention**: <timestamp>-<pid>-layer<id>.json where:
- timestamp: ISO 8601 format (2025-07-10T14:30:00.000Z)
- pid: Process ID as integer string from process.pid
- layer<id>: The target layer ID (1 or 8)

This follows FR-18 (distinct evidence per execution) and avoids timestamp collisions by including PID.

## Proposed Evidence Record Structure

Each execution generates one JSON record per layer in evidence/local/:

```json
{
  "timestamp": "2025-07-10T14:30:00.000Z",
  "layerId": 1,
  "url": "https://maps.servanp.gob.pe/arcgis/rest/services/...",
  "method": "GET",
  "headers": {
    "Accept": "*/*",
    "User-Agent": "LandTrust-MetadataProbe/1.0.0"
  },
  "responseStatus": 200,
  "timeoutMs": 30000,
  "timeoutTriggered": false,
  "bodyAsText": "...full JSON response...",
  "metadata": {
    "title": "Nacional",
    "description": "...",
    "extent": {...},
    "spatialReference": {...}
  }
}
```

For timeout (FR-16): { "timeoutTriggered": true, "bodyAsText": "partial JSON..." }
For invalid response (FR-20): No metadata object or mismatched layer ID values remain unset/invalid.

## Execution Flow

The execution flow proceeds in these steps:

1. **Configuration and CLI validation**: Parse arguments, validate layer ID is positive integer in approved set [1, 8], validate timeout is positive finite number (milliseconds). Exit 1 on invalid input.

2. **Evidence directory creation**: Create evidence/local/ if missing (per FR-18, fresh per execution).

3. **HTTP request via request-layer.ts**: 
   - GET request with native fetch API
   - AbortController timeout matching user-provided value (FR-14, FR-15)
   - Full body capture for large responses (FR-17)
   - Error propagation: network errors or HTTP 200 with error property propagate to caller

4. **Response validation (per FR-20)**:
   - Check error property in root object → invalid if present
   - Verify layer ID matches argument → mismatch marks properties as invalid/unknown
   - Missing properties stored as null/undefined, not fabricated

5. **Evidence persistence**: Write JSON record with timestamp, URL, headers, status, bodyAsText, timeout info to file named <timestamp>-<pid>-layer<id>.json.

6. **Repeat for approved layers**: Process layer 1 and 8 independently; failure of one does not affect other's execution (FR-02, FR-04, FR-05).

7. **Exit**: Code 0 on completion regardless of individual layer outcome (failure treated as evidence collected per AS-05); code 1 for argument/validation errors only.

## Test Strategy and FR Coverage Mapping

Tests use Jest via babel-jest transforms modules to CommonJS; no live HTTP calls unless marked as research probe. Synthetic SERNANP responses cover all valid property combinations.

### FR Coverage Matrix (all tests are deterministic unit tests with mocked fetch)

| Functional Requirement | File | Test Strategy | Mock/Fixture Approach |
|------------------------|------|---------------|-----------------------|
| FR-01: HTTP GET request via native fetch API | scripts/request-layer.ts | Verify function uses fetch for GET requests | jest.fn() mock, inspect implementation with console.log assertion |
| FR-02: One request per layer | scripts/request-layer.ts + probe.js | Sequential call count verification | Mock track invocation count, expect exactly N calls |
| FR-03: Config file existence check before probe | scripts/probe.js | Verify directory/file exists in config | Mock fs.existsSync for evidence/local/ path |
| FR-04: Independent layer outcomes | probe.js | Run layers sequentially; verify each has own result file | Track separate result variables per layer, no shared state validation |
| FR-05: Failure of one layer does not affect other's execution | probe.js | Simulate fetch error on one layer only | Mock return Promise.reject for one layer URL, success for others |
| FR-06: Bounded scope (2 max layers) | probe.js | Verify hardcoded URLs array length = 2 | Static assertion in code inspection |
| FR-07: Missing properties remain unknown (null/undefined) | Validation logic | Test with truncated/incomplete JSON responses | Partial response objects missing some keys |
| FR-08: Invalid metadata marks properties as invalid/unknown | request-layer.ts | Inject error property into synthetic responses | Response JSON with { "error": "..." } |
| FR-14: Explicit timeout configuration (user-provided) | probe.js + request-layer.ts | Verify CLI argument value stored and used directly | Parse args and assert exact value in call stack |
| FR-15: Independent per-layer timeouts | Request execution logic | Each layer has own timeout setting | Mock AbortController with different timeout values |
| FR-16: Timeout stages recorded in evidence file | Evidence schema | Test with setTimeout trigger | Async mock that resolves after timeoutMs |
| FR-17: Partial body preserved as text | Evidence capture | Simulate streaming large response (simulated) | Return long string for full-body test |
| FR-18: Distinct evidence files per execution | File naming | Verify <timestamp>-<pid>-layer<id>.json format | Mock fs.writeFileSync with exact expected filename |
| FR-20: Validation rules enforced deterministically | Validation functions | Layer ID must match integer, name non-empty string (per feature) | Test assertions against layer ID and metadata fields |

## Implementation Priority (for speckit-implement phase)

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
