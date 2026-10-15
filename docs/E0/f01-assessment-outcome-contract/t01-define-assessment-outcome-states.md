# E0-T01 - Define Assessment Outcome States

Epic: E0 - Assessment Rules and Data Sources
Feature: E0-F01 - Assessment Outcome Contract
Status: Accepted specification; implementation not started.
E0 research scripts: JavaScript/Node.js. This task is language-independent documentation.

## 1. Objective and Scope

Define unambiguous outcomes for a territorial check of an approximate location and its surroundings. Separate execution, coverage, findings, and evidence sufficiency.

The user has a project, entrance, or office pin without verified project/lot boundaries. Scope: the 12 districts of Trujillo Province.

Excludes: colors and aggregation (T02), connectors, code, final JSON schema, universal geographic thresholds, ownership, contracts, or confirmation of effects on an unidentified lot.

## 2. Result Unit

One result represents a control, version, location, analysis mode, and identified execution. Point and surrounding-area subqueries remain independent when both run. Failure of one does not invalidate evidence from the other.

Keep a collection of findings with their spatial relations and evidence. Do not discard multiple matches during summarization.

## 3. Query Execution

| State | Meaning | Example |
| --- | --- | --- |
| success | Completed operation with an interpretable source-contract response | Complete query with zero or several matches |
| failed | Attempted operation with unusable outcome | Timeout, invalid response, HTTP failure, unexpected HTML |
| unavailable | Not attempted because a usable access path is known to be absent | Required access unavailable or source disabled before execution |
| not_run | Pending or explicitly skipped | Unresolved dependency |

HTTP 200 alone is insufficient. Preserve findings from incomplete pagination or truncation and mark exhaustiveness insufficient; territorial coverage does not represent truncation.
If an attempted request discovers an outage, use failed, not unavailable.

## 4. Territorial Coverage

| State | Meaning |
| --- | --- |
| covered | Evidence establishes that the analyzed scope is included in the layer's declared coverage |
| partial | Only part is covered |
| outside | Outside known coverage |
| unknown | Coverage cannot be established |

Map/object extent and empty responses do not establish thematic completeness. covered does not establish precision, currency, or safety.
For surrounding-area analysis, coverage applies to the analyzed area, not just the pin. Preserve the coverage determination's provenance.

## 5. Control Outcome

| State | Meaning |
| --- | --- |
| alert | At least one finding supports a bounded warning with sufficient evidence |
| no_alert_detected | Complete, sufficiently supported check with no rule-triggering findings |
| indeterminate | No supported alert and insufficient evidence to resolve the check |
| not_applicable | Explicitly documented domain condition excludes the check |

no_alert_detected is scoped to source, control, area, and date; it does not mean project safety.
Preserve a supported alert even if the overall query is partial; mark the control incomplete. Uninterpretable matches remain technical observations with indeterminate outcome.
not_applicable is not a substitute for missing access, failed queries, or unknown coverage.

## 6. Evidence Sufficiency

Evaluate sufficiency for a specific assertion, not as an ambiguous land-wide attribute.

| State | Meaning |
| --- | --- |
| sufficient | Meets the rule's evidence requirements for that bounded assertion |
| insufficient | Does not; record reasons |

Evaluate both each finding's support and the completeness of the entire control.
Evidence may support a nearby archaeological record without supporting project overlap.
An alert can coexist with an incomplete control, but its wording requires sufficient support.
no_alert_detected requires sufficient coverage, precision, currency, and exhaustiveness.
No universal confidence percentage is defined.

## 7. Spatial Relation and Attribution

| Relation | Meaning |
| --- | --- |
| at_location | Match to the point or rule-defined spatial condition, considering precision |
| nearby | In the explored surroundings; does not establish project overlap |
| unresolved | Relevant evidence exists but its spatial relation cannot be resolved |

No findings means an empty collection, not an invented relation.
unresolved does not establish a spatial alert; an uncertainty warning requires an explicit supporting rule.
Record distance/method where relevant. Proximity alone is not a risk rule.

Pin meaning: project, entrance, sales_office, unknown.
project is still a declared approximate point. entrance does not locate a lot or boundaries.
sales_office supports office context only; request the project location.
unknown requires explicit uncertainty about what the pin represents.
Declared lot/project areas do not generate boundaries.

