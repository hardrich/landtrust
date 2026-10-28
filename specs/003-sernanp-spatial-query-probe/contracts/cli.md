# CLI Contract: SERNANP Point-Query Feasibility

**Status**: Draft — proposed stage-separated command; Richard review pending.  
**Scope**: Local E0 research CLI only. A command example is not authorization to run it.

## Entry and Import Safety

Proposed native ESM entry: `scripts/sernanp-spatial-query-probe.js`. Importing its side-effect-free core must not contact a service, create evidence, print output, or terminate the process. Direct invocation is the only route to CLI output or orchestration.

## Proposed Arguments

Each live operation requires an explicit stage, separate authorization reference, and timeout. Offline derivation/review does not contact the source and does not use a request timeout. No defaults, environment configuration, arbitrary URL/path, retry, or combined live-stage mode is allowed.

```text
node scripts/sernanp-spatial-query-probe.js --stage candidate-acquisition --authorization-ref <id> --timeout-ms <milliseconds>
node scripts/sernanp-spatial-query-probe.js --stage derive-review [--candidate-package-layer-1 <id>] [--candidate-package-layer-8 <id>]
node scripts/sernanp-spatial-query-probe.js --stage point-query --authorization-ref <id> [--candidate-package-layer-1 <id>] [--candidate-package-layer-8 <id>] --timeout-ms <milliseconds>
```

- `--stage candidate-acquisition` runs only the candidate-acquisition stage, at most once for each approved layer 1 and 8.
- `--stage point-query` runs only queries for reviewed candidate packages supplied by their fixed package IDs; it never obtains or replaces a candidate.
- `--stage derive-review` is offline: it derives a proposed point and independent-check record for the specified candidate packages, without source requests. It does not approve a point. A human reviewer inspects original geometry, provenance, CRS, method, exact point and verifier outputs, then records a separate review bound to the candidate-geometry and derivation hashes. Point-query mode rejects missing, rejected, or hash-mismatched review records.
- `--authorization-ref <id>` is mandatory for each live-stage invocation and refers to Richard's separately recorded approval for that stage/layer set and timeout. It is a documentary reference, not proof or enforcement of authorization. Each stage invocation requires a separate explicit authorization; the CLI cannot authorize itself.
- Point-query mode accepts one fixed UUID package ID per layer using the layer-specific flags; at least one is required. IDs resolve only to `candidate-packages/<UUID>/candidate-package.json` under the query evidence root. Reject malformed IDs and path separators. Omission means that layer is not attempted. No positional IDs or arbitrary paths.
- `--timeout-ms` is mandatory and follows Feature 002's accepted positive decimal integer range, 1 through 2147483647. It applies independently to each request, including body reading.
- `--timeout-ms` and `--authorization-ref` are not accepted for `derive-review`; that offline operation is not a live authorization stage.
- Candidate package references resolve only below the approved query-evidence root. Use one flag per approved layer; at least one layer-specific package flag is required for derive-review or point-query. The offline derive-review operation writes `derivation.json`; a human records their decision in `review.json` bound to geometry/derivation hashes. They do not permit a filesystem path or service URL to be supplied as a source.
- Standalone `--help` performs no request and creates no evidence. Unknown, missing, duplicate, positional, or malformed arguments are configuration errors.

The command only makes the selected stage available. It cannot prove that a separate human authorization occurred. The operator must have explicit approval for each stage before invoking that command; the required reference is recorded in the manifest. This procedural authorization is not a permission token and must not be described as cryptographic or access-control enforcement.

## Output

Output is bounded to stage ID, approved layer, progress/stage, elapsed time, evidence location, interpretation status, observed identifiers/labels, transfer-limit state, and available error name/message/code summaries. Do not print raw response bodies, secrets, or full proxy URLs. Runtime diagnostics do not establish a DNS, TLS, network, server, or infrastructure cause.

Candidate acquisition output must say that a returned candidate awaits offline geometry derivation and human review; it must not imply readiness for point query. Point-query output must distinguish complete match, empty result, transfer-limited/incomplete result, source failure, and local persistence failure. Empty is not coverage or absence of risk; positive is only a point/layer/query observation.

## Proposed Exit Codes

These codes are proposals for Richard review; the feature specification does not currently define CLI exit codes.

- `0`: all attempted stage outcomes were persisted and the stage's verification criterion passed. Candidate acquisition requires one individually eligible candidate geometry and explicit `exceededTransferLimit=false` per attempted layer; true/invalid/absent set state remains disclosed and yields code 1 while retaining an eligible geometry package when possible. Point-query success requires complete valid responses and every expected candidate OID observed.
- `1`: all attempted outcomes were persisted, but the stage criterion did not pass. This includes source/interpretation failure, invalid/incomplete/transfer-limited output, and valid empty observations. Empty remains a valid recorded observation; it is code 1 in point-query mode because the planned point is an expected-positive candidate point, and the report separately says `empty` and `expectedPositive=false`. No search is repeated.
- `2`: configuration or local execution/persistence failure. Do not claim a complete evidence set when persistence failed.

Help returns `0`; invalid configuration or missing authorization reference returns `2` before requests/evidence. A stage stops before another request if a local failure prevents reliable continuation. Successfully persisted source failures do not automatically trigger retries.

No command is run by this planning task. Any later live stage requires its own explicit authorization.
