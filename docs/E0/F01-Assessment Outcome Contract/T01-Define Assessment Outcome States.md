# E0-T01 — Define Assessment Outcome States

Epic: E0 — Assessment Rules and Data Sources
Feature: E0-F01 — Assessment Outcome Contract
Estado: especificación propuesta, lista para revisión; sin implementación.
Producto: LandTrust Experimental v0.1.
Decisión de entorno: scripts de investigación de E0 en JavaScript/Node.js. Esta tarea es documental e independiente del lenguaje.

## 1. Objetivo y alcance

Definir resultados inequívocos de un control territorial ejecutado sobre una ubicación aproximada y su entorno. Separar ejecución técnica, cobertura, hallazgos y suficiencia de evidencia.

Usuario: comprador sin experiencia que conoce un pin del proyecto, acceso u oficina, sin conocer límites del proyecto o lote.
Territorio: provincia de Trujillo, sus 12 distritos.

No incluye: colores o agregación del semáforo (E0-T02), conectores, código, esquema JSON definitivo, radios o umbrales geográficos, interpretación de contratos, titularidad o confirmación de afectación del lote.

## 2. Unidad de resultado

Un resultado representa un control + versión + ubicación + modo de análisis + ejecución identificada. Punto y entorno son subconsultas independientes cuando ambas se ejecutan. Una puede fallar sin invalidar la evidencia de la otra.

El resultado conserva una colección de hallazgos; no un único hallazgo. Cada hallazgo conserva su relación espacial y evidencia. Varias coincidencias no deben perderse al resumir.

## 3. Ejecución de la consulta

| Estado | Definición | Ejemplo |
| --- | --- | --- |
| success | Operación completada y respuesta interpretable según contrato de la fuente | Consulta espacial completa con cero o varias coincidencias |
| failed | Operación intentada pero no utilizable | Timeout, respuesta inválida, error HTTP, página HTML inesperada |
| unavailable | Operación no intentada porque no existe una vía utilizable conocida en esta ejecución | Acceso requerido no disponible o fuente deshabilitada previamente |
| not_run | Operación aún no ejecutada o omitida por motivo explícito | Pendiente de ejecución o dependencia no resuelta |

Un HTTP 200 no basta para success. Una respuesta paginada incompleta o un límite de registros se registra como resultado parcial; se preservan hallazgos recuperados y se declara exhaustividad insuficiente. La cobertura territorial no se usa para representar truncamiento.
Si la fuente se descubre caída al intentar consultar, usar failed; unavailable se reserva para impedimento conocido antes del intento.

## 4. Cobertura territorial del dato

| Estado | Definición |
| --- | --- |
| covered | Evidencia de que el ámbito analizado está incluido en la cobertura declarada de la capa |
| partial | Solo parte del ámbito analizado está cubierta |
| outside | El ámbito está fuera de cobertura conocida |
| unknown | No se puede establecer cobertura |

La extensión del mapa o de sus objetos no prueba por sí sola cobertura temática completa. Tampoco una respuesta vacía. covered no significa precisión suficiente, datos vigentes ni ausencia de peligro.
Cobertura del análisis de entorno requiere el ámbito explorado, no solo el pin.
Conservar la procedencia de la determinación de cobertura.

## 5. Resultado del control

| Estado | Definición |
| --- | --- |
| alert | Al menos un hallazgo reúne evidencia suficiente para emitir una advertencia delimitada |
| no_alert_detected | Control completado con evidencia suficiente y sin hallazgos que activen su regla |
| indeterminate | No existe alerta sustentada y no hay evidencia suficiente para resolver el control |
| not_applicable | El control no corresponde al caso según una condición explícita y documentada |

no_alert_detected no significa proyecto seguro. Se limita al control, fuente, ámbito y fecha.
Si se recupera una alerta sustentada aunque la consulta global sea parcial, conservar alert y marcar evaluación incompleta. Si solo existe una coincidencia no interpretable, conservarla como observación técnica y usar indeterminate.
not_applicable requiere razón de dominio; no se usa para fuente caída, acceso ausente o cobertura desconocida.

## 6. Suficiencia de evidencia

La suficiencia se expresa respecto de una afirmación concreta; no como atributo ambiguo de todo el terreno.

| Estado | Definición |
| --- | --- |
| sufficient | La evidencia permite la afirmación delimitada según requisitos de la regla |
| insufficient | No permite esa afirmación; enumerar motivos |

Evaluar separadamente:
- Suficiencia de cada hallazgo para una alerta concreta.
- Suficiencia para completar el control sobre todo el ámbito previsto.

Ejemplo: evidencia sufficient para afirmar que existe una zona arqueológica próxima; insufficient para afirmar que el proyecto la intersecta.
alert puede coexistir con control incompleto, pero cada alerta tiene evidencia sufficient para su texto.
no_alert_detected requiere suficiencia del control completo y requisitos de cobertura, vigencia, precisión y exhaustividad satisfechos.
No existe porcentaje universal de confianza.

## 7. Relación espacial y atribución

| Relación | Significado |
| --- | --- |
| at_location | Coincidencia con el punto o condición espacial definida por la regla, considerando precisión |
| nearby | Hallazgo en el entorno explorado; no acredita afectación del proyecto |
| unresolved | Existe una evidencia relevante pero no se puede resolver su relación espacial |

Ausencia de hallazgos: colección vacía, sin inventar relación espacial.
unresolved no produce una alerta espacial confirmada; puede producir una advertencia de incertidumbre solo si una regla expresa lo sustenta.
Guardar distancia/método cuando proceda; nearby no implica que cercanía signifique riesgo por sí sola.

