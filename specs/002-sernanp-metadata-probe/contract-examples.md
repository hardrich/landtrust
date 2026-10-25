# Synthetic Contract Examples: SERNANP Metadata Probe

**Status**: Draft - illustrative cases pending consistency review.

Contract: [data-model.md](./data-model.md)

These are invented illustrations, not SERNANP observations, complete evidence records or executed tests. Omitted properties remain required by the contract. Implementation tests must construct complete records separately.

## A - Recognizable Metadata

Requested layer: 1. HTTP status: 200. Complete UTF-8 body:

`{"id":1,"name":"  Synthetic Area  ","type":"Feature Layer"}`

Expected:
- lastObservedStage: body_complete.
- bodyComplete: true.
- decodingStatus and jsonParsingStatus: success.
- metadataValidation.status: valid; reasons: [].
- findings: [].
- metadata.layerName retains its leading and trailing spaces.
- Absent optional mapped properties are null.
- Original body bytes remain unchanged.

## B - Timeout Before Response

The configured application timer cancels the request before an HTTP response.

Expected:
- lastObservedStage: no_response.
- httpStatus, responseUrl, contentType and bodyFile: null.
- receivedByteCount: 0; bodyComplete: false.
- decodingStatus, jsonParsingStatus and metadataValidation.status: not_run.
- metadataValidation.reasons: [].
- metadata: null.
- One timeout finding with phase request.
- No permanent-unavailability claim.

## C - Timeout During Body Reading

HTTP status: 200. Headers and some body bytes arrive before the application timer causes cancellation.

Expected:
- lastObservedStage: headers_received.
- bodyComplete: false.
- Available HTTP facts and received bytes are retained.
- bodyFile references the partial body; receivedByteCount matches retained bytes.
- decodingStatus, jsonParsingStatus and metadataValidation.status: not_run.
- metadataValidation.reasons: [].
- metadata: null.
- One timeout finding with phase body.
- No body_read_failed finding for the same timeout.

## D - HTTP Error and Invalid JSON

HTTP status: 503. Complete valid UTF-8 body containing HTML rather than JSON.

Expected:
- lastObservedStage: body_complete; bodyComplete: true.
- decodingStatus: success; jsonParsingStatus: failed.
- metadataValidation.status: not_run; reasons: [].
- metadata: null.
- Findings include http_error and json_parse_failed.
- No metadata-validation reasons are fabricated.

## E - HTTP Error and Wrong Layer

Requested layer: 1. HTTP status: 503. Complete UTF-8 body:

`{"id":8,"name":"Synthetic Buffer","type":"Feature Layer"}`

Expected:
- decodingStatus and jsonParsingStatus: success.
- metadataValidation.status: invalid.
- Reasons in order: http_status_not_successful, layer_id_mismatch.
- Findings include http_error and metadata_invalid.
- metadata.layerId remains 8; requestedLayerId remains 1.
- Returned content is preserved without being accepted as the requested layer.

## F - Parsed Root Is Null

HTTP status: 200. Complete UTF-8 body:

`null`

Expected:
- decodingStatus and jsonParsingStatus: success.
- metadataValidation.status: invalid.
- Reasons: [root_not_object].
- One metadata_invalid finding.
- metadata: null.
- Property-specific validation reasons are not added.

## Execution-Level Interpretation

These cases describe individual layers and do not independently determine an execution exit code.

- Exit 0 requires valid metadata and persisted evidence for both layers.
- Exit 1 requires persisted evidence for both layers with at least one non-valid source outcome.
- Local configuration, execution or persistence errors take precedence with exit 2.
- None of these outcomes establishes territorial coverage, spatial-query feasibility or purchase safety.
