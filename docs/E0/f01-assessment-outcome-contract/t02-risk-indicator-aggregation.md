# E0-T02 - Define Risk Indicator Aggregation

Epic: E0 - Assessment Rules and Data Sources
Feature: E0-F01 - Assessment Outcome Contract
Status: Accepted specification; no implementation.
Dependency: accepted E0-T01.

## 1. Objective

Aggregate territorial outcomes without compensating serious alerts with favorable checks or interpreting unknown data as no risk.
The indicator is preliminary, not a fraud/damage probability or purchase guarantee. Wording distinguishes location, surroundings, and undelimited project.
No numerical weights, phenomenon criticality, universal radii, code, or final sources are defined here.

## 2. Inputs

T01 results, finding evidence, versioned rules, pin meaning, location, territorial scope, and a versioned policy for indispensable controls, applicability, sufficiency, and green activation.
Each aggregated alert needs justified classification and sufficient evidence for its assertion.
Do not force unclassified matches into warning/critical. Preserve them as pending and block a favorable conclusion.
Reject contradictory contract data; record the error rather than treating it as favorable.

## 3. Independent Outputs

- indicator: red, yellow, green, undetermined.
- completeness: complete_for_scope, incomplete.
- assessmentTarget: project_location, entrance_location, office_location, unknown_location.
- eligibility: in_scope, outside_scope, unresolved.
- Reasons, findings, pending controls, sources, versions, and seller questions.

Outside province: outside_scope with no indicator.
Uncertain provincial boundary: unresolved without conclusive provincial indicator; distinguish exploratory information.
complete_for_scope is not a complete project or purchase assessment.
Undetermined may use a neutral/gray presentation, not medium risk.

## 4. Visible Meaning

| Indicator | Base meaning | Scope |
| --- | --- | --- |
| red | Critical territorial alert at the indicated location | Sufficiently supported critical finding attributable to the point |
| yellow | Territorial warnings requiring clarification | Supported warning or relevant nearby critical signal pending project relation |
| green | No alerts detected in performed controls | Approved minimum evidence, applicability, and location policy |
| undetermined | Insufficient information for a conclusion | Missing requirements, classification, or green activation |

Incomplete evidence from other controls does not downgrade valid red. Do not claim safe project, recommended purchase, risk-free property, or scam.

## 5. Aggregation Rules in Order

- R01: validate territorial eligibility and result contracts.
- R02: office pin -> project indicator undetermined; retain office context separately and request project location.
- R03: unknown pin -> principal indicator undetermined; keep point/surrounding findings visible and request clarification.
- R04: project/entrance with supported critical at_location -> red.
- R05: project/entrance with supported warning at point or nearby -> yellow.
- R06: critical nearby with evidence and a justified proximity warning -> yellow; preserve finding criticality and explain pending project relation. Proximity alone is insufficient.
- R07: unresolved does not imply red. Yellow requires an explicit supported uncertainty-warning rule; otherwise pending.
- R08: no supported classified alerts and unmet minimum requirements -> undetermined.
- R09: no alerts, all requirements met, green enabled -> green.
- R10: no alerts with green disabled -> undetermined; explain policy limitation.
- R11: unclassified alerts or material unresolved contradictions block green.

Entrance findings apply to the indicated entrance, not the whole project. No majority vote or averages.

## 6. Completeness

complete_for_scope requires all applicable indispensable controls completed with sufficient evidence, apt location identification, and no indispensable unresolved contradictions.
Otherwise incomplete.
A supported alert from partial coverage can still produce color.
Exclude not_applicable only with verified domain condition; unknown applicability remains pending.
Optional-control failures remain visible but do not necessarily block completeness if the approved policy allows.
Indispensable controls not yet defined -> incomplete.

## 7. Green Policy

Initially disabled. Activation requires:
1. Explicit indispensable-control catalog by location/applicability.
2. Documented coverage, precision, exhaustiveness, and currency requirements.
3. Apt pin meaning. Initial proposal: project; entrance needs its own policy and must never generalize to the entire project.
4. Passed acceptance scenarios and Richard's recorded approval.
5. Policy version in each report.

Do not invent precision/age thresholds. Acceptance of T02 does not enable green.
With green disabled but a defined indispensable policy fully satisfied, completeness may be complete_for_scope while indicator remains undetermined.

## 8. Presentation

Always show pin meaning, indicator/completeness, point-versus-nearby findings, known facts/limitations, unexecuted/insufficient/non-applicable controls and reasons, sources/dates, and seller questions.
Example: a relevant nearby finding at the indicated entrance requires a project/lot plan to determine actual overlap.
Red wording refers to a critical indicator at the stated point, not a confirmed effect on the lot.
Preserve hazard, susceptibility, restriction, or special-regime terminology; do not turn it into damage probability.

## 9. Acceptance Scenarios

| ID | Input | Expected |
| --- | --- | --- |
| AC01 | Supported critical at_location, project pin | red; completeness per policy |
| AC02 | Valid critical and indispensable source failure | red + incomplete |
| AC03 | Supported warning nearby | yellow; no overlap attribution |
| AC04 | Critical nearby with supported warning | yellow; preserve original severity |
| AC05 | Proximity without supporting rule | Pending/indeterminate, not automatic yellow |
| AC06 | No alerts, indispensable coverage unknown | undetermined + incomplete |
| AC07 | Requirements satisfied, green disabled | undetermined; policy reason visible |
| AC08 | Requirements satisfied, green enabled | green + complete_for_scope |
| AC09 | Office pin with critical finding | Principal undetermined; office context visible |
| AC10 | Unknown pin meaning and critical finding | Principal undetermined; signal visible |
| AC11 | Outside province | outside_scope, no indicator |
| AC12 | Critical plus several favorable controls | red, no averaging |
| AC13 | Unclassified alert, others favorable | undetermined; classification pending |
| AC14 | Partial query with valid warning | yellow + incomplete |
| AC15 | Critical unresolved without supported warning | undetermined unless other supported alert |
| AC16 | Justified indispensable not_applicable | Exclude per policy, not favorable count |
| AC17 | Known area without boundary | No inferred spatial attribution |
| AC18 | Unresolved provincial boundary | unresolved, no provincial conclusion |
| AC19 | Red at entrance | Explicit entrance attribution |

## 10. Closure and Continuity

Accepted by Richard; no code or Spec Kit execution.
T03 provides integrated scenarios. T04/T05 must support actual classifications. T07 probes sources with JavaScript/Node.js.