Significado del pin: project, entrance, sales_office, unknown.
- project sigue siendo una ubicación declarada y aproximada, no un contorno.
- entrance no ubica el lote ni la extensión del proyecto.
- sales_office permite describir contexto de la oficina, sin trasladarlo al proyecto; solicitar otra ubicación.
- unknown obliga a declarar que no se conoce qué representa la ubicación.

El área del lote o proyecto es declarada. No genera un contorno.

## 8. Severidad propuesta

warning y critical quedan reservados para alertas. Su asignación depende de una regla específica y evidencia; E0-T01 no decide qué fenómenos son críticos.
Mientras no exista clasificación sustentada, mantener severidad sin asignar y marcar la regla pendiente. No inventar criticidad para completar un registro.
Severidad pertenece al hallazgo y no equivale al semáforo agregado.

## 9. Evidencia mínima

Identificación de ejecución y control; versión de regla; entrada usada y significado del pin; ámbito/método espacial; fuente y capa; consulta y respuesta o referencia reproducible; fecha de consulta; fecha del dato si se conoce; cobertura y fundamento; precisión/escala disponible; exhaustividad; hallazgos; motivos de insuficiencia; limitaciones.

Fechas del dato y de consulta son distintas. Una fecha desconocida se registra como desconocida, no se sustituye con la fecha de descarga.
No incorporar secretos en parámetros o evidencias.
Para failed preservar motivo de error y metadatos disponibles; no exigir geometría inexistente.
Para not_run/unavailable preservar motivo; fecha de consulta ausente si no se consultó.
Para not_applicable preservar regla de aplicabilidad y su evidencia.
Fuente contradictoria: conservar versiones/evidencias y evaluar si impide conclusión; no resolver por voto o promedio.

## 10. Invariantes

INV-01: failed/unavailable/not_run no generan por sí solos no_alert_detected.
INV-02: ausencia de coincidencias con cobertura unknown/outside o partial insuficiente no genera no_alert_detected.
INV-03: alert exige al menos un hallazgo con evidencia sufficient para su afirmación.
INV-04: una alerta conocida no se borra por fallos de otra consulta.
INV-05: no_alert_detected exige consulta completa, cobertura apta y evidencia sufficient para el control.
INV-06: not_applicable exige motivo de dominio verificable.
INV-07: nearby no se transforma en intersección con proyecto o lote.
INV-08: critical/warning no se asignan a no_alert_detected, indeterminate o not_applicable.
INV-09: un pin y un área no generan límites supuestos.
INV-10: success no implica evidencia suficiente.
INV-11: contradicciones no se ocultan ni sobrescriben.
INV-12: ningún resultado confirma propiedad, licencia de construcción o seguridad de adquisición.

## 11. Combinaciones representativas

| Consulta | Cobertura | Evidencia del control | Resultado | Motivo |
| --- | --- | --- | --- | --- |
| success | covered | sufficient | no_alert_detected | Consulta completa, apta y sin alerta |
| success | covered | insufficient | indeterminate | Precisión o vigencia inadecuadas |
| success | unknown | insufficient | indeterminate | Cero coincidencias sin cobertura acreditada |
| success | partial | insufficient | alert | Hay hallazgo sustentado; ámbito restante pendiente |
| failed | unknown | insufficient | indeterminate | No hay evidencia previa suficiente |
| not_run | unknown | No evaluada | not_applicable | Regla de dominio excluye control con evidencia propia |

Una ejecución fallida puede acompañarse de resultado basado en evidencia anterior utilizable, pero debe identificarse esa evidencia, su fecha y aptitud. No presentarla como respuesta nueva ni ocultar el fallo actual.
La suficiencia no evaluada es ausencia de evaluación, no un tercer grado de confianza.

## 12. Escenarios de aceptación

AC-01: timeout sin otra evidencia → failed + indeterminate.
AC-02: HTTP 200 con HTML en lugar de respuesta esperada → failed.
AC-03: cero coincidencias y cobertura unknown → indeterminate.
AC-04: consulta completa, cobertura apta y regla satisfecha sin alertas → no_alert_detected.
AC-05: alerta próxima sustentada → alert + nearby, sin atribuir afectación del lote.
AC-06: datos truncados con hallazgo válido → alert, control insuficiente, truncamiento visible.
AC-07: datos truncados sin alertas → indeterminate.
AC-08: pin de oficina → contexto de oficina; no conclusión sobre proyecto.
AC-09: área de lote 120 m² y pin de acceso → ningún contorno generado.
AC-10: punto en límite de capa con precisión inadecuada → relación unresolved y conclusión limitada.
AC-11: fecha del dato desconocida → conservar desconocida y aplicar requisitos de regla.
AC-12: control excluido por condición explícita → not_applicable; si la condición se desconoce, indeterminate.
AC-13: dos capas con coincidencias distintas → conservar ambos hallazgos y evidencias.
AC-14: consulta actual fallida y caché apta → conservar fallo y evidencia anterior, con fechas diferenciadas.
AC-15: cobertura distrital no acreditada → no inferirla de una consulta vacía.

## 13. Criterio de cierre

Definiciones sin ambigüedades; casos contradictorios representables; invariantes y escenarios revisados; separación de semáforo; registro de pendientes.
Revisión funcional pendiente de Richard. No afirmar aprobación o implementación.

## 14. Continuidad

E0-T02 define agregación y política de colores.
E0-T03 completa ejemplos de evaluación integrada, sin duplicar escenarios de estados.
E0-T04/T05 concretan evidencia, precisión, vigencia y explicación por control.
La implementación futura convertirá el contrato a JavaScript/JSON con validaciones; no forma parte de esta tarea.
En Spec Kit este contenido alimenta la feature Assessment Outcome Contract; no se ha ejecutado ningún comando ni inicializado Spec Kit.
