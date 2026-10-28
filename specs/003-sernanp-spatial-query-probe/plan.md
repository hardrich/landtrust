# Implementation Plan: SERNANP Point-Query Feasibility

**Branch**: `003-sernanp-spatial-query-probe`  
**Date**: 2026-10-27  
**Status**: Draft — all technical choices and behavioral amendments pending Richard's review
**Specification**: [spec.md](./spec.md)

## Summary

Plan two separately authorized, sequential research stages for layers 1 and 8: one candidate-polygon acquisition per layer, followed by offline geometry derivation and human review, then (only after approval) one point-intersection request per reviewed layer. Preserve query-specific original response bytes, request parameters, provenance, derivation, review, interpretation, transfer-limit state, and persistence outcomes. Keep all artifacts separate from Feature 002 evidence. Do not infer territorial coverage or product risk.

The candidate-selection proposal is one feature query ordered by `objectid ASC`, with `resultRecordCount=1`. Candidate-set transfer state remains distinct from eligibility of that single returned geometry: preserve the flag, and allow the geometry to proceed to offline review if independently usable, without requiring an explicit false flag. Disclose transfer-limited, invalid, or absent set state separately. Empty, malformed, multiple-feature, or unusable responses leave that layer unresolved and never trigger another candidate request. Point limits, application read-stop thresholds, derivation dependencies, projection, and tolerances remain proposals.

## Technical Context

**Language/Version**: JavaScript, Node.js 24.21.0, native ESM.  
**Dependencies**: Existing npm/Jest/Babel/ESLint/Prettier setup. A geometry algorithm, verifier, and coordinate-transform dependency are proposals only; none is selected or installed by this plan.  
**Storage**: Query-specific JSON records and unchanged complete body chunks delivered to the application under `evidence/local/sernanp-spatial-query/<stageRunId>/`; this root is distinct from Feature 002's `evidence/local/sernanp/`. Proposed response and stage byte thresholds stop further body reading after preserving all chunks already delivered. A complete crossing chunk may cause overshoot; these thresholds are not hard memory, network-transfer, or storage bounds. The numeric thresholds remain proposals for Richard's review and do not amend FR-011/SC-002.
**Testing**: Existing Jest with `babel-jest`; deterministic synthetic fixtures and controlled dependencies, no live network in unit tests.  
**Target Platform**: Windows PowerShell reference environment; native Node.js ESM for the CLI entry point.  
**Project Type**: Bounded E0 research CLI and internal modules.  
**Performance Goals**: No throughput target. Each authorized live stage is limited to one candidate-acquisition request and one point-query request per layer, sequentially.  
**Constraints**: Maximum four SERNANP requests across both stages; separate explicit authorization for each stage; explicit timeout for each request; no retries, pagination, continuation, automatic candidate replacement, arbitrary URLs, feature-002 evidence changes, or unsupported geometry assumptions. The saved source maximum of 200,000 is not the proposed operational point-query limit. Candidate and point response-byte read-stop thresholds are proposed locally and are not source limits or hard memory, network-transfer, or storage bounds.

## Constitution Check

### Before Research

- Separation of source access, interpretation, and evidence: **Pass**. The design uses distinct request, geometry/interpretation, and evidence responsibilities.
- Source provenance and unknowns: **Pass**. Original bytes and explicit unknown states are preserved; empty results do not imply coverage or absence of risk.
- Bounded read-only work: **Pass with a review gate**. Four request attempts maximum; each stage requires its own authorization. No live call is authorized by this plan.
- No unreviewed dependency or fabricated geometry: **Pass**. The geometry dependency remains a proposal; the point is reviewed before any point query.
- Assessment claims: **Pass**. Results remain point/layer/query observations only.

### After Design

The design preserves the same invariants. Byte/feature limits, whole-chunk stop-threshold behavior, geometry dependency, projection, tolerances, and CLI authorization references are review gates. The distinct displayField values do not establish a semantic conflict for `anp_nomb`; that field remains an unconfirmed source attribute. No implementation, dependency installation, live request, coverage conclusion, or product-risk conclusion is claimed.

## Proposed Design

