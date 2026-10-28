# Implementation Plan: SERNANP Point-Query Feasibility

**Branch**: `003-sernanp-spatial-query-probe`  
**Date**: 2026-10-27  
**Status**: Stage 1 candidate acquisition and observation accepted by Richard; the overall plan and stages 2–4 remain Draft.
**Specification**: [spec.md](./spec.md)

## Summary

Plan incremental feasibility work in four reviewable stages: (1) candidate acquisition and observation; (2) offline inspection, point preparation, and independent verification; (3) separately authorized point queries; and (4) findings and design follow-up. Stage 1 preserves each candidate response and records request/body outcomes and structural geometry characteristics; it is independently implementable without a geometry algorithm, projection library, topology verdict, or general numerical-error policy. Select the stage 2 approach only after inspecting the preserved candidates. Preserve query-specific original response bytes and provenance, keep all artifacts separate from Feature 002 evidence, and do not infer territorial coverage or product risk.

The accepted candidate request is one GET to each approved `/query` endpoint, using `URLSearchParams` with `where=1=1`, `outFields=objectid,anp_nomb`, `returnGeometry=true`, `returnIdsOnly=false`, `returnCountOnly=false`, `orderByFields=objectid ASC`, `resultRecordCount=1`, and `f=json`. Process layer 1, then layer 8, sequentially; there is no selector, retry, pagination, discovery, replacement, or reassignment. Candidate-set transfer state remains distinct from structural observations about the returned geometry. Empty, malformed, multiple-feature, or structurally unsupported outcomes remain observable and never trigger another candidate request. The accepted candidate read-stop thresholds are 16 MiB per response and 32 MiB for the acquisition stage. Point limits remain proposals; derivation dependencies, projection, and numerical policy are deferred until actual candidate geometries are inspected.

## Technical Context

**Language/Version**: JavaScript, Node.js 24.21.0, native ESM.  
**Dependencies**: Existing npm/Jest/Babel/ESLint/Prettier setup. The proposed geometry packages were installed only in the reported isolated temporary experiment; no geometry dependency is selected, adopted, or installed in the repository. Direct pins do not freeze transitive resolution.
**Storage**: Query-specific JSON records and unchanged complete body chunks delivered to the application under `evidence/local/sernanp-spatial-query/<stageRunId>/`; this root is distinct from Feature 002's `evidence/local/sernanp/`. Accepted Stage 1 candidate thresholds are 16 MiB per response and 32 MiB per acquisition stage. A complete crossing chunk may cause overshoot; thresholds are not hard memory, network-transfer, or storage bounds. Point-stage thresholds remain proposals. The thresholds do not amend FR-011/SC-002.
**Testing**: Existing Jest with `babel-jest`; deterministic synthetic fixtures and controlled dependencies, no live network in unit tests.  
**Target Platform**: Windows PowerShell reference environment; native Node.js ESM for the CLI entry point.  
**Project Type**: Bounded E0 research CLI and internal modules.  
**Performance Goals**: No throughput target. Each authorized live stage is limited to one candidate-acquisition request and one point-query request per layer, sequentially. Offline derivation has a proposed deterministic one-million-probe budget per candidate package, total across components; exhaustion produces no usable point.
**Constraints**: Maximum four SERNANP requests across both stages; separate explicit authorization for each stage; explicit timeout for each request; no retries, pagination, continuation, automatic candidate replacement, arbitrary URLs, feature-002 evidence changes, or unsupported geometry assumptions. Stage 1 candidate limits are accepted; point-stage limits remain proposals. The saved source maximum of 200,000 is not the proposed operational point-query limit. Read-stop thresholds are application policies, not source limits or hard memory, network-transfer, or storage bounds.

## Constitution Check

### Before Research

- Separation of source access, interpretation, and evidence: **Pass**. The design uses distinct request, geometry/interpretation, and evidence responsibilities.
- Source provenance and unknowns: **Pass**. Original bytes and explicit unknown states are preserved; empty results do not imply coverage or absence of risk.
- Bounded read-only work: **Pass with a review gate**. Four request attempts maximum; each stage requires its own authorization. No live call is authorized by this plan.
- No unreviewed dependency or fabricated geometry: **Pass**. The geometry dependency remains a proposal; the point is reviewed before any point query.
- Assessment claims: **Pass**. Results remain point/layer/query observations only.

### After Design

The design preserves the same invariants. Stage 1 authorization-reference handling, fixed request/evidence contract, timeout wiring, and accepted candidate read-stop thresholds are specified below and in the contracts. Point-stage byte/feature budgets remain proposals. Geometry dependency, projection, topology handling, and numerical policy are deferred to stage 2 after candidate inspection. The distinct displayField values do not establish a semantic conflict for `anp_nomb`; that field remains an unconfirmed source attribute. The isolated temporary dependency installation and synthetic checks are reported in [research.md](./research.md); no repository dependency adoption, implementation, live request, coverage conclusion, or product-risk conclusion is claimed.

## Proposed Design

