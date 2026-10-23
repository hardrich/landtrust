# SERNANP Metadata Probe
**Branch**: 002-sernanp-metadata-probe  
**Status**: Draft (unreviewed)  

**Objective**: Allow Richard to execute a bounded research script that retrieves, validates and preserves official SERNANP layer metadata for later source-feasibility analysis.

---

## Acceptance Scenarios (Gherkin-style)

### Valid Metadata Retrieval
Given researcher executes metadata probe for Layer 1 (ANP Nacional)
When system sends pJSON request to https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/1?f=pjson
Then complete JSON response is received and preserved as raw evidence under `evidence/local/`
And consultation timestamp is recorded separately from source data date

### Layer 8 Failure While Layer 1 Succeeds
Given researcher executes metadata probe for Layer 1 and Layer 8
When system queries both approved endpoints sequentially
Then Layer 1 outcome is recorded independently from Layer 8 outcome
And Layer 8 failure does not discard evidence from Layer 1
**FR-01**: System MUST execute HTTP GET requests to the two approved SERNANP MapServer endpoints (layers 1 and 8) using pJSON request format with body `{"f":"json"}`.

**FR-02**: System MUST preserve all received response bodies as raw JSON evidence without filtering, reserialization, or mandatory-field validation before storage.

**FR-03**: System MUST distinguish between different metadata layers by source (e.g., ANP Nacional vs Zona Amortiguamiento).

**FR-04**: System MUST distinguish between different metadata layers by source (e.g., ANP Nacional vs Zona Amortiguamiento).

---

## Functional Requirements

**FR-11**: System MUST save real execution evidence under `evidence/local/`. It must not automatically promote it to `evidence/reviewed/`.

**FR-12**: System MUST distinguish between network/HTTP failures, invalid JSON responses, ArcGIS error responses (including those returned with HTTP 200), and valid metadata.

**FR-13**: System MUST record requested URL, final response URL when available, HTTP status code when available, and requested layer ID in all outcomes.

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
And spatial reference system identifier (CRS) is recorded exactly as provided by source metadata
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
    And spatial reference identifier is preserved exactly as provided by source metadata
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