## 8. Severity

warning and critical are reserved for alerts. Rules and evidence must justify them; T01 assigns no phenomenon-specific criticality.
If classification is unsupported, leave severity unassigned, mark the rule pending, and retain incompleteness.
Severity belongs to a finding, not the aggregated indicator.

## 9. Minimum Evidence

Preserve execution/control IDs, rule version, actual input and pin meaning, spatial scope/method, source/layer, reproducible query/response reference, consultation date, known data date, coverage/foundation, available scale/precision, exhaustiveness, findings, insufficiency reasons, and limitations.
Unknown data dates remain unknown. Do not substitute download time.
Exclude secrets.
Failed queries preserve errors and available metadata without requiring nonexistent geometry.
not_run/unavailable preserve reasons, without a fabricated consultation date.
not_applicable preserves the applicability rule and evidence.
Preserve contradictory sources/versions; do not resolve by majority or average.

## 10. Invariants

- INV-01: failed/unavailable/not_run alone cannot produce no_alert_detected.
- INV-02: empty results with unknown/outside coverage, or insufficient partial coverage, cannot produce no_alert_detected.
- INV-03: alert requires at least one sufficiently supported assertion.
- INV-04: another query's failure does not erase a valid finding.
- INV-05: no_alert_detected requires complete query, apt coverage, and sufficient evidence.
- INV-06: not_applicable requires a verifiable domain reason.
- INV-07: nearby is not project/lot overlap.
- INV-08: warning/critical do not belong to non-alert outcomes.
- INV-09: a pin plus area does not generate boundaries.
- INV-10: success does not imply evidence sufficiency.
- INV-11: contradictions are not hidden or overwritten.
- INV-12: no outcome establishes ownership, construction permission, or purchase safety.

## 11. Representative Combinations

| Query | Coverage | Control evidence | Outcome | Reason |
| --- | --- | --- | --- | --- |
| success | covered | sufficient | no_alert_detected | Complete apt query without alert |
| success | covered | insufficient | indeterminate | Precision or currency inadequate |
| success | unknown | insufficient | indeterminate | Empty result without proven coverage |
| success | partial | insufficient overall | alert | Supported finding; remainder pending |
| failed | unknown | insufficient | indeterminate | No adequate prior evidence |
| not_run | unknown | Not evaluated | not_applicable | Domain exclusion supported independently |

A current failed query can accompany a result based on adequate prior evidence; identify its date and applicability. Do not present it as a new response.
Not evaluated means absence of sufficiency assessment, not a third confidence grade.

## 12. Acceptance Scenarios

- AC-01: timeout without other evidence -> failed + indeterminate.
- AC-02: HTTP 200 with unexpected HTML -> failed.
- AC-03: zero matches with unknown coverage -> indeterminate.
- AC-04: complete apt query and sufficient evidence without alerts -> no_alert_detected.
- AC-05: supported nearby alert -> alert + nearby, without lot attribution.
- AC-06: truncation with valid finding -> alert, insufficient overall control, visible truncation.
- AC-07: truncation without alerts -> indeterminate.
- AC-08: office pin -> office context, not project conclusion.
- AC-09: 120 m2 lot and entrance pin -> no inferred boundary.
- AC-10: imprecise layer-edge match -> unresolved relation and limited conclusion.
- AC-11: unknown data date -> preserve unknown; apply rule requirements.
- AC-12: explicit domain exclusion -> not_applicable; unknown condition -> indeterminate.
- AC-13: two layers with distinct matches -> preserve both.
- AC-14: failed current query with apt cache -> preserve failure and earlier evidence with distinct dates.
- AC-15: district coverage unproven -> do not infer it from an empty query.

## 13. Closure and Continuity

Accepted by Richard. No code or tests executed.
T02 defines aggregation; T03 integrated scenarios; T04/T05 source-specific evidence, precision, currency, and explanations.
Future JavaScript/JSON validation is implementation work, not part of this documentation task.
This content informs Assessment Outcome Contract in Spec Kit; no initialization or command execution is implied.
