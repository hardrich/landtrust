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

---

## Success Criteria

- **SC-01**: Controlled offline verification demonstrates that each approved layer receives an independent outcome and that failure of one layer does not discard the other's evidence.
- **SC-02**: Controlled offline verification demonstrates preservation of available original response bodies without filtering or reserialization, including malformed and error responses.
- **SC-03**: Every recorded outcome contains requested URL, requested layer ID and consultation timestamp, with available response facts and errors preserved and unavailable values represented explicitly.
- **SC-04**: Controlled offline verification distinguishes the response cases defined in FR-04, including overlapping HTTP, parsing and ArcGIS error conditions.
- **SC-05**: A separately authorized live execution records actual outcomes for both approved URLs. Source failure is recorded as a research result, not concealed or treated as proof of operational feasibility.
- **SC-06**: Reports preserve the interpretation limits in FR-11 and distinguish synthetic test evidence from live source evidence.

These criteria do not impose external service availability percentages or response-time guarantees. Passing offline tests does not establish source availability or territorial coverage.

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
- Dependency upgrades and vulnerability remediation.

## Open Questions

- **OQ-01**: What minimum response structure is sufficient to recognize metadata for the requested layer, while keeping optional summary properties optional?
- **OQ-02**: Should the probe adopt an explicit request timeout, and if so, what value and recorded outcome should apply?

These questions remain unresolved. Do not choose defaults silently. They must be resolved before approving the affected implementation behavior.