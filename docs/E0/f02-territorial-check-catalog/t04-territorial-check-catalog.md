# E0-T04 - Define Territorial Check Profiles

Epic: E0 - Assessment Rules and Data Sources
Feature: E0-F02 - Territorial Check Catalog
Status: Accepted candidate catalog; no enabled controls.
Dependencies: accepted T01-T03. Documentary source review: 2026-10-12, not operational testing.
Future research programming: JavaScript/Node.js.

## Purpose and Common Requirements

Define questions, candidate sources, evidence, warning conditions, and interpretation limits for seven initial controls. No ownership, fraud, permit, or lot-safety certification.
Profiles are AI-assisted proposals without independent professional validation.
T05 deepens evidence/explanations, T06 inventories sources, T07 probes access, T08 coverage, T09 selects first control.

Input: coordinates, pin meaning, approved point/surroundings scope. No polygon required; declared area creates none.
Per layer: authority/original producer/custodian, ID, geometry/CRS, attributes, data/consultation dates, precision/scale, coverage, exhaustiveness, provenance, use conditions, reproducible evidence.
Keep hazard, susceptibility, and risk terminology distinct.
warning requires support from attributes, source and precision. critical is not enabled until a concrete condition is justified; source "high" is not automatically critical.
nearby requires control-specific justified relevance; no universal radius.
no_alert_detected requires T01 conditions. Unknown coverage/precision, truncation, or unsuitable evidence -> indeterminate.
Apply office/unknown handling from T02. Map image/WMS does not prove queryable geometries; PDF is not automatically a usable layer.
not_applicable requires a supported condition, not district appearance or absence of records.
All profiles: initial version 0.1; rule_status proposed; connector_status not_tested; coverage_by_district unknown.

## TC-01 - Flood and Debris Flow Indicators

Question: do official location/surrounding indicators matter for residential construction?
Candidates: SIGRID/CENEPRED and original INGEMMET/ANA/other official studies.
Located document: Trujillo susceptibility zoning for debris flows/fluvial flooding, 4003 [R1].
Future query: apt point layers and justified surrounding-area method.
Evidence: phenomenon, category/legend, study method/scope, usable geometry, date/scale.
Proposed trigger: interpretable relevant study-category match -> warning; proximity requires its own justification.
critical pending; do not equate high susceptibility with non-mitigable risk.
No data -> indeterminate; a city study does not cover the entire province by implication.
Limit: no lot-specific damage probability or mitigation assessment.
Explain category/phenomenon at the indicated location and unresolved project/lot relation.
Ask for project plan and technical information about this phenomenon and measures.
Tests: known/unknown class, imprecise edge, uncovered area, unsupported proximity. S02/S03/S04/S11.

## TC-02 - Ground Instability Indicators

Question: do documented processes/ground conditions require specialist assessment?
Candidates: INGEMMET, SIGRID, local studies. Specific apt local layer not located in this task.
Treat landslides, falls, and other processes separately; regional seismic hazard does not establish lot suitability.
Evidence: process, geometry, category, study; historical point is not affected-area geometry.
Supported interpreted signal -> warning; critical pending.
No data -> indeterminate; do not infer fill or bearing capacity from satellite imagery.
Explain possible need for technical evaluation, not a soil certificate.
Ask whether a study exists and which area it evaluates.
Tests: event point versus area, unknown scale, apt geometry, unknown coverage. S05/S11.
Excludes geotechnical certification.

## TC-03 - Archaeological Heritage Indicators

Question: do recorded archaeological elements require clarification?
Authority/source: Ministry of Culture, SIGDA [R2].
Portal states ongoing updates, no substitute for technical/legal opinion, referential administrative boundaries.
Resolve viewer/services later; distinguish monuments, boundaries, and certificate layers.
Evidence: object type/code/name, boundary, available documentary status.
Interpretable recorded-heritage match -> warning; proximity justified separately.
critical pending applicable regime/evidence; no illegality claim from viewer alone.
No matches do not establish absence of remains or replace documentation.
Explain recorded information and unresolved project relation.
Ask which archaeological documentation applies and what area it covers.
Do not universally require CIRAS; determine applicable procedure. Official DAS alternative information exists [R3/R4].
Tests: monument versus certificate, referential boundaries, unknown update, empty result. S02/S04/S11.

## TC-04 - Watercourse and Riparian Boundary Indicators

Question: are relevant watercourses or officially delimited riparian boundaries present?
Authority: ANA, candidate FajaMarginal service and delimitation resolutions [R5/R6/R7].
Keep watercourse and delimited faja marginal separate. Never derive legal boundaries with a generic river buffer.
Evidence: water body, resolution/date, geometry meaning and delimitation support; determine whether polygons, lines, or markers.
Interpretable match -> proposed warning; critical needs specific foundation.
Missing records do not prove absence or residential suitability.
Explain recorded condition and pending spatial/regime relationship.
Ask for applicable ANA delimitation and a plan locating the project relative to it.
Tests: markers without polygon, document/geometry disagreement, river without recorded boundary, truncation. S08/S15.

