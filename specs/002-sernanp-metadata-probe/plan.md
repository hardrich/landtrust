# Implementation Plan: SERNANP Metadata Probe

**Branch**: 002-sernanp-metadata-probe  
**Spec**: [spec.md](./spec.md)  
**Status**: Draft — planning artifacts and technical verification remain incomplete.

---

## Summary

This plan proposes a research CLI that retrieves metadata from the two approved SERNANP layers, records independent outcomes and preserves available original evidence, including failed and interrupted responses.

The CLI requires an explicit timeout and processes layers 1 and 8 sequentially. Each request has its own timeout through body reading. Successive executions retain distinct evidence records for later manual comparison.

Metadata recognition follows FR-20. Successful metadata retrieval does not establish spatial-query feasibility, territorial coverage, risk severity or purchase safety.

No feature 002 implementation or live source verification is claimed. Live availability is not a prerequisite for designing the probe. Companion planning documents and technical documentation checks remain pending.

---

## Technical Context

- **Language and runtime**: JavaScript, Node.js 24.21.0, native ESM.
- **Package management**: Existing npm 11.19.0 setup and committed lockfile.
- **Runtime capabilities**: Native HTTP, cancellation, filesystem and UUID capabilities; no new dependency is proposed.
- **Testing**: Existing Jest 30.5.2 and babel-jest setup, with Babel transformation only during tests.
- **Quality tools**: Existing ESLint and Prettier configuration.
- **Test location**: Repository-root scripts/__tests__/, with test data and mocks inside each relevant test file.
- **Reference platform**: Windows with PowerShell; terminal examples use npm.cmd.
- **Persistence**: JSON records and separate original body-byte files under repository-root evidence/local/sernanp/<executionId>/.
- **Repository language**: English properties, identifiers and maintained documentation; original external values remain unchanged.
- **Scope**: Exactly the two approved layer URLs from FR-01, without retries, layer selection, authentication implementation or production infrastructure.
- **Timing policy**: Explicit per-execution timeout configuration, applied independently to each request. No default or source response-time guarantee is selected.
- **Unknowns**: Missing information remains explicit; failures do not establish permanent source unavailability.
- **Technical follow-up**: Timeout limits, cancellation and decoding details require verification in research.md before implementation.

---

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
- The supported timeout range is 1 through 2147483647 milliseconds inclusive, based on the Node.js 24.21.0 setTimeout behavior documented in [research.md](./research.md). Reject values outside this range before making source requests; do not clamp, truncate or rely on runtime coercion.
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

### Response interpretation policy

Complete response bodies are decoded on a separate interpretation copy using UTF-8 TextDecoder with fatal true and ignoreBOM false. The stored body bytes remain unchanged.

Decoding failure produces a distinct finding, prevents JSON parsing and cannot produce valid metadata. Do not guess another encoding or substitute invalid characters. Preserve the original Content-Type header when available as diagnostic evidence; it does not automatically select a different decoder.

An initial UTF-8 BOM may be omitted from the interpretation copy while remaining in the raw body file. Source strings are not trimmed, translated or normalized. Incomplete bodies are retained as partial evidence and are not interpreted as complete metadata.

This policy follows the proposed decoding design in [research.md](./research.md) and remains subject to offline verification.

### Findings and extracted values

Findings have English program-defined codes and retain available original error messages and source error details. Findings are not mutually exclusive: an HTTP failure and malformed response body can both remain recorded.

Extracted metadata preserves source values and types exactly. Do not translate names, trim stored strings, coerce identifiers or replace source values with inventory expectations. The validation-only whitespace check in FR-20 must not modify the stored name.

A response can be metadataValidation valid only when all FR-20 conditions hold. Incomplete bodies are not parsed as complete metadata. Missing optional properties do not invalidate otherwise recognizable metadata.

### Exclusive write policy

The reference storage environment is the local filesystem. Evidence remains under repository-root evidence/local/sernanp/<executionId>. No network-filesystem reliability guarantee is made.

Create parent directories recursively and the final execution directory with recursive false. Create evidence files with the wx flag. Attempt creation directly and handle errors; existence checks are not the overwrite-prevention mechanism.

Await complete writes and explicitly release any opened file handles. Persist the body file before its layer record when a body file applies, and write execution.json after both layer evidence sets. A successful open or file creation alone does not prove a completed write.

Existing paths and write failures are local errors. Preserve existing and partially written files without automatic repair, overwrite or deletion. Exclusive creation does not guarantee a transaction across files, crash recovery or durable storage.

This policy follows [research.md](./research.md) and remains subject to offline verification.

### Persistence failures

If initial evidence-directory preparation fails, make no source requests. A later write failure is a local error with exit code 2, preserving already written files without overwriting or deleting them. Report the path and available error details. Do not claim the evidence set was saved successfully.

The precise JSON contract and finding-code catalog will be reconciled in data-model.md before implementation.

## Constitution Check

This is a review of the proposed design against the constitution, not verification of implemented behavior. Planning remains incomplete and subject to Richard's review.