1. **Candidate acquisition and observation**: for each separately authorized layer, make no more than one fixed-endpoint request. Request at most one feature, ordered by `objectid ASC`, with fields `objectid,anp_nomb` and candidate geometry. Preserve original bytes under the proposed read-stop policy. Record request outcome, elapsed time, bytes, available HTTP facts, response shape, candidate identifier/attribute values, geometry member/CRS declaration, dimensions/rings/coordinates/extent when structurally observable, and transfer-flag state. These observations do not validate topology, establish geometric eligibility, or invent a point. An absent, empty, malformed, multiple-feature, or unsupported response remains an observation; never discover or replace a candidate.
2. **Offline inspection, point preparation, and independent verification**: after the preserved candidate packages exist, inspect their actual structures and characteristics, then select a bounded supported-geometry contract and compare derivation alternatives. Resolve topology checks, projection, precision, work limit, and numerical acceptance for the observed candidates. Derive and independently verify the exact serialized point against the preserved geometry; record unsupported cases as unresolved findings. Require human review; a changed candidate/derivation invalidates review. This stage makes no source request.
3. **Separately authorized point queries**: after review, accept only the reviewed package and point/CRS. Use `where=1=1`, `geometryType=esriGeometryPoint`, explicit `inSR`, `spatialRel=esriSpatialRelIntersects`, `outFields=objectid,anp_nomb`, `returnGeometry=false`, `returnIdsOnly=false`, `returnCountOnly=false`, proposed `resultRecordCount=5000`, and `f=json`. At most one request per reviewed layer; no retries, pagination, continuation, or reassignment.
4. **Findings and design follow-up**: preserve transport/body, decoding/parsing, result-shape, ArcGIS error, transfer-limit, observed match, and persistence states separately. Report matches, empty results, incomplete/unresolved cases, and unsupported geometry without coverage or risk conclusions. Record evidence-based follow-up decisions; do not expand requests or revise Feature 002.
5. **Evidence handling across stages**: use query-specific exclusive evidence and never write to or mutate Feature 002 evidence. Persist each applicable body before its referencing record; preserve earlier/partial files on local failure and report persistence failures separately.

See [research.md](./research.md), [data-model.md](./data-model.md), [module contracts](./contracts/modules.md), and [quickstart.md](./quickstart.md) for details.

## Deferred Geometry Research (Draft; Stage 2)

The isolated experiment is feasibility evidence for later comparison only; it does not select an algorithm or establish production geometry support. Inspect the preserved candidate geometries before choosing a supported input contract, algorithm, topology validator, or projection. The prior simple 2D ArcGIS rings contract, winding/containment grouping, fail-closed cases, polylabel, proj4, Turf, and `E_num` policy remain deferred proposals documented in [research.md](./research.md), not prerequisites to stage 1.

If polylabel remains a stage 2 candidate after inspection, the one-million evaluation budget and its no-point-on-exhaustion behavior remain an unaccepted proposal. Its observed narrow-fixture work count is not a general bound, and unmodified polylabel lacks a budget hook. Do not adopt the experiment's two-second stress timeout as a production default.

Any stage 2 numerical acceptance policy must distinguish exact-polygon membership from source positional accuracy. The proposed `E_num` approach and unknown-source-tolerance treatment remain alternatives for review after the actual geometry is known; none is accepted by this plan. No such policy is needed to implement stage 1 structural observations.

## Stage 1 Gate (Accepted Scope; Implementation and Live Execution Still Gated)

Richard has accepted the Stage 1 design choices in the specification. This authorization permits Stage 1 task generation only; implementation is not authorized by this decision. The CLI requires `--stage candidate-acquisition --authorization-ref <id> --timeout-ms <milliseconds>`; the reference records external approval but does not establish it. Use the Feature 002 positive decimal integer timeout range, independently for each layer through body reading, with no default. The operation requests both layers in order 1 then 8 with the exact GET parameters stated above. Persist each available attempt before starting the next; continue after a source outcome only if it was persisted; stop on local failure. The 16 MiB response and 32 MiB stage thresholds preserve complete delivered chunks, including overshoot, and are not hard resource bounds. Exit 0 requires both layers to satisfy the structural-observation criterion and persist; exit 1 reports persisted outcomes where that criterion is not met, including empty, incomplete, source-failure, or threshold-stopped outcomes; exit 2 is configuration or local execution/persistence failure. See the CLI and module contracts for details.

This gate authorizes task generation and bounded Stage 1 implementation scope only; it is not live-request authorization. Geometry algorithm, projection, topology validity, numerical policy, point-query limits, point-stage authorization, and stages 2–4 remain deferred.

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

No constitution violation is proposed. The isolated package run exposed transitive-version drift (`wkt-parser` 1.6.0 versus earlier proposed 1.5.6; `robust-predicates` 3.0.3 versus earlier proposed 3.0.2) under valid semver ranges. Direct exact pins alone do not freeze that graph; a reviewed package lock would. Before adoption, review the `mgrs` OpenMap/LGPL-origin and OpenMap-license notices, proj4's included Apache-2.0 notice alongside its MIT manifest, and the Unlicense notice for `robust-predicates`. Manifest fields alone do not resolve included-file obligations. No dependency is accepted by this draft.
