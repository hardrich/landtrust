# SERNANP Metadata Probe

**Objective**: Allow Richard to execute a bounded research script that retrieves, validates and preserves official SERNANP layer metadata for later source-feasibility analysis.

---

## User Scenarios & Testing

| Scenario | Priority | Description |
|----------|----------|-------------|
| Execute Metadata Retrieval | P1 | Retrieve metadata from SERNANP ArcGIS MapServer endpoints via pJSON requests |
| Validate Metadata Completeness | P1 | Validate required fields (`hasMetadata`, `capabilities`, `fields`) before storage |
| Preserve Raw Response Evidence | P1 | Store complete JSON response for auditability |
| Handle Multiple SERNANP Services | P2 | Batch process metadata from multiple known endpoints |

**User Stories**:

- **SRS-01 - Retrieve Layer Metadata**: As a researcher, I want to fetch and store the complete pJSON metadata from official SERNANP MapServer layers so I can later evaluate data accessibility and spatial coverage.
- **SRS-02 - Validate Metadata Structure**: As a researcher, I want to verify that retrieved metadata contains expected properties (hasMetadata, capabilities, fields) before considering the layer available for querying.
- **SRS-03 - Preserve Response Evidence**: As a researcher, I want the original HTTP response body preserved with timestamp so I can audit query outcomes and source availability.
- **SRS-04 - Process Multiple Endpoints Independently**: As a researcher, I want each SERNANP layer to be queried and recorded separately so failures in one do not discard results from others.

---

## Functional Requirements

**FR-01**: System MUST support querying official SERNANP ArcGIS MapServer endpoints via pJSON request format.

**FR-02**: System MUST validate received metadata for presence of `hasMetadata`, `capabilities`, and `fields` properties before storing.

**FR-03**: System MUST preserve the complete raw response as JSON evidence including all nested objects, versions, and spatial references.

**FR-04**: System MUST distinguish between different metadata layers by source (e.g., ANP Nacional vs Zona Amortiguamiento).

**FR-05**: System MUST record the consultation timestamp alongside preserved responses.

**FR-06**: System MUST handle HTTP errors (e.g., 404) gracefully without crashing; preserve error status code and message in evidence.

**FR-07**: System MUST document each source URL used, identifying official SERNANP endpoints by provider name, service name, and MapServer ID.

**FR-08**: System MUST extract and preserve layer geometry type, spatial reference (CRS), and extent when available in metadata.

**FR-09**: System MUST extract field definitions from metadata when available.

**FR-10**: System MUST represent missing information as unknown rather than inventing defaults or inferring values.

**FR-11**: System MUST save real execution evidence under `evidence/local/`. It must not automatically promote it to `evidence/reviewed/`.

**FR-12**: System MUST distinguish between network/HTTP failures, invalid JSON responses, ArcGIS error responses (including those returned with HTTP 200), and valid metadata.

**FR-13**: System MUST record requested URL, final response URL when available, HTTP status code when available, and requested layer ID in all outcomes.

---

## Success Criteria

| Criterion | Target |
|-----------|--------|
| **SC-01**: Metadata retrieval success rate | ≥95% of specified endpoints return valid JSON within 2 seconds per endpoint |
| **SC-02**: Validation response time | Identify missing/malformed properties in <100ms |
| **SC-03**: Evidence file generation | Complete metadata records for ≤3 layers within 5 seconds |
| **SC-04**: Timezone preservation | No loss or alteration of temporal references from original response |
| **SC-05**: Independent result handling | All endpoint outcomes captured regardless of individual failures |

---

## Key Entities

**SERNANP Layers to Probe**:

- **Layer 1**: ANP Nacional Definitiva (Protected Area National Definition)
  - MapServer: `https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/1`
  
- **Layer 8**: Zona Amortiguamiento (Buffer Zone)
  - MapServer: `https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/8`

**Data Structures**:
- ArcGIS pJSON format with nested metadata objects
- Spatial reference system (CRS 4326)
- Field definitions and geometry types

---

## Assumptions

1. **SERNANP ArcGIS services are publicly accessible** without authentication or API keys required for metadata queries.
2. **Response format (pJSON) is stable** per ESRI ArcGIS Server specifications.
3. **Node.js runtime compatibility** with project baseline v24.21.0.
4. **Jest can mock HTTP requests** for unit testing; live probes are separate research operations.
5. **Metadata fields may include date/time values** that should preserve timezone information exactly.
6. **HTTP 200 responses may contain ArcGIS errors** that do not indicate valid metadata availability.
7. **No automatic retry logic** is implemented during bounded probe execution.

---

## Acceptance Scenarios (Gherkin-style)

