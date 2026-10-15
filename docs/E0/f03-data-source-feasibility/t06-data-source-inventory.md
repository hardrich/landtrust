# E0-T06 - Data Source Inventory

Feature: E0-F03 - Data Source Feasibility
Status: Accepted inventory.
Documentary review: 2026-10-12. Dependencies: accepted T01-T05.
Official publications/directories reviewed; no scripts or actual spatial queries executed. T07 uses JavaScript/Node.js.

## Conventions

confirmed_metadata: metadata page inspected, not operational proof.
official_reference: located official reference/index; full content/endpoint may be unverified.
unresolved: URL/layer/attributes not resolved.
All runtime_test values: not_run. District coverage/control suitability: unknown. Reuse conditions pending except noted restrictions.
Public access does not imply unrestricted license, SLA, coverage, or precision.
Login/Get Token links do not automatically mean authentication is required.

## Summary

| ID | Authority/custodian | Controls | Documentary status | Next probe |
| --- | --- | --- | --- | --- |
| DS01 | CENEPRED/SIGRID; producer per layer | TC01/TC02 | confirmed_metadata | Layer metadata; raster/vector distinction |
| DS02 | INGEMMET | TC02, TC01 supplement | official_reference | Resolve geological-hazard service, not mining cadastre |
| DS03 | Culture/SIGDA | TC03 | Portal confirmed; endpoint unresolved | Resolve official viewer service |
| DS04 | ANA | TC04 | official_reference | MapServer/layer metadata |
| DS05 | SBN | TC05 | official_reference; service unresolved | ZPP viewer/source layers |
| DS06 | SERNANP | TC06 | confirmed_metadata | Separate vector-layer queries |
| DS07 | MPT/PLANDET/municipalities | TC07 | official_reference | Documents, currency, format |
| DS08 | INEI/PCM | Territorial eligibility | confirmed_metadata | District download and Alto Trujillo check |

## DS01 - SIGRID

Inspected service:
https://sig.cenepred.gob.pe/sigrid/rest/services/S05CP/MapServer
CARTOGRAFIA DE PELIGROS; service CRS 4326, declared JSON/geoJSON/PBF, MaxRecordCount 2000. Do not apply service settings automatically to every layer.

Confirmed:
- /5010502: regional flood susceptibility; Raster Layer, geometry null, niv_sus field, description attributes regional map to INGEMMET; MaxRecordCount 0.
- /5020302: regional mass-movement susceptibility; Raster Layer, geometry null, niv_sus field, INGEMMET producer; MaxRecordCount 0.

Full URLs:
https://sig.cenepred.gob.pe/sigrid/rest/services/S05CP/MapServer/5010502
https://sig.cenepred.gob.pe/sigrid/rest/services/S05CP/MapServer/5020302

Service-listed, not individually inspected: 5010100 flood inventory; 5020100 mass-movement inventory; 5020300 critical sections; 5020500 critical zones; 5090024 flood susceptibility for heavy rain; 5090023 for El Nino events.

Raster pages show query/formats but do not prove GeoJSON polygons or suitable sampling. Probe an appropriate method such as Identify if supported, legend, NoData, resolution, and parameters. Do not invent polygons.
Worldwide service extent is not worldwide thematic coverage.
Data dates, precision, license, local coverage pending.
Complementary local document: https://sigrid.cenepred.gob.pe/sigridv3/documento/4003 ; not a substitute for operational layer.

## DS02 - INGEMMET

Official portals:
https://geocatmin.ingemmet.gob.pe/geocatmin_v3/
https://app.ingemmet.gob.pe/geocatmin/
Candidate directory: https://geocatmin.ingemmet.gob.pe/arcgis/rest/services
Web retrieval timed out; no permanent-outage conclusion.
No specific apt hazard service confirmed. Do not substitute SERV_REINFO, mining cadastre, or base charts.
Check original SIGRID-map producer and relevant studies; two custodians of one study are not independent corroboration.

## DS03 - SIGDA

https://sigda.cultura.gob.pe/
Confirmed description: pre-Hispanic archaeological monuments cadastre.
Published conditions: ongoing updates; not technical/legal opinion; referential administrative boundaries.
Candidate, unconfirmed endpoint:
https://sigda.cultura.gob.pe/sigda/rest/services
Not accessible through web retrieval. SDK pages are not proof of active layers; GeoVisor link did not expose a distinct resource.
Pending: real service, IDs, object types, attributes, geometries, dates, formats, access/license.
Do not use sample SDK endpoints as actual sources.

## DS04 - ANA

Official located MapServer:
https://geosnirh.ana.gob.pe/server/rest/services/P%C3%BAblico/FajaMarginal/MapServer
Indexed copyright ANA - DSNIRH. Direct opening timed out; layers/CRS/formats/geometry/limits unverified.