| Principle | Design alignment |
| --- | --- |
| I. Evidence Before Conclusions | Preserve available original response bodies, provenance, consultation timestamps and source values. Record failures without claiming source feasibility. |
| II. Explicit Uncertainty and Spatial Attribution | Preserve missing information and incomplete bodies explicitly. Metadata does not establish district coverage or spatial effects. |
| III. Deterministic and Explainable Assessment | Apply the fixed FR-20 recognition rule. No runtime LLM, risk indicator or automatic configuration adaptation is introduced. |
| IV. Bounded Scope and Buyer Comprehension | Limit research to the two approved metadata endpoints. Reports explain technical outcomes without ownership, purchase-safety or buildability claims. |
| V. Specification-Guided, Human-Controlled Delivery | Keep specification, planning, task review and implementation separate. Live execution remains explicit research work. |
| VI. Meaningful and Reproducible Verification | Plan deterministic offline Jest tests for response interpretation, timeouts, partial evidence and independent results. Passing tests does not prove source availability. |
| VII. Maintainable and Responsible Engineering | Use a small JavaScript design with separate request, interpretation and persistence responsibilities. No new dependencies, production infrastructure, retries or access bypass are proposed. |
| VIII. Consistent Repository Language and Encoding | Use English property names, code and maintained documentation with UTF-8 text. Preserve original external values and raw evidence without translation or normalization. |

No exception to the constitution is proposed by this feature. Technical research, companion design artifacts and final cross-document review remain pending. Recheck this alignment after the planning artifacts are complete.

## Execution Flow

**Design proposal for review; not implemented.**

1. Validate CLI configuration before creating evidence or making requests. Standalone --help prints usage and exits 0. Invalid configuration prints an error and exits 2.

2. Generate executionId and prepare its exclusive directory under evidence/local/sernanp/. If preparation fails, make no requests and exit 2.

3. Process approved layers sequentially in order 1, then 8. This keeps only one source request active at a time. The configured timeout applies independently to each layer; it is not shared between layers.

4. For each layer, record request-start time and start monotonic elapsed-time measurement. Use scripts/sernanp-request.js to issue one GET to its exact approved URL without a request body or automatic retries. The explicitly configured timeout must be within 1 through 2147483647 milliseconds. Keep the timer active through response-body reading and clear it on every completion or failure path. Event-loop scheduling may delay cancellation; record actual elapsed duration.

5. Retain received body chunks and available response facts. Record the last observed stage, elapsed duration and all applicable findings. Network failure or timeout before a response must not fabricate HTTP facts. Interrupted reading preserves retained bytes and marks the body incomplete.

6. Interpret a separate copy of complete body content through scripts/sernanp-metadata.js using UTF-8 TextDecoder. Apply FR-20 without coercing or changing source values. Record overlapping HTTP, parsing, ArcGIS and validation findings. Incomplete bodies are not accepted as complete metadata.

7. Persist the layer body when applicable and its JSON record through scripts/sernanp-evidence.js using the reviewed Exclusive write policy. Create evidence files with wx and never overwrite existing paths. A successfully recorded source failure does not prevent processing the other layer.

8. If a local execution or persistence error prevents reliable continuation, stop issuing further source requests, preserve already written evidence and report exit 2. Do not fabricate an outcome for an unattempted layer or claim the evidence set is complete.

9. After both layers have been processed and their evidence persisted, derive exit 0 only when both satisfy FR-20; otherwise derive exit 1. Write execution.json last, linking both layer records. A failure writing this record overrides the result with exit 2.

10. Print the execution location when available and summarize each attempted layer. Report source outcomes separately from local failures. No exit code establishes territorial coverage, spatial-query feasibility or purchase safety.

The timeout bounds each network attempt, including body reading. It is not an overall deadline for local interpretation or filesystem operations. The supported timer range, response-decoding policy and exclusive-write behavior are documented in research.md; their implementation still requires controlled offline verification.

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

## Remaining Planning Work

The plan remains Draft. Implementation is not authorized by this document.

Before task generation:

1. Recheck Constitution Check after completing the remaining planning artifacts.
2. Recheck the introductory technical context during final cross-document review.
3. Complete research.md using official technical documentation. Verify the timeout mechanism and supported range, cancellation during body reading, response decoding, and exclusive filesystem creation. Do not execute SERNANP requests for this documentation research.
4. Define the precise evidence schema and finding codes in data-model.md.
5. Document the CLI contract and proposed module interfaces in feature-local contracts.
6. Write quickstart.md with Windows PowerShell commands and separate offline and live verification instructions.
7. Review consistency across the specification and planning artifacts with Richard.

After plan acceptance, generate tasks.md through a separate /speckit-tasks request. Review those tasks before assigning bounded implementation work. /speckit-implement does not replace task generation or review.

## Risks and Deferrals

- Current SERNANP availability, authentication requirements and returned structures remain unverified until explicit live execution.
- Slow responses and timeouts remain observations about individual attempts, not proof of permanent source failure.
- Timeout range and cancellation behavior require technical documentation verification before implementation.
- Raw response-body bytes must remain separate from decoded interpretation. Decoding choices and invalid-encoding behavior must be specified before implementation.
- Retaining received chunks in memory has a resource cost. No claim of bounded memory usage is made; any proposed size limit or alternative storage strategy must preserve accepted evidence requirements and receive review.
- Local persistence errors may leave incomplete execution directories. Reports must identify those limitations without claiming complete evidence.
- Existing dependency vulnerability remediation remains deferred under the previously accepted experimental-environment limitation.
- Source metadata does not establish spatial-query feasibility, territorial coverage or purchase safety.

## Verification Status and Next Gate

This document records a proposed design, not implemented or executed behavior.

No unit tests or live source verification for feature 002 are claimed.

The next gate is completion and review of planning artifacts. Implementation requires an accepted plan and separately reviewed tasks. No source availability conclusion is required to design the probe.