```gherkin
Feature: SERNANP Metadata Retrieval and Validation

  Scenario Outline: Successful Metadata Retrieval from ANP Nacional Layer
    Given researcher executes metadata probe for MapServer layer ID 1
    When system sends pJSON request to https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/1?f=pjson
    And response time is measured within 2 seconds
    Then complete JSON response is received and stored in evidence/local/
    And metadata includes hasMetadata, capabilities, and fields properties
    And layer identity (name/type) is extracted and documented
    And spatial reference (CRS) is recorded as 4326 if present in metadata
    And consultation timestamp is preserved alongside response

  Scenario: Invalid JSON Response Handling
    Given researcher initiates probe for any SERNANP endpoint
    When system receives non-JSON response (text/html, error page)
    Then HTTP status code and error message are captured in evidence/local/
    And layer metadata is NOT stored due to validation failure
    And original response body is preserved for analysis

  Scenario: ArcGIS Error with HTTP 200 Status
    Given system queries a SERNANP MapServer layer endpoint
    When server returns HTTP 200 but contains ArcGIS error information in body
    Then error message is distinguished from network/HTTP failure
    And evidence captures the complete response for later review
    And layer is NOT marked as available without explicit metadata validation

  Scenario: Missing Metadata Properties
    Given researcher retrieves valid JSON from SERNANP endpoint
    When received metadata lacks hasMetadata, capabilities, or fields properties
    Then layer identity and extent are marked as unknown
    And evidence records missing fields for potential future updates
    And system does not infer values from unavailable data

  Scenario: Multiple Endpoint Processing
    Given researcher specifies both Layer 1 (ANP Nacional) and Layer 8 (Zona Amortiguamiento)
    When system queries both endpoints sequentially or in parallel
    Then independent results are recorded for each layer
    And failure of one endpoint does not discard evidence from the other
    And overall probe outcome reflects all individual results

  Scenario: Response Time Performance
    Given researcher probes configured SERNANP endpoints within bounded duration
    When system measures time from request to complete response receipt
    Then metadata retrieval success rate meets ≥95% threshold per endpoint in SC-01
    And any response exceeding 2 seconds is logged with timing details

  Scenario: Metadata Completeness Validation
    Given researcher retrieves JSON response from SERNANP layer
    When system validates presence of required metadata properties
    Then layers with all three properties (hasMetadata, capabilities, fields) are marked available
    And layers missing any property are recorded as incomplete for later assessment

  Scenario: Evidence Preservation and Auditability
    Given researcher completes metadata probe execution
    When evidence files are generated under evidence/local/ directory
    Then original JSON response including nested objects is fully preserved
    And consultation timestamp matches actual probe execution time
    And all URL information (requested and final) is documented

  Scenario: Multiple Consecutive Queries
    Given researcher repeatedly probes same SERNANP endpoint
    When system executes multiple sequential requests to layer 1 or 8
    Then each independent response is recorded with its own timestamp
    And evidence captures any temporal patterns in server responses

  Scenario: Geographic Reference Extraction
    Given researcher retrieves metadata containing spatial reference information
    When system processes CRS and extent data from ArcGIS pJSON
    Then geometry type is documented when available in metadata
    And spatial reference (4326 for SERNANP layers) is preserved exactly as provided
    And extent bounds are recorded if present in response

  Scenario: Error Recovery and Investigation
    Given system encounters network timeout or intermittent failures
    When probe attempts multiple queries to same endpoint
    Then each attempt is logged independently without automatic retry expansion
    And evidence captures full error context for manual investigation
    And researcher receives deterministic outcome (failure/unknown/success)

  Scenario: Timezone Preservation in Date Fields
    Given metadata includes date/time values from response
    When system extracts temporal references including timezone information
    Then no loss or alteration of timezone data occurs
    And original format is preserved for correlation with other sources

  Scenario: Feature Layer Identification
    Given researcher retrieves pJSON structure from SERNANP endpoint
    When system parses feature count, geometry type declaration (polygon), and layer ID
    Then extracted metadata identifies Layer 1 as ANP Nacional Definitiva polygon Feature Layer
    And Layer 8 is documented as Zona Amortiguamiento with corresponding field attributes
    And MaxRecordCount values (200000 if present) are recorded for pagination awareness

  Scenario: Bounded Probe Configuration
    Given researcher configures probe duration or request count limit
    When system executes bounded research script with time-based termination
    Then maximum duration prevents resource exhaustion during network instability
    And request count cap prevents excessive API calls when responses are slow

  Scenario: Cross-Layer Comparison Preparation
    Given metadata is retrieved from both Layer 1 and Layer 8
    When researcher prepares for source comparison and control selection analysis
    Then distinct layer identities enable differentiation between protected area types
    And separate evidence records support individual source feasibility assessment

  Scenario: Empty Response Handling
    Given system queries SERNANP endpoint with empty or minimal metadata content
    When received response contains no fields or properties
    Then outcome is recorded as unknown rather than defaulting to false/positive
    And evidence documents the lack of substantial data for informed judgment