# SERNANP Metadata Probe
**Branch**: 002-sernanp-metadata-probe  
**Status**: Draft (unreviewed)  

**Objective**: Allow Richard to execute a bounded research script that retrieves, validates and preserves official SERNANP layer metadata for later source-feasibility analysis.

---

## Functional Requirements

- **FR-01**: The probe MUST issue one HTTP GET request to each approved URL per explicit execution, without a request body or automatic retries:
  - https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/1?f=pjson
  - https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/8?f=pjson
- **FR-02**: The probe MUST preserve each available original response body without filtering or reserialization, including non-JSON, malformed and error responses. Evidence preservation MUST NOT depend on metadata validation succeeding.
- **FR-03**: The probe MUST record each layer's outcome independently. Failure of one layer MUST NOT discard evidence from the other.
- **FR-04**: The probe MUST distinguish network failure, HTTP failure, invalid JSON, ArcGIS error responses including HTTP 200, unexpected or wrong-layer JSON, and valid metadata for the requested layer. When conditions overlap, HTTP facts, error details and original evidence MUST remain available.
- **FR-05**: The probe MUST record the consultation timestamp separately from source data dates. Missing source dates MUST remain unknown.
- **FR-06**: When available, the probe MUST summarize layer ID, name, type, geometry type, spatial reference, extent and field definitions without substituting expected inventory values for observed values.
- **FR-07**: When available, the probe MUST summarize capabilities, record limits, supported query formats, pagination support, descriptions and attribution.
- **FR-08**: Missing metadata properties MUST remain unknown. The probe MUST NOT discard known properties merely because another property is missing.
- **FR-09**: Real execution evidence MUST be saved under `evidence/local/` and MUST NOT be automatically promoted to `evidence/reviewed/`.
- **FR-10**: Every outcome MUST record the requested URL, requested layer ID and consultation timestamp, plus response URL, HTTP status, original body and error information when available. Network failures MUST NOT fabricate HTTP response facts.
- **FR-11**: Valid metadata MUST NOT be represented as verified spatial-query feasibility, thematic coverage, district coverage or a risk assessment.
- **FR-12**: Deterministic offline Jest tests MUST verify response interpretation and independent layer-result preservation without contacting live services. Live execution MUST remain a separate research operation.
- **FR-13**: Authentication requirements or access restrictions MUST be recorded as limitations. This feature MUST NOT implement authentication or bypass restrictions.

- **FR-14**: Before making any source request, the probe MUST require an explicitly supplied positive finite timeout duration for the execution. No default value is selected. Missing or invalid configuration MUST prevent source requests and produce a clear configuration error.
- **FR-15**: The configured timeout MUST apply independently to each approved layer request, from request initiation through response-body reading. Expiration MUST be recorded as a timeout outcome, without automatic retry or a claim of permanent source unavailability.
- **FR-16**: For each layer attempt, the probe MUST record the configured timeout, elapsed duration and last observed stage: no HTTP response received, response headers received, or response body completely read. Failure during body reading MUST preserve available HTTP facts and identify the body as incomplete.
- **FR-17**: When response-body reading fails or times out, the probe MUST preserve any body content already received and explicitly mark it as incomplete. It MUST NOT present partial content as complete metadata.
- **FR-18**: Each explicit execution MUST produce a distinct evidence record linking its independent layer outcomes. Later executions MUST NOT overwrite earlier records. Records MUST distinguish live source observations from synthetic test data.
- **FR-19**: Diagnostic records MUST preserve available error details without inventing infrastructure causes. Comparisons across executions MUST remain evidence-based and MUST NOT automatically alter timeout settings, retry requests or infer territorial risk.

- **FR-20**: A response may be classified as valid metadata for the requested layer only when HTTP status indicates success, the response body was completely read, JSON parsing succeeded, the root value is a non-null object and not an array, no `error` property is present, `id` is an integer equal to the requested layer ID, `name` is a string containing at least one non-whitespace character, and `type` is exactly "Feature Layer". Validation MUST NOT coerce property types or modify original source values. Other metadata properties remain optional for this recognition rule. Failed conditions MUST be recorded without discarding the original evidence.

---

## Key Entities

