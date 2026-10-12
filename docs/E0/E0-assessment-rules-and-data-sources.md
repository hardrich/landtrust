# E0 — Assessment Rules and Data Sources

Estado: especificación inicial; sin pruebas técnicas de fuentes ejecutadas.
Producto: LandTrust Experimental v0.1.
Idioma: nombres de épicas y features en inglés; explicaciones en español.

## Objetivo

Definir controles territoriales explicables y comprobar qué fuentes permiten ejecutarlos para una ubicación aproximada de un proyecto de terrenos en la provincia de Trujillo. Entregar un catálogo versionable, evidencia de pruebas y la selección de un primer control real para E2.

## Usuario y valor

Persona natural sin experiencia comprando terrenos, interesada en construir una vivienda posteriormente. Necesita saber qué señales investigar y qué preguntar al vendedor. E0 reduce el riesgo de implementar conclusiones sin sustento.

## Alcance

- Los 12 distritos: Trujillo, Alto Trujillo, El Porvenir, Florencia de Mora, La Esperanza, Víctor Larco Herrera, Huanchaco, Moche, Salaverry, Laredo, Simbal y Poroto.
- Entrada: coordenadas y significado del pin (proyecto, ingreso, oficina, desconocido).
- Área del lote y área total del proyecto opcionales y separadas.
- No inferir contornos con pin y área. El área del lote no determina extensión del proyecto.
- Hallazgos sobre ubicación y entorno; no atribuir afectaciones a un lote desconocido.
- Análisis urbanístico y jurídico asistido por IA, identificado como propuesta experimental pendiente de validación profesional.
- Software determinista para reglas y semáforo; no delegar decisiones a un LLM en ejecución.

## Exclusiones

Pantallas del producto, pagos, WhatsApp, consulta de identidad, evaluación de titularidad o contratos, scraping registral, delimitación automática del proyecto, dictámenes profesionales, puntajes numéricos y promesas de seguridad de compra.

## Features y tareas

| ID | Feature | Tareas | Dependencias |
| --- | --- | --- | --- |
| E0-F01 | Assessment Outcome Contract | T01: definir estados; T02: definir agregación; T03: definir escenarios | Ninguna |
| E0-F02 | Territorial Check Catalog | T04: fichas candidatas; T05: evidencia y explicaciones | F01 |
| E0-F03 | Data Source Feasibility | T06: inventario oficial; T07: scripts de prueba; T08: matriz territorial | F02; scripts según decisiones de entorno |
| E0-F04 | First Check Selection | T09: comparar candidatos; T10: especificar el primer control para E2 | F03 |

IDs completos: E0-T01 a E0-T10. Todas pendientes de implementación o verificación; F01 cuenta con propuesta en este documento.
F03 se ejecuta fuente por fuente. Cada script posterior será una tarea acotada, sin encargar todos los conectores al modelo local.

## E0-F01 — Assessment Outcome Contract

### Requerimientos funcionales propuestos

FR-01: separar estado técnico de consulta, resultado del control y suficiencia de evidencia.
FR-02: una respuesta vacía no prueba ausencia de riesgo sin cobertura y respuesta válidas.
FR-03: representar fallos, cobertura desconocida y controles no aplicables explícitamente.
FR-04: indicar si el hallazgo aplica al punto o a su entorno.
FR-05: un pin de oficina no sustenta conclusiones territoriales sobre el proyecto; pedir ubicación del proyecto y presentar solo contexto de la oficina si se consulta.
FR-06: registrar fecha de consulta, fecha del dato cuando exista, fuente, capa, regla y versión.
FR-07: ninguna regla establece propiedad, posibilidad definitiva de construir ni seguridad de compra.
FR-08: conservar alertas conocidas aunque otros controles fallen.

### Estados conceptuales

Consulta: success, failed, unavailable, not_run.
Cobertura: covered, partial, outside, unknown.
Control: alert, no_alert_detected, indeterminate, not_applicable.
Severidad de alerta: warning, critical; solo para alertas.
Relación espacial: at_location, nearby; ninguna equivale al lote.
Suficiencia para el control: sufficient, insufficient.
Semáforo: red, yellow, green, undetermined.
Completitud: complete_for_scope, incomplete.

Son estados conceptuales propuestos, no un contrato de código definitivo. Deben conservar la separación semántica al implementarse.
not_applicable exige motivo explícito; no sustituye cobertura desconocida.

### Agregación propuesta

1. Una alerta crítica con evidencia suficiente y atribuible al punto produce rojo sobre esa ubicación, conservando pendientes.
2. Una alerta relevante sustentada en el punto o entorno produce amarillo; nunca atribuir proximidad al proyecto.
3. Sin alertas sustentadas y con controles indispensables insuficientes: indeterminado.
4. Verde requiere todos los controles indispensables aplicables ejecutados con evidencia suficiente y sin alertas.
5. Verde deshabilitado hasta aprobar una política de cobertura mínima basada en las pruebas de fuentes. No cambiar silenciosamente a verde.
6. Rojo y amarillo pueden coexistir con completitud incompleta.
7. Una consulta fuera del territorio devuelve fuera de alcance; no un semáforo.
8. Con ubicación de oficina o desconocida no emitir verde sobre el proyecto; expresar limitación y solicitar ubicación adicional.

No se define todavía un umbral universal de distancia, antigüedad o precisión.

### Escenarios de aceptación

