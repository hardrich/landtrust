# E0-T03 - Define Assessment Scenarios

Epic: E0 - Assessment Rules and Data Sources
Feature: E0-F01 - Assessment Outcome Contract
Status: Accepted documentation; no implementation.
Dependencies: accepted E0-T01 and E0-T02.

## Objective and Common Conditions

Define reproducible integrated journeys from a location/offer to indicator, evidence, limitations, and seller questions without redefining accepted states or aggregation.

All data is synthetic. No real project, actual source coverage, operational availability, or phenomenon-specific criticality is established. warning/critical refer to fictional rules used to verify aggregation; real classifications belong to T04/T05.

Reference use: residential construction in Trujillo Province. Coordinates/geometries will be assigned during fixture implementation without attributing them to real projects.
Pin: project, entrance, sales_office, unknown. Optional lotAreaM2/projectAreaM2 remain declared and do not generate boundaries.
Current policy: green disabled; indispensable catalog pending, so completeness incomplete. Future-policy scenarios explicitly define fictional policies.
Fictional sources A/B/C use traceable evidence IDs, data/consultation dates, and rule versions.
Verify meaning, attribution, limitation, and next action rather than identical sentences.

Each scenario defines input, source outcomes, policy, indicator/completeness, required content, action, and forbidden conclusions.

## Scenarios

### S01 - Pin Only, Empty Results, Unknown Coverage

project pin without areas/listing. A succeeds with zero matches and unknown coverage -> indeterminate.
Expected: undetermined + incomplete. Explain insufficient basis and coverage limitation; list sources.
Ask for project location/plan to improve identification. Product team, not buyer, resolves source coverage.
Never generate green, no-risk claims, or boundaries.

### S02 - Warning at the Location

Approximate project pin. A returns supported warning at_location; other controls pending.
Expected: yellow + incomplete. Explain point coincidence, possible residential relevance, unknown project/lot boundaries.
Request location plan and relevant documentation. Do not claim entire-project effect.

### S03 - Critical Finding at Entrance and Another Source Failure

entrance, lotAreaM2 120. A critical at_location sufficiently supported; B failed without usable evidence.
Expected: red + incomplete. Attribute critical signal to entrance and show B failure and unidentified lot.
Request lot location and clarification before progressing. Do not downgrade because B failed or create a 120 m2 boundary.

### S04 - Critical Nearby Signal Without Confirmed Overlap

project. A critical nearby with a justified proximity-warning rule.
Expected: yellow + incomplete. Keep original finding severity; explain pending project relationship and verified method/distance.
Request project/lot plan. Never infer red or overlap from distance alone.

### S05 - Proximity Without a Relevance Rule

project. Nearby object without sufficient classification/rule.
Expected: undetermined + incomplete unless another independent valid alert.
Keep exploratory match separate from confirmed alerts.
Product team reviews interpretation; do not impose an unsupported seller requirement or turn any short distance into yellow.

### S06 - Sales Office Location

sales_office with fictional project/listing. A critical at_location at office.
Expected principal: undetermined + incomplete. Office context remains separate.
Request project location. No project red or transferring office findings to land.

### S07 - Unknown Pin Meaning

unknown. A supported critical at_location.
Expected: undetermined + incomplete. Keep critical signal visible but location meaning uncertain.
Ask whether pin is project, entrance, or office. Do not hide signal or attribute it to project.

### S08 - Partial Source With Retrieved Alert

project. A paginated/truncated with sufficient warning finding but insufficient exhaustiveness.
Expected: yellow + incomplete. Explain known alert and incomplete retrieval; no exhaustive-list claim.
Technical action: complete query. Buyer action depends on finding. Do not discard valid finding.

### S09 - Failed Source and Prior Evidence

project. Current A failed; earlier warning at_location available.
Variant A: rule confirms prior evidence apt -> yellow + incomplete, prior date and current failure visible.
Variant B: aptness unproven -> undetermined + incomplete, prior information pending.
Do not present cache as new response or reuse without aptness review.

### S10 - Lot/Project Areas Without Boundaries

entrance, lotAreaM2 120 and projectAreaM2 20000, declared.
A supported warning nearby -> yellow + incomplete.
Keep areas distinct and relation pending. Request location/lot layout.
Do not create assumed square/circle boundaries, affected-project percentages, or better precision from area.
Any later hypothetical-geometry exploration needs its own explicitly labeled specification.

### S11 - Imprecise Boundary Coincidence

project. A relation unresolved because scale/precision cannot resolve layer-edge position.
No supported uncertainty-warning rule -> undetermined + incomplete.
Explicit supported uncertainty-warning rule -> yellow + incomplete.
Explain spatial uncertainty and request better location/plan or control-specific verification.
Do not invent tolerance or claim definite intersection.

### S12 - No Alerts, Complete Controls, Green Disabled

project. Fictional future P1 defines indispensable A/B; both apt, complete, sufficient, without alerts; green disabled.
Expected: undetermined + complete_for_scope. Explain no detected alerts and policy-disabled green; not full assessment.
Under current undefined indispensable policy: undetermined + incomplete.
Do not activate green automatically from zero matches.

### S13 - Green Under Explicit Future Policy

project. Fictional P2 defines applicable indispensable A/B, apt sources, and green enabled.
Both no_alert_detected, complete/sufficient -> green + complete_for_scope.
Say no alerts detected in performed controls; show coverage/limits and further documentary steps.
Acceptance of this scenario does not activate P2 or recommend purchase.

### S14 - Non-Applicable and Unknown Conditions

project. A not_applicable with supported domain reason. B indeterminate because applicability unknown.
Expected: undetermined + incomplete unless another supported alert.
Explain A exclusion and B pending. Do not count A favorable or exclude B to enable green.

### S15 - Multiple Alerts and Contradictions

project. A sufficiently supported critical at_location; B warning nearby; C unresolved contradiction in another control.
Expected: red + incomplete. Preserve findings/contradiction without averaging.
If C contradicts the evidence supporting A, reassess A sufficiency; do not retain red automatically.
With A insufficient and B still valid -> yellow + incomplete.
No majority vote.

### S16 - Outside or Uncertain Territorial Scope

Clearly outside province -> outside_scope, no provincial indicator.
Unresolved provincial boundary -> eligibility unresolved, no conclusive provincial indicator.
Explain and request improved location where relevant.
No arbitrary nearest district or planning rule.

## Common Evidence and Presentation

Preserve input, pin meaning, scope, source/layer, outcomes, findings/evidence, distinct dates, rule/policy versions, and insufficiency reasons.
Separate buyer actions from product technical work.
Map shows actual pin/layers, not invented boundaries; distinguish office/point/surroundings.
Uninterpreted matches and prior evidence do not become confirmed alerts.

## District Test Coverage

Future real-source tests must consider all 12 districts: Trujillo, Alto Trujillo, El Porvenir, Florencia de Mora, La Esperanza, Victor Larco Herrera, Huanchaco, Moche, Salaverry, Laredo, Simbal, Poroto.
A synthetic scenario parameterized by district proves behavior, not actual source coverage.
T07/T08 select real locations and document coverage without pretending each scenario exists in each district.
Administrative geometry/UBIGEO requires later official verification.

## Traceability

| Need | Scenarios |
| --- | --- |
| Missing data/failures | S01, S08, S09, S12 |
| Point versus surroundings | S02, S03, S04, S05, S11 |
| Office/unknown pins | S06, S07 |
| Areas without boundary | S03, S10 |
| Aggregation/green | S12, S13, S14, S15 |
| Territorial scope | S16 |

## Closure

Accepted by Richard. No code or tests executed. T04 develops candidate territorial profiles.