1. **Candidate-acquisition stage**: for each authorized layer, make no more than one fixed-endpoint request. Request the first feature in ascending `objectid` order with `resultRecordCount=1` and fields `objectid,anp_nomb`. Preserve the raw response subject to the proposed body ceiling. Keep `exceededTransferLimit` state separate from the eligibility of the one returned geometry. The selected feature may proceed to offline review if its own geometry and CRS validate; the result must still say its candidate set was incomplete/unknown. More than one returned feature, zero features, or unusable geometry leaves the layer unresolved. No discovery or replacement request.
2. **Offline derivation and review**: validate the returned geometry and source spatial reference; preserve the original candidate response and geometry. Derive a point deterministically, run an independent strict-interior check against the candidate (including holes and all multipart components), preserve the method/version/precision/CRS/transformation and verification results, and require Richard's human review. A changed candidate or derivation invalidates prior review.
3. **Point-query stage**: a separate operation and explicit authorization reference are required after review. Query only the reviewed point/CRS, with `where=1=1`, `geometryType=esriGeometryPoint`, explicit `inSR`, `spatialRel=esriSpatialRelIntersects`, `outFields=objectid,anp_nomb`, `returnGeometry=false`, `returnIdsOnly=false`, `returnCountOnly=false`, `resultRecordCount=5000`, and `f=json`. One request per reviewed layer; no retries, pagination, continuation, or request reassignment.
4. **Interpretation**: retain transport/body facts, decoding and parsing, query-shape validation, ArcGIS errors, transfer-limit state, observed OIDs and original `anp_nomb` attribute values, and local persistence separately. Preserve matches on a transfer-limited response but classify that result as incomplete. Empty is an observation at the reviewed point only and fails the separate expected-positive check.
5. **Evidence**: use a new exclusive query-evidence root and record layout. Never write to or mutate Feature 002 evidence. Write each applicable body before its referencing JSON record; retain prior/partial evidence on failures and report local failures separately.

See [research.md](./research.md), [data-model.md](./data-model.md), [module contracts](./contracts/modules.md), and [quickstart.md](./quickstart.md) for details.

## Request and Response Limits

The saved Feature 002 metadata (consulted 2026-10-27) reports `maxRecordCount=200000`, `supportsPagination=true`, and order-by support. This is a source maximum snapshot, not an operational target. Propose `resultRecordCount=5000` for point queries, a substantially smaller test bound that still permits multiple observed matches while constraining interpretation and response size. It is not asserted that the source currently honors that cap; if the service returns more than requested, preserve what was observed and mark the response/contract violation incomplete. No pagination is allowed.

Propose per-response stop thresholds of 16 MiB for a candidate geometry and 8 MiB for a point result, with per-stage stop thresholds of 32 MiB and 16 MiB respectively. Candidate threshold rationale: one polygon can be vertex-heavy; 16 MiB is a proposed point at which to stop requesting more chunks, not a bound on one feature's full body size. Point threshold rationale: 5,000 rows and the saved 150-character string field plus OID should fit within 8 MiB under ordinary compact JSON, including substantial escaping margin; this is an estimate, not a measured server guarantee. Stage totals equal the two per-layer thresholds. At the first threshold reached, preserve every complete chunk already delivered, including the whole crossing chunk, record received and preserved counts plus threshold scope/value and overshoot, then stop requesting further chunks. A full delivered chunk can exceed the remaining allowance, so byte count and persisted body size can overshoot a threshold; bytes already in flight may also be delivered. These are application-level read-stop thresholds, not hard memory, network-transfer, or storage bounds. Mark the response incomplete, record `response_byte_threshold_reached`, and do not decode or interpret it. If the stage threshold is reached, do not begin another layer request. This retains FR-011's all-delivered-bytes requirement; it does not require revising FR-011/SC-002. If snapshot capabilities differ, leave the affected operation unresolved; no discovery request is added.

## Field Review

The saved raw layer metadata confirms `objectid` is `esriFieldTypeOID` and `anp_nomb` is `esriFieldTypeString` (length 150, alias `anp_nomb`) on both layers. It supplies no description confirming `anp_nomb` semantics. It reports distinct `displayField` values (`anp_codi` for layer 1, `c_nomb` for layer 8); that difference alone does not establish a conflict. Preserve `objectid` as the technical identifier and `anp_nomb` as an original source attribute, without calling it an official name or verified display label. This semantic uncertainty does not block the technical identifier-match test.

## Project Structure

### Documentation

```text
specs/003-sernanp-spatial-query-probe/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
└── contracts/
    └── modules.md
```

`tasks.md` belongs to a later Spec Kit task-generation step and is intentionally not created here.

### Proposed Source Layout (Not Created)

```text
scripts/
├── sernanp-spatial-query-probe.js           # Native ESM entry point
├── sernanp-spatial-query-probe-core.js      # Side-effect-free orchestration and reporting
├── sernanp-spatial-query-request.js         # Fixed approved endpoints and body observations
├── sernanp-candidate-geometry.js            # Validation, point derivation, independent check
├── sernanp-query-interpretation.js          # Decode, parse, validate query result
└── sernanp-spatial-query-evidence.js        # Query-specific exclusive evidence

scripts/__tests__/
└── sernanp-spatial-query-probe.test.js
```

This is a proposal, not an approved file-level implementation task list. Reuse behavior and principles from Feature 002 without changing its source files, contracts, or evidence.

**Structure Decision**: Keep Feature 003 in the existing `scripts/`, `scripts/__tests__/`, and feature-specific `specs/` conventions. Do not add a production connector, shared framework, fixture directory, or modify Feature 002. Keep stages independently invocable so authorization and the manual-review interval cannot be bypassed by orchestration.

## Complexity Tracking

No constitution violation is proposed. A geometry dependency is not accepted by this draft; review its license, maintenance, Node compatibility, geometry behavior, and dependency impact before selection.
