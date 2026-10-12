# E0-T02 — Define Risk Indicator Aggregation

Epic: E0 — Assessment Rules and Data Sources
Feature: E0-F01 — Assessment Outcome Contract
Estado: propuesta lista para revisión; sin implementación.
Dependencia: E0-T01 aceptada por Richard.
Finalidad: experimental; evaluación inicial de ubicación de proyecto y entorno en la provincia de Trujillo.

## 1. Objetivo

Agregar resultados de controles territoriales sin compensar alertas graves con controles favorables ni convertir falta de información en ausencia de riesgo.

No mide probabilidad de fraude o daño ni acredita seguridad de compra. El indicador comunica alertas territoriales preliminares. El texto siempre delimita ubicación, entorno y proyecto no delimitado.
No incluye código, pesos numéricos, asignación de criticidad a fenómenos, radios universales ni selección definitiva de fuentes.

## 2. Entradas

Resultados definidos en E0-T01; evidencia de cada hallazgo; reglas y versiones; significado del pin; ubicación; ámbito territorial; política versionada de controles indispensables, aplicabilidad y suficiencia; habilitación de verde.

Cada alerta usada debe tener una clasificación sustentada por regla y evidencia suficiente para la afirmación.
Una coincidencia sin clasificación no se fuerza a warning o critical: conservar pendiente, marcar control incompleto y explicarlo.
Rechazar contradicciones de contrato y registrar error; no agregarlas como resultados favorables.

## 3. Salidas independientes

- indicator: red, yellow, green, undetermined.
- completeness: complete_for_scope, incomplete.
- assessmentTarget: project_location, entrance_location, office_location, unknown_location.
- eligibility: in_scope, outside_scope, unresolved.
- Razones, alertas, controles pendientes, fuentes, versiones y preguntas para el vendedor.

Fuera de provincia: outside_scope, sin indicador.
Ubicación provincial incierta: unresolved, sin indicador provincial concluyente; conservar información exploratoria diferenciada.
complete_for_scope significa controles indispensables completados, no evaluación integral del proyecto ni del lote.
La interfaz puede expresar gris/“sin resultado concluyente” para undetermined, sin presentarlo como riesgo medio.

## 4. Interpretación visible

| Indicador | Texto base | Alcance |
| --- | --- | --- |
| red | Alerta territorial crítica en la ubicación indicada | Al menos una alerta crítica atribuible al punto según regla y precisión |
| yellow | Alertas territoriales que requieren aclaración | Advertencia válida o señal crítica en el entorno cuya relación con proyecto es pendiente |
| green | Sin alertas detectadas en los controles realizados | Solo con política mínima satisfecha, aplicabilidad y ubicación admitidas |
| undetermined | Información insuficiente para un resultado concluyente | Sin alerta clasificada suficiente y requisitos incumplidos, o verde deshabilitado |

Un rojo incompleto no se reduce a amarillo por falta de otras fuentes. La insuficiencia se muestra separada.
No usar “proyecto seguro”, “compra recomendada”, “libre de riesgo” ni “estafa”.

## 5. Reglas de agregación, en orden

R01. Validar elegibilidad territorial y contrato antes de agregar.
R02. Pin de oficina: solicitar ubicación del proyecto. El indicador principal del proyecto queda undetermined; alertas de oficina se conservan como contexto separado.
R03. Pin unknown: indicador principal undetermined; conservar hallazgos del punto/entorno y solicitar significado o ubicación adicional. No ocultar una señal crítica.
R04. Para project o entrance: alerta critical con relación at_location y evidencia suficiente → red.
R05. Para project o entrance: alerta warning suficiente en punto o entorno → yellow.
R06. critical + nearby, con evidencia suficiente de proximidad y regla que justifica advertencia → yellow. Conservar severidad original del hallazgo; el resumen describe relación pendiente. La cercanía sola no activa esta regla.
R07. unresolved no produce rojo por inferencia. Solo permite yellow si una regla explícita sustenta una advertencia de incertidumbre; de lo contrario queda pendiente.
R08. Sin alertas clasificadas sustentadas, requisitos mínimos incumplidos → undetermined.
R09. Sin alertas, todos los requisitos satisfechos y verde habilitado → green.
R10. Sin alertas y verde deshabilitado → undetermined; explicar que aún no está validada la cobertura mínima del producto.
R11. Alertas sin clasificación o contradicciones relevantes bloquean green; no inventar severidad.

at_location de un acceso describe el acceso, no todo el proyecto. El reporte rojo debe decir “ubicación del acceso indicado” cuando corresponda.
No usar una mayoría de controles ni un promedio.

## 6. Completitud

