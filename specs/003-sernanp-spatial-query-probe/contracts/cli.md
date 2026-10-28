# CLI Contract: SERNANP Point-Query Feasibility

**Status**: Stage 1 candidate-acquisition CLI decisions accepted by Richard; derive-review and point-query CLI proposals remain Draft.
**Scope**: Local E0 research CLI only. A command example is not authorization to run it.

## Entry and Import Safety

Proposed native ESM entry: `scripts/sernanp-spatial-query-probe.js`. Importing its side-effect-free core must not contact a service, create evidence, print output, or terminate the process. Direct invocation is the only route to CLI output or orchestration.

## Arguments (Stage 1 Accepted; Later Stages Draft)

Each live operation requires an explicit stage, separate authorization reference, and timeout. For accepted Stage 1, require exactly `--stage candidate-acquisition --authorization-ref <id> --timeout-ms <milliseconds>`; both approved layers are attempted sequentially in order 1 then 8, with at most one request each and no layer selector. The timeout must be a decimal integer from 1 through 2147483647, following Feature 002, applies independently through each response-body read, and has no default. The authorization reference documents Richard's external approval; it does not establish or create authorization. Standalone help and invalid configuration make no requests and create no evidence. Offline derivation/review does not contact the source and does not use a request timeout. No defaults, environment configuration, arbitrary URL/path, retry, or combined live-stage mode is allowed. Arguments for later stages remain proposals.

```text
node scripts/sernanp-spatial-query-probe.js --stage candidate-acquisition --authorization-ref <id> --timeout-ms <milliseconds>
node scripts/sernanp-spatial-query-probe.js --stage derive-review [--candidate-package-layer-1 <id>] [--candidate-package-layer-8 <id>]
node scripts/sernanp-spatial-query-probe.js --stage point-query --authorization-ref <id> [--candidate-package-layer-1 <id>] [--candidate-package-layer-8 <id>] --timeout-ms <milliseconds>
```

- `--stage candidate-acquisition` runs only the candidate-acquisition stage, at most once for each approved layer 1 and 8.
- `--stage point-query` runs only queries for reviewed candidate packages supplied by their fixed package IDs; it never obtains or replaces a candidate.
- `--stage derive-review` is offline: it inspects the immutable, unapproved acquisition snapshot, derives a proposed point and independent-check record, and makes no source requests. It does not approve a point. A human reviewer inspects original geometry, provenance, CRS, method, exact point and verifier outputs, then records a separate review bound to the candidate-geometry and derivation hashes. Point-query mode rejects missing, rejected, or hash-mismatched review records.
- `--authorization-ref <id>` is mandatory for each live-stage invocation and refers to Richard's separately recorded approval for that stage/layer set and timeout. It is a documentary reference, not proof or enforcement of authorization. Each stage invocation requires a separate explicit authorization; the CLI cannot authorize itself.
- Point-query mode accepts one fixed UUID package ID per layer using the layer-specific flags; at least one is required. IDs resolve only to `candidate-packages/<UUID>/candidate-package.json` under the query evidence root. Reject malformed IDs and path separators. Omission means that layer is not attempted. No positional IDs or arbitrary paths.
- `--timeout-ms` is mandatory and follows Feature 002's accepted positive decimal integer range, 1 through 2147483647. It applies independently to each request, including body reading.
- `--timeout-ms` and `--authorization-ref` are not accepted for `derive-review`; that offline operation is not a live authorization stage.
- Candidate package references resolve only below the approved query-evidence root. Use one flag per approved layer; at least one layer-specific package flag is required for derive-review or point-query. The offline derive-review operation writes `derivation.json`; a human records their decision in `review.json` bound to geometry/derivation hashes. They do not permit a filesystem path or service URL to be supplied as a source.
- Standalone `--help` performs no request and creates no evidence. Unknown, missing, duplicate, positional, or malformed arguments are configuration errors.

The command only makes the selected stage available. It cannot prove that a separate human authorization occurred. The operator must have explicit approval for each stage before invoking that command; the required reference is recorded in the manifest. This procedural authorization is not a permission token and must not be described as cryptographic or access-control enforcement.

## Output

Output is bounded to stage ID, approved layer, progress/stage, elapsed time, evidence location, interpretation status, observed identifiers/labels, transfer-limit state, and available error name/message/code summaries. Do not print raw response bodies, secrets, or full proxy URLs. Runtime diagnostics do not establish a DNS, TLS, network, server, or infrastructure cause.

Candidate acquisition output reports request outcome, elapsed time, byte counts, available HTTP facts, decoding/parsing/response-shape status, returned feature count, candidate-set transfer-flag state, and structural geometry observations. It must say that any candidate snapshot is unapproved and awaits offline inspection/preparation; it must not report topology validity, geometric eligibility, a derived point, or readiness for point query. A valid empty observation, a persisted source failure, an incomplete/malformed response, and a local persistence failure are distinct statuses. Point-query output must distinguish complete match, empty result, transfer-limited/incomplete result, source failure, and local persistence failure. Empty is not coverage or absence of risk; positive is only a point/layer/query observation.

## Exit Codes

The following exit behavior is accepted for candidate acquisition. The point-query stage's corresponding criterion remains a proposal.

- `0`: for candidate acquisition, both layers 1 and 8 have persisted outcomes satisfying the structural-observation criterion: complete captured 2xx response, successful strict UTF-8/JSON parsing, no own root ArcGIS `error`, expected feature-set/row/attributes shape, exactly one returned feature, own `objectid` and `anp_nomb` keys, and a non-null object geometry member. Values are preserved without value-type normalization. This is a structural observation only; it does not assert valid topology, recognized CRS, usable OID type, geometric eligibility, or point readiness. Candidate transfer flag true/invalid remains visible but does not negate the observed feature. Point-query success criterion remains proposed and requires complete valid responses and every expected candidate OID observed.
- `1`: all available attempted outcomes were persisted but the candidate-observation criterion did not pass for either requested layer, including a valid empty observation, persisted source failure, incomplete or threshold-stopped body, decode/parse/shape failure, multiple returned features, missing requested attribute keys, or absent/null/non-object geometry. A zero-feature response with transfer flag false/absent is `empty`; zero features with true/invalid transfer state is incomplete, not empty. A stage byte threshold that prevents layer 8 from being attempted also yields 1 when all available attempted outcomes were persisted; do not fabricate a layer-8 response record. A persisted source failure is distinct from a valid empty observation. Point-query code 1 behavior remains proposed. No search is repeated.
- `2`: configuration or local execution/persistence failure. Do not claim a complete evidence set when persistence failed.

Help returns `0`; invalid configuration or missing authorization reference returns `2` before requests/evidence. A stage stops before another request if a local persistence/execution failure prevents reliable continuation. Successfully persisted source failures do not automatically trigger retries. A valid empty candidate observation returns `1` because no candidate feature was observed; it is not mislabeled as a source or local failure. No exit code establishes topology validity, point-query feasibility, coverage, or product risk.

No command is run by this planning task. Any later live stage requires its own explicit authorization.
