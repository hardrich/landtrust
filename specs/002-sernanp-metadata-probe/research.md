# Research: SERNANP Metadata Probe

**Status**: Draft — timeout documentation review; other technical topics pending.

## Evidence Status

This document records technical documentation reviewed during the shared design review. It does not claim local runtime experiments, implemented behavior or live SERNANP requests.

## Official References

- Node.js 24.21.0 timers: https://nodejs.org/download/release/v24.21.0/docs/api/timers.html
- Node.js 24.21.0 AbortController and AbortSignal: https://nodejs.org/download/release/v24.21.0/docs/api/globals.html
- Fetch Standard: https://fetch.spec.whatwg.org/#abort-fetch

## Documentation Findings

### Timer range and scheduling

Node.js 24.21.0 documents that `setTimeout` changes delays greater than 2147483647, below 1, or NaN to 1 millisecond. Fractional delays are truncated.

Callbacks are not guaranteed to execute exactly at the requested time. A configured timeout is not a hard real-time deadline.

clearTimeout cancels the scheduled timer.

### Cancellation

AbortController signals cancellation to participating operations. Its abort reason is available through signal.reason.

The Fetch Standard defines abort handling for the request and response body. Application-owned chunks already received must be retained separately; cancellation does not persist evidence for the application.

Runtime behavior and interruption races still require controlled offline verification.

## Proposed Timeout Design

- Accept explicit decimal integer milliseconds in the range 1 through 2147483647 inclusive. Reject values outside that range before requests; do not rely on runtime coercion. No default is selected.
- Create one AbortController and timer per layer attempt.
- Pass its signal to fetch and retain cancellation through response-body reading.
- On timer expiry, record an application-owned timeout cause and abort the attempt.
- Do not classify a failure as our configured timeout solely from a generic error name or message.
- Clear the timer on every completion or failure path.
- Preserve already received chunks and mark interrupted bodies incomplete.
- Do not terminate the process from the timer callback.
- Do not use Promise.race alone as a substitute for cancelling the request.
- Keep source failures independent so the other layer can still be attempted.
- Record actual elapsed duration; event-loop scheduling may delay cancellation.

These are implementation proposals grounded in the documentation, not executed verification.

## Verification Still Required

Controlled offline tests must cover:
- Missing, invalid and out-of-range timeout values.
- Expiry before response headers.
- Expiry during streamed body reading.
- Normal completion and timer cleanup.
- Network failures distinct from configured timeout.
- Independent timers for the two layer attempts.
- Preservation of received chunks after interruption.

## Deferred Topics

- Response decoding and invalid-encoding behavior.
- Exclusive filesystem creation and collision handling.
- Precise evidence schema and finding codes.
- Cross-document reconciliation of the proposed timeout range.
- SERNANP availability, authentication and actual responses during later explicit live research execution.
