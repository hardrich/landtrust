# Quickstart: SERNANP Point-Query Feasibility

**Status**: Draft — implementation and live stages are not authorized by this guide.  
**References**: [specification](./spec.md), [plan](./plan.md), [research](./research.md), [data model](./data-model.md), [CLI contract](./contracts/cli.md).

## Scope and Stage Order

The feature is planned as two separate live stages with an offline human-review interval between them:

1. Candidate acquisition: at most one request per layer, in order 1 then 8. Preserve the response and at most one polygon candidate. No discovery call and no replacement candidate.
2. Offline derivation/review: derive and independently verify a strictly interior point, then review the exact geometry, identity, CRS, derivation and point. This stage makes no source request.
3. Point query: only after separate explicit authorization and an approved review record. At most one request per approved layer, in order 1 then 8.

The total maximum is four SERNANP requests. Candidate acquisition and point query require distinct authorizations. An unused request cannot be reassigned. Nothing in this draft or its commands authorizes a source request.

## Offline Verification (After Implementation)

Use controlled synthetic bodies and geometry fixtures only. No SERNANP request is part of unit testing. The test suite must cover:

- Candidate one-feature limit, stable candidate selection, no replacement, empty candidate, unsupported/invalid geometry, holes, multipart geometry, CRS/transform failures, boundary points, precision round-trip, and independent-verifier disagreement.
- Query positive result including the candidate OID, multiple matches, empty result, malformed UTF-8/JSON, unexpected shapes, ArcGIS error, HTTP error, interrupted body, timeout/no response, transfer limit with and without observed features, and local persistence errors.
- Sequential layer order, no overlap, each request's explicit timeout, the four-request ceiling, separate authorizations, and refusal to run a point query without reviewed candidate provenance.
- Exact original-byte preservation, query-specific filenames and records, exclusive collisions, body-before-record ordering, stage-manifest ordering, and no mutation of Feature 002 evidence.
- Import safety and bounded output without raw bodies or credentials.

Intended focused commands once the test file exists:

```powershell
npm.cmd test -- --runInBand --runTestsByPath scripts/__tests__/sernanp-spatial-query-probe.test.js
npm.cmd exec -- eslint scripts/sernanp-spatial-query-probe.js scripts/sernanp-spatial-query-probe-core.js scripts/sernanp-spatial-query-request.js scripts/sernanp-candidate-geometry.js scripts/sernanp-query-interpretation.js scripts/sernanp-spatial-query-evidence.js
npm.cmd exec -- prettier --check scripts/sernanp-spatial-query-probe.js scripts/sernanp-spatial-query-probe-core.js scripts/sernanp-spatial-query-request.js scripts/sernanp-candidate-geometry.js scripts/sernanp-query-interpretation.js scripts/sernanp-spatial-query-evidence.js scripts/__tests__/sernanp-spatial-query-probe.test.js
```

These commands are proposals; they have not been run, and the named source/test files do not exist as part of this planning task.

## Live Candidate Acquisition

Only after implementation review and separate explicit authorization for this stage, supply an explicit timeout for each request and run the candidate-acquisition stage once. It may make no more than one request per layer. Review the saved body and record, confirm the requested layer and object ID, and verify that exactly one supported polygon was returned. A failure, empty response, transfer limit, unsupported query parameter, or unusable geometry leaves that layer unresolved. Do not search for another candidate.

## Offline Candidate Review Gate

Before any point-query command:

- Verify the preserved source body, candidate feature ID, requested layer and source CRS.
- Review the geometry and its ring/component interpretation, derivation method and exact version, working CRS and transformations, derivation precision, independently measured strict-interior/boundary clearance, exact serialized query point, and verifier result.
- Record human approval linked to the exact geometry and derivation. Any changed geometry, method, CRS or point requires new review.
- Resolve the `anp_nomb` label-field discrepancy and the point-query response-byte limit identified in [research.md](./research.md).

If any item is unknown or fails, no point query is made for that layer.

## Live Point Query

Only after the offline gate and a separate explicit point-query authorization, run one point-query request per approved reviewed layer with an explicit independent timeout. The request uses the fixed layer operation, reviewed point/CRS, `esriGeometryPoint`, `esriSpatialRelIntersects`, `outFields=objectid,anp_nomb`, `returnGeometry=false`, and the reviewed feature-count limit. No retry, pagination, continuation, or automatic search for an empty response is allowed.

Review raw-body byte counts, HTTP/body state, decoding/parsing/shape, ArcGIS errors, transfer-limit state, every returned ID/label value, candidate-ID inclusion, and persistence status separately. A transfer-limited response preserves observed matches but is incomplete. Empty is not evidence of coverage or no risk. Positive establishes only the point/layer/query relationship.

Keep all Feature 003 evidence under its query-specific local path. Do not write to Feature 002 evidence, print raw bodies, or commit local live evidence without separate review. Neither a positive nor empty result establishes district coverage, territorial risk, ownership, buildability, purchase safety, or future source reliability.