AC-01: fuente caída → control indeterminado; nunca no_alert_detected.
AC-02: respuesta vacía con cobertura desconocida → indeterminado.
AC-03: afectación próxima → alerta nearby sin afirmar que el lote está afectado.
AC-04: alerta crítica válida y otra fuente caída → rojo e incompleto.
AC-05: todos los controles sin coincidencias pero verde deshabilitado → indeterminado, explicando política pendiente.
AC-06: 120 m² de lote y pin de ingreso → no generar contorno ni asumir centro del lote.
AC-07: 20 000 m² de proyecto → dato declarado, sin establecer límite espacial.
AC-08: pin de oficina → no evaluar el proyecto como si estuviera en ese punto.
AC-09: fuente publicada hace años → aplicar criterio específico de vigencia/aptitud de la capa; no aceptar ni descartar por umbral arbitrario.
AC-10: límite distrital incierto → conservar incertidumbre; no seleccionar normativa por proximidad sin sustento.
AC-11: control no aplicable → excluir con motivo, sin convertirlo en control conforme.

## E0-F02 — Territorial Check Catalog

Candidatos, no compromisos de implementación:

| Control | Familias de fuentes candidatas | Interpretación inicial |
| --- | --- | --- |
| Inundación y huaicos | CENEPRED/SIGRID, ANA, estudios oficiales | Conservar si la fuente describe peligro, susceptibilidad o riesgo |
| Movimientos en masa y otros peligros | SIGRID, INGEMMET | Seleccionar según disponibilidad y precisión local |
| Arqueología | Ministerio de Cultura/SIGDA | Indicador de afectación; ausencia de coincidencia no equivale a CIRAS |
| Cauces y fajas marginales | ANA | Vincular capa con delimitación y documentación cuando exista |
| Litoral protegido | SBN | Verificar régimen y delimitación; no inferir solo por distancia a costa |
| Protección ambiental | SERNANP y autoridades correspondientes | No tratar toda superposición como prohibición automática |
| Contexto urbanístico | MPT/PLANDET y municipalidades | Vigencia, zonificación y modificaciones; faltantes visibles |

Ficha requerida por control:
ID, pregunta del comprador, fenómeno, autoridad, fuente/capa, cobertura, fechas, escala/precisión, geometría, consulta, interpretación, evidencias mínimas, estado sin datos, severidad sustentada, distancia exploratoria justificada, límites, explicación, preguntas para el vendedor, casos de prueba, estado de validación y versión.

## E0-F03 — Data Source Feasibility

El inventario usa publicaciones y endpoints oficiales. Un portal público no garantiza API utilizable ni permiso de descarga masiva.

Prueba mínima por fuente:
1. Consultar metadatos y capacidades.
2. Ejecutar una consulta en una ubicación de Trujillo.
3. Inspeccionar referencia espacial, geometría, atributos, paginación y límites.
4. Probar vacío, fuera de cobertura y fallo de consulta mediante escenarios reproducibles.
5. Registrar URL, parámetros sin secretos, respuesta, fechas y resultado.
6. Verificar procedencia, condiciones de uso y aptitud para el control.

Matriz: distrito × control × fuente. Estados: usable, limited, unavailable, not_tested.
Una consulta vacía no demuestra cobertura distrital. Usar metadatos, extensión y documentación; cuando no basten declarar unknown.
Un PDF puede ser evidencia documental, sin asumir que ya existe una capa vectorial precisa.
No acreditar funcionamiento solo con capturas del visor.

Fuentes iniciales para investigar, no verificadas operativamente en esta épica:
- https://sigrid.cenepred.gob.pe/arcgis/rest/services/
- https://sig.cenepred.gob.pe/sigrid/rest/services/
- https://sigda.cultura.gob.pe/
- https://geosnirh.ana.gob.pe/server/rest/services/
- https://geoportal.sernanp.gob.pe/
- https://www.gob.pe/institucion/munitrujillo/informes-publicaciones/2672206-plan-de-desarrollo-metropolitano-de-trujillo-2020-2040
- Publicaciones oficiales y visor ZPP de SBN, por resolver URL operativa.

## E0-F04 — First Check Selection

Seleccionar un control por valor para el comprador, evidencia, cobertura, estabilidad y complejidad.
Requisitos: consulta reproducible, interpretación documentada, límites explícitos, casos de aceptación y respuesta normalizable.
Si ninguno cumple, registrar bloqueo y alternativa; no reemplazarlo con datos simulados presentados como reales.
Un fixture sirve para pruebas, no acredita disponibilidad de la fuente.

## Criterios de cierre de E0

- F01 revisada y contrato conceptual aprobado.
- Controles candidatos documentados sin inventar umbrales.
- Al menos una fuente probada operativamente.
- Matriz de cobertura de los 12 distritos con desconocidos explícitos.
- Primer control seleccionado y listo para especificación/implementación de E2.
- Política de verde definida, o desactivación explícita conservada.
- Evidencia real separada de fixtures y supuestos.
- Incertidumbres y bloqueos registrados.

## Relación con Spec Kit

Esta épica es backlog, no una especificación gigante.
Principios globales del proyecto se escriben una vez.
F01 es una candidata inicial para spec → plan → tasks.
F03 combina investigación técnica y scripts acotados; sus hallazgos alimentan los planes.
Cada tarea implementada requiere revisar diff y verificación antes del commit.
No generar todas las etapas en una sola solicitud al LLM local.

## Siguiente acción

Refinar E0-F01 en Spec Kit antes de implementar: estados, invariantes y escenarios. Investigar fuentes sin bloquearse por framework o infraestructura. Para scripts habrá que confirmar lenguaje/runtime; todavía no se fija stack.