**Data Structures**:
- ArcGIS pJSON format with nested metadata objects
- Spatial reference system (CRS value as provided by source)
- Field definitions and geometry types
- Raw response evidence without mandatory-field filtering

---

## Research Conditions and Technical Baseline

- Anonymous access to the approved endpoints remains unverified. Authentication requirements or access restrictions must be recorded as limitations; this feature does not implement authentication or bypass restrictions.
- Current service availability, local network access and response structure remain unverified until explicit live execution.
- Metadata properties may change or be absent. Inventory observations must not replace actual response evidence.
- HTTP 200 may contain an ArcGIS error and does not independently establish valid metadata.
- Research scripts use JavaScript with Node.js 24.21.0 and native ESM.
- Unit tests use the existing Jest configuration, controlled local data and mocks. They must not contact live services.
- Live source execution is a separate research operation.
- Original temporal values are preserved. Consultation time does not establish the source data date.
- Each explicit execution issues one request per approved URL, without automatic retries.

---

## Acceptance Scenarios

### AS-01 - Valid metadata

**Given** a controlled response containing valid metadata for the requested layer,  
**When** the probe processes it,  
**Then** it records that layer's outcome, preserves the original response body, records provenance and summarizes available metadata without inventing missing values.

### AS-02 - Independent layer outcomes

**Given** one approved layer succeeds and the other fails,  
**When** the explicit probe execution completes,  
**Then** both outcomes remain recorded independently and the successful layer's evidence is preserved.

### AS-03 - Network failure

**Given** a controlled network failure before any HTTP response is received,  
**When** the probe records the outcome,  
**Then** it preserves error information, requested URL, requested layer ID and consultation timestamp without fabricating HTTP status, response URL or response body.

### AS-04 - HTTP failure

**Given** an HTTP error response with an available body,  
**When** the probe processes it,  
**Then** it records the HTTP failure and preserves the status and original body, including any additional parsing or ArcGIS error information.

### AS-05 - Invalid JSON

**Given** a response body containing malformed JSON or non-JSON content,  
**When** parsing fails,  
**Then** the probe records the parsing failure and preserves the original body and available HTTP facts.

### AS-06 - ArcGIS error with HTTP 200

**Given** an HTTP 200 response containing an ArcGIS error,  
**When** the probe processes it,  
**Then** it records the ArcGIS error, preserves the response evidence and does not classify it as valid layer metadata.

### AS-07 - Unexpected or wrong-layer JSON

**Given** valid JSON describing another layer or an unrelated object,  
**When** the probe validates it against the requested layer,  
**Then** it records an unexpected or wrong-layer response and preserves the original evidence without accepting it as the requested layer's metadata.

### AS-08 - Missing optional metadata

**Given** recognizable metadata for the requested layer with optional summary properties absent,  
**When** the probe summarizes it,  
**Then** absent properties remain unknown and known properties are preserved without replacement by inventory expectations.

### AS-09 - Evidence and date preservation

**Given** an available response body containing source values and temporal references,  
**When** evidence is saved under `evidence/local/`,  
**Then** the body is preserved without filtering or reserialization, consultation time is recorded separately from source dates, and evidence is not automatically promoted to `evidence/reviewed/`.

### AS-10 - Interpretation limits

**Given** successful metadata retrieval and validation,  
**When** the probe reports its result,  
**Then** it does not claim successful spatial queries, thematic coverage, district coverage, risk severity or purchase safety.

### AS-11 - Bounded execution

**Given** one explicit probe execution,  
**When** it accesses the approved sources,  
**Then** it issues one HTTP GET request per approved URL without request bodies, automatic retries or additional source queries.

### AS-12 - Offline verification

**Given** the unit test suite runs,  
**When** it verifies these behaviors using controlled data and mocks,  
**Then** it makes no live source requests and does not present passing tests as proof of SERNANP availability.

### AS-13 - Explicit timeout configuration

**Given** an execution without a positive finite timeout duration,  
**When** configuration is validated,  
**Then** the probe reports a configuration error and makes no source requests.

### AS-14 - Timeout before an HTTP response

**Given** a controlled request that has not received an HTTP response when its configured timeout expires,  
**When** the attempt ends,  
**Then** the probe records the timeout, configured duration, elapsed duration and last observed stage without fabricating HTTP status or declaring permanent source unavailability.

