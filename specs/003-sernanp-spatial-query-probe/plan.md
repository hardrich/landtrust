# Implementation Plan: SERNANP Point-Query Feasibility

**Branch**: `003-sernanp-spatial-query-probe`  
**Date**: 2026-10-27  
**Status**: Draft — pending Richard's review of the proposal and open issues  
**Specification**: [spec.md](./spec.md)

## Summary

Plan two separately authorized, sequential research stages for layers 1 and 8: one candidate-polygon acquisition per layer, followed by offline geometry derivation and human review, then (only after approval) one point-intersection request per reviewed layer. Preserve query-specific original response bytes, request parameters, provenance, derivation, review, interpretation, transfer-limit state, and persistence outcomes. Keep all artifacts separate from Feature 002 evidence. Do not infer territorial coverage or product risk.

The candidate-selection proposal is one bounded feature query ordered by `objectid ASC`, with `resultRecordCount=1`; an empty, limited, malformed, or unusable response leaves that layer unresolved and does not trigger another candidate request. The proposed point method is a deterministic pole-of-inaccessibility search over each polygon component, followed by independent strict-interior and boundary-clearance verification. Geometry dependencies remain proposed pending review.

## Technical Context

**Language/Version**: JavaScript, Node.js 24.21.0, native ESM.  
**Dependencies**: Existing npm/Jest/Babel/ESLint/Prettier setup. A geometry algorithm, verifier, and coordinate-transform dependency are proposals only; none is selected or installed by this plan.  
**Storage**: Query-specific JSON records and exact body bytes under `evidence/local/sernanp-spatial-query/<stageRunId>/`; this root is distinct from Feature 002's `evidence/local/sernanp/`.  
**Testing**: Existing Jest with `babel-jest`; deterministic synthetic fixtures and controlled dependencies, no live network in unit tests.  
**Target Platform**: Windows PowerShell reference environment; native Node.js ESM for the CLI entry point.  
**Project Type**: Bounded E0 research CLI and internal modules.  
**Performance Goals**: No throughput target. Each authorized live stage is limited to one candidate-acquisition request and one point-query request per layer, sequentially.  
**Constraints**: Maximum four SERNANP requests across both stages; separate explicit authorization for each stage; explicit timeout for each request; no retries, pagination, continuation, automatic candidate replacement, arbitrary URLs, feature-002 evidence changes, or unsupported geometry assumptions. A source-declared feature count limit exists in the saved metadata; no source byte-size limit was found.

## Constitution Check

### Before Research

- Separation of source access, interpretation, and evidence: **Pass**. The design uses distinct request, geometry/interpretation, and evidence responsibilities.
- Source provenance and unknowns: **Pass**. Original bytes and explicit unknown states are preserved; empty results do not imply coverage or absence of risk.
- Bounded read-only work: **Pass with a review gate**. Four request attempts maximum; each stage requires its own authorization. No live call is authorized by this plan.
- No unreviewed dependency or fabricated geometry: **Pass**. The geometry dependency remains a proposal; the point is reviewed before any point query.
- Assessment claims: **Pass**. Results remain point/layer/query observations only.

### After Design

The design preserves the same invariants. The still-open response-byte bound and metadata display-field mismatch are explicit gates before live point queries. No implementation, dependency installation, live request, coverage conclusion, or product-risk conclusion is claimed.

## Proposed Design

1. **Candidate-acquisition stage**: for each layer, make no more than one fixed-endpoint GET request. Request the first feature in ascending `objectid` order with a one-feature result limit and the accepted fields `objectid,anp_nomb`. Preserve the complete response and request facts. Do not issue a separate discovery query. If the service does not honor or support the one-feature/order constraints, return an unresolved candidate outcome; do not choose another feature.
2. **Offline derivation and review**: validate the returned geometry and source spatial reference; preserve the original candidate response and geometry. Derive a point deterministically, run an independent strict-interior check against the candidate (including holes and all multipart components), preserve the method/version/precision/CRS/transformation and verification results, and require Richard's human review. A changed candidate or derivation invalidates prior review.
3. **Point-query stage**: a separate operation and explicit authorization are required after review. Query only the reviewed point in the reviewed source CRS, for approved layers, with `esriGeometryPoint`, `esriSpatialRelIntersects`, `outFields=objectid,anp_nomb`, `returnGeometry=false`, and JSON response format. Use one request per reviewed layer; no retries, pagination, or continuation.
4. **Interpretation**: retain transport/body facts, decoding and parsing, query-shape validation, ArcGIS errors, transfer-limit state, observed identifiers/labels, and local persistence separately. Preserve matches on a transfer-limited response but classify that result as incomplete. Empty is an observation at the reviewed point only.
5. **Evidence**: use a new exclusive query-evidence root and record layout. Never write to or mutate Feature 002 evidence. Write each applicable body before its referencing JSON record; retain prior/partial evidence on failures and report local failures separately.

See [research.md](./research.md), [data-model.md](./data-model.md), [module contracts](./contracts/modules.md), and [quickstart.md](./quickstart.md) for details.

## Request and Response Limits

The saved Feature 002 layer metadata (consulted 2026-10-27) reports `maxRecordCount=200000`, `supportsPagination=true`, and `advancedQueryCapabilities.supportsOrderBy=true` for both layers. ArcGIS documentation describes `resultRecordCount` as limited by the layer's `maxRecordCount` and the applicable result type. The candidate query therefore proposes `resultRecordCount=1`; the point query proposes `resultRecordCount=200000` with no `resultType` override, using the saved default layer limit. No pagination is allowed.

These are feature-count bounds, not response-byte bounds. A one-feature candidate may contain a large geometry, and neither the saved metadata nor the reviewed ArcGIS Query documentation provided a maximum response size in bytes. The current accepted specification has no numerical byte cap. Do not invent one in implementation: Richard must decide whether the one-feature and 200,000-feature ceilings with unadvertised byte sizes are acceptable or whether the specification should add a local response-byte limit before authorizing either live stage. If current layer metadata is materially different from the saved snapshot, the fixed one-request limit prevents a metadata refresh; treat the applicable capability/limit as unknown and leave the point query unresolved.

## Field Review

The saved raw layer metadata confirms `objectid` is an `esriFieldTypeOID` on both layers. It lists `anp_nomb` as an `esriFieldTypeString` with alias `anp_nomb` on both. It does not supply field descriptions. It also reports `displayField=anp_codi` for layer 1 and `displayField=c_nomb` for layer 8. Thus, the identifier role of `objectid` is supported, but the user-facing/display-label meaning of `anp_nomb` is not established by the available metadata and conflicts with each layer's `displayField`. The implementation must not silently substitute fields because the accepted specification names `anp_nomb`; Richard should review whether to amend that requirement or retain it as a source-name attribute without calling it a verified display label.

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