Official auxiliary integration:
https://geo.serfor.gob.pe/geoservicios/rest/services/Integracion/Int_IDE_ANA/MapServer
Indexed FajaMarginal layer 0.
If used, record SERFOR custodian, ANA producer and update status; do not assume synchronization. Prefer ANA and compare metadata.
Need marker/line/polygon distinction, resolution linkage, and coverage.
Background:
https://www.gob.pe/institucion/ana/informes-publicaciones/5139289-que-es-una-faja-marginal-y-por-que-es-importante

## DS05 - SBN / ZPP

Entry: https://www.gob.pe/sbn
Official La Libertad high-tide-line publication:
https://www.gob.pe/institucion/sbn/noticias/1081947-sbn-linea-de-alta-marea-del-litoral-liberteno-fue-incorporada-al-sinabip
Official index describes SINABIP/ZPP incorporation. Direct retrieval returned 418, not evidence of viewer failure.
Operational viewer/layer URL unresolved; do not invent it.
Pending: boundaries, category, CRS, attributes, documents, updates/reuse.
Announced incorporation does not prove complete point-level local coverage/precision.

## DS06 - SERNANP

Catalog: https://geoportal.sernanp.gob.pe/servicios-web/
Confirmed:
https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer
Description: Servicio de descarga WFS. CRS 4326; declared JSON/geoJSON/PBF. Identify listed at service level, Query per layer.

Listed: 1 ANP Nacional Definitiva; 2 Zona Reservada; 3 ACR; 4 ACP; 5 Sitios Prioritarios; 8 Zona Amortiguamiento; 9 ANP zoning; 10 ACR zoning; 11 ACP zoning.
Layer 5 is not constituted ANP.

Inspected:
- /1: polygon Feature Layer, CRS4326, MaxRecordCount200000, pagination/distance query true, JSON/geoJSON/PBF. Fields include objectid, anp_codi, anp_cate, anp_nomb, anp_balem, anp_felem, met_link.
- /8: polygon Feature Layer, CRS4326, MaxRecordCount200000, pagination/distance query true. Fields include objectid, anp_codi, anp_nomb, za_balem, za_felem, g_docreg.

Dates/legal fields are not automatically cartographic update dates.
Can Modify Layer metadata is not write authorization or project scope.
Start T07 with metadata/Query of /1 and /8 for technical feasibility, not final control selection.
High limits do not justify bulk downloads.

## DS07 - MPT / PLANDET / Municipalities

PDM publication:
https://www.gob.pe/institucion/munitrujillo/informes-publicaciones/2672206-plan-de-desarrollo-metropolitano-de-trujillo-2020-2040
Official index announces files; direct retrieval returned 418; complete attachments not inspected.
PAT publication:
https://www.gob.pe/institucion/munitrujillo/noticias/547009-mpt-apuesta-por-el-desarrollo-sostenible-de-la-ciudad

Distinguish provincial PAT, metropolitan PDM, and amendments. PDM is not assumed to cover every district; horizon2040 does not prove unchanged validity.
No zoning API identified in this task, not proof none exists.
Pending: files, ordinances, annexes, formats (not all assumed PDF), georeferencing, legend, amendments, district scope.
Documents can be evidence; automated spatial checks require apt geometry.

## DS08 - Territorial Reference

https://ide.inei.gob.pe/
Reviewed portal offers departmental/provincial/district WMS/WFS and GPKG downloads labeled updated2023. Exact URLs not extracted.
PCM describes referential administrative boundaries:
https://www.gob.pe/740-infraestructura-de-datos-espaciales-idep-acceder-a-la-plataforma-digital-geoperu
Verify Alto Trujillo, current UBIGEO, geometry/topology; label2023 alone is insufficient.
Apply uncertain-boundary rules. Auxiliary eligibility source, not a risk check.

## Shared Gaps

District coverage, pin-scale aptness, actual update dates, reuse conditions, and query stability remain pending.
Raster/vector paths differ; WMS is not WFS. Declared capabilities require runtime checks. GPKG processing needs a JavaScript research plan.
No PIDE/personal-data requests in v0.1.

## Bounded T07 Plan

1. Verify actual Node.js24.21.0 and local layout.
2. DS06 /1,/8 metadata script with JSON responses/dates.
3. Point query, verified positive location from source geometry, controlled empty response and failures.
4. Record pagination/geometry/precision/date gaps and use conditions; do not infer coverage from emptiness.
5. Separate DS01 raster/Identify investigation.
6. Resolve DS03/DS05 and DS07 attachments in bounded tasks.
7. DS04 metadata; no automatic retries. Timeout remains pending adoption; record known retrieval failures and rerun only explicitly. Use mirror only with provenance.
8. DS08 download/services and district catalog.

Technical order is not T09 product selection. No production connectors.

## Closure

Accepted by Richard. Families TC01-TC07 and territorial reference inventoried; confirmed/candidate URLs differentiated; declared capabilities supported; unresolved items explicit.
No source feasibility, full coverage, or script execution claimed.
