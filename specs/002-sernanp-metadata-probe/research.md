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

## Response Decoding

### Official Reference

Node.js 24.21.0 TextDecoder documentation:
https://nodejs.org/download/release/v24.21.0/docs/api/util.html#class-utiltextdecoder

This reference was reviewed during the shared design review. No local decoding experiment is claimed.

### Documentation Findings

TextDecoder supports UTF-8 decoding. With fatal enabled, invalid encoded input causes a TypeError instead of replacement decoding.

For UTF-8, ignoreBOM false omits an initial byte-order mark from decoded output. It does not modify the input bytes.

### Proposed Interpretation Policy

- Preserve all received body bytes separately before interpretation.
- Decode only completely received bodies for metadata recognition.
- Use UTF-8 with fatal true and ignoreBOM false.
- Treat decoding failure as an explicit source-response finding. Preserve the raw body, do not attempt JSON parsing and do not classify metadata as valid.
- Do not guess another encoding or silently repair invalid input.
- If present, retain the original Content-Type header as diagnostic evidence; it does not automatically change this interpretation policy.
- An initial UTF-8 BOM may be omitted from the interpretation copy while remaining present in raw evidence.
- Parse successfully decoded text as JSON without trimming or normalizing source values.
- Distinguish UTF-8 decoding failure from JSON syntax failure.
- Do not present an incomplete body's trailing byte sequence as a complete-response encoding defect. Preserve the partial bytes and interruption findings.
- A valid UTF-8 body containing a literal replacement character is not itself proof of a decoding error.

These are proposed implementation choices. They do not establish the encoding actually used by SERNANP.

### Offline Verification Needed

- Valid UTF-8 including Spanish accents and non-ASCII names.
- A multibyte character split across received chunks.
- Invalid UTF-8 in a completely read body.
- Valid UTF-8 containing invalid JSON.
- UTF-8 with an initial BOM, preserving original bytes.
- Literal replacement characters and surrounding whitespace in source values.
- Interrupted bodies, including a cut multibyte sequence.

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

- Cross-document reconciliation of the proposed response-decoding policy.
- Exclusive filesystem creation and collision handling.
- Precise evidence schema and finding codes.
- Cross-document reconciliation of the proposed timeout range.
- SERNANP availability, authentication and actual responses during later explicit live research execution.
