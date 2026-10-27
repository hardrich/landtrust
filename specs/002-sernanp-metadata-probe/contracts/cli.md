# CLI Contract: SERNANP Metadata Probe

**Status**: Draft - proposed interface; implementation pending.

References:
- [Specification](../spec.md)
- [Plan](../plan.md)
- [Evidence data model](../data-model.md)

## Entry Point

Run from the repository root:

`node scripts/sernanp-metadata-probe.js --timeout-ms <milliseconds>`

This is a proposed command. The script has not been implemented by this planning work.

Every valid execution processes both approved layers, 1 and 8, sequentially. There is no layer-selection option or user-supplied source URL.

## Arguments

| Input | Behavior |
| --- | --- |
| --timeout-ms <milliseconds> | Required for source execution; no default |
| --help | Accepted as a standalone argument; prints usage without source requests or evidence creation |

The initial interface accepts the separate-token form shown above. Other option forms, aliases and positional arguments are unsupported.

The timeout value must consist of decimal digits representing an integer from 1 through 2147483647 inclusive. Leading zeros are allowed; signs, fractions, exponent notation, whitespace inside the value, zero and out-of-range values are rejected.

Reject unknown options, duplicate options, missing values and additional positional arguments. Do not read a timeout from configuration files or environment variables.

Validate all arguments before creating evidence or making requests.

## Timeout Semantics

The configured duration applies independently to each layer attempt, from request initiation through response-body reading.

The timer requests cancellation; event-loop scheduling can delay its callback. Record actual elapsed duration. The timeout is not a hard real-time deadline or an overall limit on local interpretation and filesystem operations.

There are no automatic retries. Timeout does not establish permanent source unavailability.

## Exit Codes

| Code | Meaning |
| --- | --- |
| 0 | Standalone help completed, or both layers produced valid metadata under FR-20 and all required evidence was persisted |
| 1 | Both layer outcomes were persisted, but at least one source response did not produce valid metadata |
| 2 | Configuration error, unexpected local execution error or evidence-persistence failure |

Local errors take precedence over source outcome codes.

If initial evidence preparation fails, make no source requests. If a later local error prevents reliable continuation, preserve existing evidence and do not fabricate outcomes for unattempted layers.

## Console Reporting

- Help prints usage and the required timeout configuration without running the probe.
- Configuration errors explain the invalid input.
- Completed executions identify the executionId and evidence location.
- Layer summaries identify requestedLayerId and describe observed outcomes.
- Source failures remain visible even when evidence was saved successfully.
- Local errors identify the affected operation or path when available.
- Do not claim successful evidence persistence after a write failure.
- Do not print raw response bodies as ordinary console summaries.
- Exact console wording is not a machine-readable interface contract.

## Evidence and Interpretation Limits

Evidence follows data-model.md and is stored under repository-root evidence/local/sernanp/<executionId>/.

Help and invalid configuration create no execution evidence.

Passing execution does not establish territorial coverage, successful spatial queries, absence of risk or purchase safety. Each new live execution must be explicit; the CLI does not schedule repeated requests.

## Verification Status

This document defines proposed behavior only. No command, source request or verification test is claimed as executed.
