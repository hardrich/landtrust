# E0-T05 - Define Evidence Requirements and User Explanations

Epic: E0 - Assessment Rules and Data Sources
Feature: E0-F02 - Territorial Check Catalog
Status: Accepted documentation; no implementation.
Dependencies: accepted T01-T04.

## Objective

Define minimum evidence per assertion and buyer-readable content. Templates are product proposals, not professional opinions or real findings.
No redefinition of states/colors/catalog, source execution, or automatic criticality.

## 1. Assertion Levels

| Assertion | Required evidence |
| --- | --- |
| Source record found | Identified source/layer, interpretable response, traceable object |
| Match at location | Compatible geometries/CRS and rule-appropriate precision |
| Nearby finding | Method/distance, analyzed scope, justified relevance rule |
| Residential-use clarification needed | Interpreted attributes and foundation connecting indicator to intended use |
| No alert detected | Exhaustive apt query, adequate coverage/precision/currency, applied rule |
| Project/lot affected | Outside pin-only v0.1 without corroborated delimitation; do not issue |

Viewer access or HTTP 200 is insufficient. Uninterpreted nearby records may be exploratory information, not confirmed alerts.

## 2. Common Evidence Record

- Identity: evidenceId, assessmentId, controlId, ruleVersion.
- Input: coordinates/CRS, pin meaning/provenance, separate declared areas.
- Source: authority, original producer, custodian, publication/URL/layer/ID, known use conditions.
- Query: secret-free parameters, scope/method, time, execution status, response/file reference.
- Data: known date or unknown, legend, interpreted attributes, geometry, known scale/precision.
- Quality: coverage/foundation, exhaustiveness/pagination, assertion-specific sufficiency, limitations.
- Finding: spatial relation, rule/foundation, supported classification or pending status.

These are conceptual categories, not final JSON field names. Failed/not_run outcomes do not require nonexistent metadata.
Preserve relevant geometries without creating project boundaries.
Screenshots supplement rather than replace required data.
Conflicting evidence remains visible.

## 3. Control-Specific Evidence

| Control | Additional evidence for alert | Blocks a precise conclusion |
| --- | --- | --- |
| TC01 | Phenomenon, class/legend, study/scope; susceptibility/hazard/risk distinction | Unknown legend, unsuitable scale, unverified geometry |
| TC02 | Process and meaning of event point versus affected zone | Unsupported extrapolation of event point |
| TC03 | Object type/code, boundary, monument/certificate distinction | Mixing certificates with heritage effects, imprecise boundary |
| TC04 | Watercourse versus faja, geometry meaning, resolution for legal boundary | Generic buffer or unsupported marker polygon |
| TC05 | Official coastal category, boundary, provenance | Basemap-coast distance or unknown regime treated as prohibition |
| TC06 | Category, geometry, relevant instrument | Priority site equated with ANP or buffer zone with prohibition |
| TC07 | Instrument/legend, scope, validity and relevant changes | Unchecked plan changes, ungeoreferenced map, missing legend |

Missing legal documents may permit describing a cartographic record, not definitive legal effects.
Severity, proximity, precision, and currency remain source-specific decisions.

## 4. Finding Card

1. What was found.
2. Where: point/surroundings and pin meaning.
3. Why it may matter for residential use.
4. What remains unresolved.
5. What to ask the seller.
6. Evidence: source, dates, rule, scope, limitations.

Critical limitations must not be hidden behind technical detail. Avoid universally demanding an unverified procedure.

## 5. Templates by Control

Fill only supported fields; never publish placeholders.
For nearby, replace "coincides" with "identified in the surroundings"; show distance only if verified.
For entrance, explicitly identify the entrance.

### TC01

Finding: source classifies indicated location as [category] of [susceptibility/hazard/risk] for [phenomenon].
Importance: if the project/lot overlaps, this may matter for safety/construction; no lot-specific damage determination.
Pending: boundaries and specific evaluation where appropriate.
Ask: project plan and technical information about this phenomenon and planned measures.

### TC02

Finding: source records [process/indicator] at location or surroundings.
Importance: specialist ground assessment may be needed before planning a home.
Pending: indicator scope, lot location, appropriate specialist study.
Ask: whether a technical study exists, which area it covers, and its conclusions.

### TC03

Finding: [archaeological record type] identified at location/surroundings.
Importance: heritage-protection conditions may need clarification before works.
Pending: project relationship and applicable documentation.
Ask: which archaeological documents apply and what area they cover.
No absence-of-remains claim from zero matches; no universal CIRAS requirement.

### TC04

Finding: source identifies [watercourse/delimited faja marginal].
Importance: clarify terrain relationship/use conditions and possible relevance to water events.
Pending: project position relative to delimitation/resolution.
Ask: applicable ANA delimitation and project-location plan.

### TC05

Finding: location coincides with official [beach area/restricted-domain area/identified category].
Importance: a special regime may apply.
Pending: project-specific status/documentation.
Ask: documents supporting land status relative to protected coastal zone.

### TC06

Finding: [category/name] identified at location.
Importance: residential use/development may have specific conditions.
Pending: regime/category and project/lot relation.
Ask: information supporting project compatibility.
No automatic buffer-zone prohibition.

### TC07

Finding: consulted planning instrument identifies [supported condition/category].
Importance: verify compatibility and conditions for intended residential use.
Pending: relevant changes and project documentation.
Ask: zoning and planning documents supporting the project.
Zoning does not establish development approval, completed works, or services.

## 6. State and Pending Text

| Situation | Suggested meaning |
| --- | --- |
| Source failure | Could not consult this source; control pending |
| Unknown coverage | Cannot establish whether information covers this location |
| Apt no-alert check | No alerts detected within this control's source and analyzed scope |
| Insufficient data | Information does not support a conclusion |
| Apt prior evidence | Finding uses earlier consultation date; current request failed |
| Unknown data date | Source did not establish data date |
| Partial response | Retrieval incomplete; other records may exist |
| Office pin | Office location; project location needed |
| Unknown pin | Clarify what this reference represents |
| Imprecise relation | Available precision cannot confirm coincidence |

Separate buyer actions (plan/location/document request) from product work (coverage, pagination, rules, access, updates). Do not ask buyers to solve technical source problems.

## 7. Report Summary

Follow T02 indicator/completeness separation.
State that this is an initial location/surroundings assessment without verified project/lot boundaries.
Red: critical territorial alert at indicated location.
Yellow: territorial warnings requiring clarification.
Undetermined: insufficient information for conclusion.
Future green: no alerts detected in performed controls; still disabled.
Office alerts do not become project indicator.

## 8. Language Review

Do not claim scam, illegal project, safe purchase, risk-free property, unsupported building prohibition, unidentified-lot effect, or invented confidence percentages.
Avoid unexplained acronyms and probabilities inferred from classes.
Require attribution, visible uncertainty, next action, and source.
Consolidate duplicate seller-document questions while retaining finding traceability.

## 9. Acceptance

- AC01: every alert links adequate evidence and rule.
- AC02: nearby does not say "your land is inside."
- AC03: zero matches do not mean "free of."
- AC04: failed query produces pending, not favorable card.
- AC05: prior date is distinct from current consultation.
- AC06: heritage record distinguished from certificate.
- AC07: environmental categories not conflated.
- AC08: screenshot alone does not enable precision.
- AC09: unknown values remain unknown.
- AC10: checklist deduplicates without losing traceability.
- AC11: no mandatory buyer polygon/area.
- AC12: T03 S01-S16 can be explained without exceeding evidence.

## Closure

Accepted by Richard. No queries/code executed or professional rules validated.
Next: T06 official source inventory/capabilities.