### AS-15 - Interrupted body reading

**Given** a controlled response whose headers and part of its body have been received,  
**When** body reading fails or the configured timeout expires,  
**Then** available HTTP facts and received body content are preserved, the body is marked incomplete, and the outcome is not classified as complete valid metadata.

### AS-16 - Successive manual executions

**Given** an earlier execution has recorded outcomes,  
**When** Richard explicitly starts another execution,  
**Then** it produces a distinct record without overwriting the earlier evidence, preserving the configuration and observations needed for comparison.

### AS-17 - Minimum layer metadata recognition

**Given** a successful HTTP response with a completely read JSON object containing no `error` property, an integer `id` matching the requested layer, a nonempty `name` and `type` equal to "Feature Layer",  
**When** the probe validates the response,  
**Then** it recognizes metadata for the requested layer even when optional summary properties are absent, preserving original source values without translation or normalization.

### AS-18 - Minimum validation failure

**Given** a controlled response that violates one or more minimum recognition conditions,  
**When** the probe validates it,  
**Then** it records the applicable failure conditions, does not classify the response as valid metadata for the requested layer, and preserves available original evidence without claiming permanent source unavailability.

---

## Success Criteria

- **SC-01**: Controlled offline verification demonstrates that each approved layer receives an independent outcome and that failure of one layer does not discard the other's evidence.
- **SC-02**: Controlled offline verification demonstrates preservation of available original response bodies without filtering or reserialization, including malformed and error responses.
- **SC-03**: Every recorded outcome contains requested URL, requested layer ID and consultation timestamp, with available response facts and errors preserved and unavailable values represented explicitly.
- **SC-04**: Controlled offline verification distinguishes the response cases defined in FR-04, including overlapping HTTP, parsing and ArcGIS error conditions.
- **SC-05**: A separately authorized live execution records actual outcomes for both approved URLs. Source failure is recorded as a research result, not concealed or treated as proof of operational feasibility.
- **SC-06**: Reports preserve the interpretation limits in FR-11 and distinguish synthetic test evidence from live source evidence.

These criteria do not impose external service availability percentages or response-time guarantees. Passing offline tests does not establish source availability or territorial coverage.

- **SC-07**: Controlled offline verification demonstrates that missing or invalid timeout configuration prevents source requests and that timeout handling covers response-body reading.
- **SC-08**: Controlled offline verification demonstrates preservation of diagnostic stages, available partial evidence and distinct records across successive executions.

- **SC-09**: Controlled offline verification covers the minimum recognition rule with valid examples for both approved layer IDs and invalid examples for root structure, `error` presence, identifier type or mismatch, missing or blank `name`, and missing or unexpected `type`. Existing HTTP and incomplete-body scenarios verify that these outcomes cannot be classified as valid metadata.

## Out of Scope

- Point queries, buffers, intersections and polygon inference.
- Geographic feature downloads.
- District coverage matrices.
- Other sources or layers.
- First product control selection.
- Risk scoring, alert severity and changes to accepted E0 assessment rules.
- Ownership, purchase-safety or definitive buildability conclusions.
- Production connectors, generic connector frameworks, UI, databases and hosting.
- Authentication implementation or bypassing access restrictions.
- Automatic retries and repeated availability sampling.
- Automatic timeout adaptation, automated failure analysis, scheduled monitoring and automatic conclusions about hosting or infrastructure causes.
- Dependency upgrades and vulnerability remediation.

## Open Questions

- **OQ-01 — Resolved by Richard**: Minimum recognition follows FR-20. Required source properties are `id`, `name` and `type`, with no `error` property present. Optional metadata remains optional. Property names and internal schema values are in English; original external values are preserved without translation.
- **OQ-02 — Resolved by Richard**: Each execution requires an explicitly supplied positive finite total timeout duration, with no default. The duration applies independently to each layer request through body reading. Timeout outcomes preserve diagnostic evidence and do not trigger automatic retries or permanent-unavailability claims. Successive explicit executions retain distinct evidence records for later manual comparison.

OQ-01 and OQ-02 are resolved as recorded above. No default timeout value has been selected. The specification remains Draft pending final document and checklist review.