## TC-05 - Protected Coastal Zone Indicators

Question: does the location intersect official coastal-protection information requiring regime clarification?
Source: SBN ZPP/SINABIP, La Libertad high-tide line publication [R8/R9].
Resolve active services and distinguish beach area from restricted-domain area.
Evidence: official delimitation, high-tide line, date, object, documentation. Not generic basemap coastline distance.
Interpretable match -> warning; regime/exceptions reviewed before critical.
No data -> indeterminate; published regional incorporation does not establish complete technical coverage.
Ask for documents supporting project status relative to protected coastal zone.
Tests: boundary, distinct coastal categories, absent layer, justified interior-area applicability. S11/S14.
No fixed legal buffer from an unofficial shoreline.

## TC-06 - Environmental Protection Indicators

Question: does a conservation-area overlap condition intended land use?
Sources: SERNANP and relevant regional authorities [R10].
Catalog distinguishes ANP, ACR, ACP, reserved zones, buffer zones, and internal zoning.
Future operations and local coverage require verification.
Evidence: area category/name, geometry, relevant legal instrument/zoning. Priority conservation sites are not automatically constituted ANP.
Interpretable regulated-area match -> warning pending regime review. Buffer zone is not automatic prohibition.
critical requires specific legal condition.
Explain category and need to clarify residential conditions.
Ask for information supporting project compatibility.
Tests: distinct ANP/buffer/ACP, priority layer, absent instrument, insufficient coverage. S02/S14.

## TC-07 - Residential Urban Planning Context

Question: does available planning context support or contradict intended residential use?
Sources: MPT/PLANDET, official plans/modifications, competent municipality [R11].
Candidate publication identified; full files, validity and amendments pending.
Potential subchecks: zoning, urban/expansion context, official reservations; preserve each foundation.
Evidence: applicable instrument, scope, code/legend, uses/conditions, relevant amendment, apt georeferenced geometry.
Interpreted incompatibility -> initial warning; critical needs adequate confirmation and explicit legal rule.
Expansion/rural classification is not automatically fraud, permanent prohibition, or urban development approval.
Missing data -> indeterminate; visual urban appearance is insufficient.
Ask what zoning and urban planning documents support the project.
Tests: amendment versus base plan, uncertain district boundary, ungeoreferenced PDF, missing legend, zoning versus development approval. S11/S15/S16.
Excludes confirmation of permits, completed works, services, or definitive buildability.

## Common Pending Decisions

1. Concrete phenomenon/sub-layer rules.
2. Original producer and source aptness; SIGRID may be custodian.
3. Layer access and district coverage.
4. Proximity, precision, and currency criteria.
5. Supported warning/critical classifications.
6. Indispensable controls for green, still disabled.
7. Reproducible minimum queries.

## Documentary References

- R1: https://sigrid.cenepred.gob.pe/sigridv3/documento/4003
- R2: https://sigda.cultura.gob.pe/
- R3: https://www.gob.pe/39932-obtener-el-certificado-de-inexistencia-de-restos-arqueologicos-en-superficie-ciras
- R4: https://www.gob.pe/institucion/cultura/campa%C3%B1as/112993-diagnostico-arqueologico-de-superficie-das
- R5: https://www.gob.pe/institucion/ana/informes-publicaciones/5139289-que-es-una-faja-marginal-y-por-que-es-importante
- R6: https://www.gob.pe/es/institucion/ana/normas-legales/538418-r-j-332-2016-ana
- R7: https://geosnirh.ana.gob.pe/server/rest/services/P%C3%BAblico/FajaMarginal/MapServer
- R8: https://www.gob.pe/institucion/sbn/noticias/1081947-sbn-linea-de-alta-marea-del-litoral-liberteno-fue-incorporada-al-sinabip
- R9: https://www.gob.pe/institucion/sbn/noticias/1065144-sbn-mejora-precision-y-agilidad-en-delimitacion-de-zonas-de-playa-protegida
- R10: https://geoportal.sernanp.gob.pe/servicios-web/
- R11: https://www.gob.pe/institucion/munitrujillo/informes-publicaciones/2672206-plan-de-desarrollo-metropolitano-de-trujillo-2020-2040

References establish publications/categories, not connector operation. SIGRID directory timeout and MPT retrieval failure in documentary review do not prove permanent outages.

## Closure

Accepted by Richard. Each candidate has question, source/pending discovery, evidence, proposed trigger, missing-data handling, explanation/action, and tests.
Operational connectors and final criticality are not required to close this documentation task. No control enabled or script tested.