Calculada independientemente del color:
- complete_for_scope: controles indispensables aplicables resueltos con evidencia suficiente para completar cada control, identificación apta y sin contradicciones indispensables pendientes.
- incomplete: al menos uno de esos requisitos falta.

Una alerta sustentada en un control parcialmente cubierto puede producir color, manteniendo incomplete.
not_applicable excluye un control solo cuando se verifica su condición de dominio. Una condición desconocida no lo excluye.
Fallos de controles opcionales se muestran; no bloquean automáticamente complete_for_scope si la política lo permite. Nunca ocultarlos.
Controles indispensables aún no definidos: completeness incomplete.

## 7. Política de verde

Estado inicial: disabled.
Para habilitar requiere:
1. Catálogo explícito de controles indispensables por ubicación y aplicabilidad.
2. Cobertura, precisión, exhaustividad y criterios de vigencia documentados por control.
3. Significado del pin apto. Propuesta inicial: project; entrance exige una política específica antes de permitir verde y nunca generaliza al proyecto completo.
4. Escenarios de aceptación superados y decisión registrada por Richard.
5. Versión de política guardada en cada reporte.

No inventar umbrales de antigüedad ni precisión para habilitarlo.
La aceptación de E0-T02 no habilita verde.
Si verde está disabled pero controles existentes están completos, completeness puede ser complete_for_scope solo si la política de controles indispensables está definida; indicator continúa undetermined y explica motivo.

## 8. Presentación

Mostrar siempre:
- Qué representa la ubicación.
- Indicador y completitud.
- Hallazgos por punto y entorno, sin atribuirlos al lote.
- Lo comprobado y las limitaciones.
- Controles no ejecutados, insuficientes o no aplicables con motivo.
- Fuentes y fechas diferenciadas.
- Preguntas concretas para el vendedor.

Ejemplo:
“Se identificó una alerta relevante próxima al acceso indicado. No sabemos si el proyecto o tu futuro lote están dentro del área. Solicita el plano de ubicación y lotización para continuar la evaluación.”

Para rojo:
“La ubicación indicada coincide con un indicador territorial crítico según la fuente consultada. Esto requiere aclaración antes de avanzar. No se ha determinado la afectación del lote.”

Los textos se ajustan a la fuente: peligro, susceptibilidad, restricción o régimen especial; no convertirlos en probabilidad de daño.

## 9. Escenarios de aceptación

| ID | Entrada | Resultado esperado |
| --- | --- | --- |
| AC01 | project, critical at_location sustentado, demás controles completos | red; completitud según política |
| AC02 | critical at_location sustentado y otra fuente indispensable fallida | red + incomplete |
| AC03 | warning nearby con regla de proximidad válida | yellow; no atribuir afectación |
| AC04 | critical nearby con advertencia de proximidad sustentada | yellow; conservar criticidad del hallazgo |
| AC05 | cercanía sin regla que justifique alerta | Pendiente/indeterminate; no generar yellow por distancia sola |
| AC06 | sin alertas y cobertura indispensable desconocida | undetermined + incomplete |
| AC07 | sin alertas y requisitos cumplidos, verde disabled | undetermined; razón de política visible |
| AC08 | sin alertas, política habilitada y requisitos cumplidos | green + complete_for_scope |
| AC09 | pin de oficina con critical at_location | Principal undetermined; contexto crítico de oficina visible |
| AC10 | significado unknown con alerta crítica | Principal undetermined; alerta visible y solicitud de aclaración |
| AC11 | entrada fuera de provincia | outside_scope, sin indicador |
| AC12 | critical y varios controles sin alertas | red, sin promedio |
| AC13 | alerta sin severidad clasificada, resto sin alertas | undetermined; clasificación pendiente, green bloqueado |
| AC14 | consulta parcial con warning válido | yellow + incomplete |
| AC15 | critical unresolved sin advertencia sustentada | undetermined salvo otras alertas; pendiente visible |
| AC16 | control indispensable not_applicable con motivo válido | Excluir según política; no computar como conforme |
| AC17 | área conocida sin contorno | No inferir atribución espacial ni mejorar color por ese dato |
| AC18 | ubicación en límite provincial no resuelto | unresolved; sin conclusión provincial |
| AC19 | rojo con pin entrance | Texto delimita el acceso; no todo el proyecto |

## 10. Cierre y continuidad

Tarea terminada cuando Richard revise y acepte reglas, limitaciones y escenarios.
Actualmente en revisión. No incluye ejecución de Spec Kit ni implementación.
E0-T03 ampliará casos integrados para preparar pruebas, sin redefinir estados aceptados.
E0-T04/T05 deben clasificar y fundamentar cada alerta. E0-T07 comprobará fuentes con scripts JavaScript/Node.js.
