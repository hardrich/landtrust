# E0-T03 — Define Assessment Scenarios

Epic: E0 — Assessment Rules and Data Sources
Feature: E0-F01 — Assessment Outcome Contract
Estado: en revisión; especificación documental, sin código.
Dependencias: E0-T01 y E0-T02 aceptadas por Richard.

## Objetivo

Definir recorridos integrados reproducibles desde ubicación y oferta hasta indicador, evidencia, limitaciones y preguntas para el vendedor. Complementar los escenarios de estados y agregación aceptados sin redefinirlos.

Todos los datos son sintéticos. No representan proyectos reales ni prueban disponibilidad, cobertura o criticidad real de una fuente. warning y critical son clasificaciones de reglas ficticias para probar agregación; las clasificaciones reales se definirán en E0-T04/T05.

## Condiciones comunes

- Provincia de Trujillo; intención declarada de construir vivienda posteriormente.
- Coordenadas y geometrías de prueba por definir al implementar fixtures, sin atribuirlas a proyectos reales.
- Significado del pin explícito: project, entrance, sales_office o unknown.
- Área opcional separada en lotAreaM2 y projectAreaM2. No inferir contorno.
- Política actual: verde disabled; catálogo indispensable pendiente.
- Por tanto completeness es incomplete en el contexto actual. complete_for_scope solo aparece en escenarios de política futura sintética y explícita.
- Fuentes ficticias A/B/C; metadatos, fecha del dato, fecha de consulta, regla y evidencia referenciados por identificadores de prueba.
- No exigir una frase literal idéntica: comprobar significado, atribución, limitaciones y acción propuesta.

## Formato de cada escenario

ID; entrada; resultados de controles; política; indicador y completitud; contenido obligatorio; acción; comportamientos prohibidos.

## Escenarios

### S01 — Solo pin, sin coincidencias y cobertura no acreditada

Entrada: project; sin áreas ni anuncio.
Consulta A success con cero coincidencias y cobertura unknown; control indeterminate.
Esperado: undetermined + incomplete.
Mostrar: no hay base suficiente para concluir; cobertura desconocida; fuentes consultadas.
Acción: solicitar ubicación/plano del proyecto para mejorar identificación; el producto debe resolver cobertura de fuentes, no pedir al comprador demostrarla.
Prohibido: verde, “sin riesgo”, generar límites.

### S02 — Alerta relevante en la ubicación

Entrada: project aproximado.
A: success, hallazgo warning at_location sufficient según regla ficticia; otros controles pendientes.
Esperado: yellow + incomplete.
Mostrar: coincidencia en la ubicación indicada; posible relevancia para objetivo residencial; no se conoce contorno ni lote.
Acción: solicitar plano de ubicación y aclaración documental del indicador.
Prohibido: afirmar que todo el proyecto está afectado.

### S03 — Indicador crítico en el acceso y otra fuente fallida

Entrada: entrance; lotAreaM2 120.
A: critical at_location sufficient; B failed sin evidencia utilizable.
Esperado: red + incomplete.
Mostrar: alerta crítica en el acceso indicado; fallo B; lote no localizado.
Acción: aclarar ubicación del lote y afectación antes de avanzar en evaluación.
Prohibido: reducir a amarillo por fallo B; delimitar lote con 120 m².

### S04 — Alerta crítica próxima, sin intersección confirmada

Entrada: project.
A: critical nearby con regla ficticia que sustenta advertencia de proximidad.
Esperado: yellow + incomplete; mantener critical en hallazgo.
Mostrar: señal crítica en entorno, relación con proyecto pendiente; método/distancia cuando disponibles.
Acción: pedir plano del proyecto y ubicación del lote.
Prohibido: rojo por cercanía sola o afirmar superposición.

### S05 — Proximidad sin regla de relevancia

Entrada: project.
A: objeto próximo, sin evidencia/regla suficiente para warning ni critical.
Esperado: undetermined + incomplete, salvo otras alertas independientes.
Mostrar: coincidencia exploratoria pendiente de interpretación, fuera de lista de alertas confirmadas.
Acción: revisión de regla/fuente por producto; no imponer una obligación al vendedor sin fundamento.
Prohibido: amarillo generado por cualquier distancia corta.

### S06 — Ubicación de oficina de ventas

Entrada: sales_office; nombre y enlace ficticios de oferta.
A: critical at_location en oficina.
Esperado principal: undetermined + incomplete.
Mostrar: hallazgo crítico del entorno de oficina separado del proyecto.
Acción principal: pedir ubicación del terreno/proyecto.
Prohibido: rojo principal del proyecto o trasladar afectación de oficina al terreno.

### S07 — Significado del pin desconocido

Entrada: unknown.
A: critical at_location sustentado.
Esperado: undetermined + incomplete.
Mostrar: alerta visible de ubicación, incertidumbre de qué representa el pin.
Acción: preguntar al usuario/vendedor si corresponde al proyecto, ingreso u oficina.
Prohibido: ocultar alerta o atribuirla al proyecto.

### S08 — Fuente parcial con alerta recuperada

Entrada: project.
A: consulta paginada/truncada; hallazgo warning sufficient, exhaustividad insufficient.
Esperado: yellow + incomplete.
Mostrar: alerta recuperada y consulta incompleta; no afirmar lista exhaustiva.
Acción técnica: completar consulta; acción comprador acorde al hallazgo.
Prohibido: borrar hallazgo por truncamiento.

### S09 — Fuentes fallidas y evidencia previa

Entrada: project.
A actual failed; evidencia anterior warning at_location disponible.
Variante A: regla confirma aptitud de evidencia anterior → yellow + incomplete con fecha anterior y fallo actual visibles.
Variante B: aptitud no acreditada → undetermined + incomplete; evidencia anterior como antecedente pendiente.
Prohibido: presentar caché como respuesta nueva o reutilizarla sin revisar aptitud.

### S10 — Área de lote y proyecto, sin delimitación

Entrada: entrance; lotAreaM2 120; projectAreaM2 20000, ambos declarados.
A: warning nearby sufficient.
Esperado: yellow + incomplete.
Mostrar: dos áreas diferenciadas, relación espacial pendiente.
Acción: solicitar plano de ubicación/lotización.
Prohibido: cuadrado/círculo tratado como límite, porcentaje de proyecto afectado o precisión mejorada por área.
Exploración geométrica hipotética, si se agrega en otra versión, debe etiquetarse y tener especificación propia.

### S11 — Coincidencia ambigua por precisión

Entrada: project.
A: punto cerca de límite; escala/precisión no permite establecer relación, unresolved.
Sin regla de advertencia sustentada: undetermined + incomplete.
Con regla explícita de advertencia de incertidumbre: yellow + incomplete.
Mostrar: incertidumbre espacial y limitación de fuente, sin inventar tolerancia.
Acción: ubicación más precisa/plano y verificación según control.
Prohibido: tratar proximidad al límite como intersección cierta.

### S12 — Sin alertas con controles completos, verde deshabilitado

Entrada: project.
Política de prueba futura P1: indispensables A/B, ambos sufficient, cobertura apta, completos y sin alertas; verde disabled.
Esperado: undetermined + complete_for_scope.
Mostrar: sin alertas en controles realizados; política de verde aún deshabilitada; no evaluación integral.
En configuración actual con indispensables no definidos: undetermined + incomplete.
Prohibido: habilitar verde automáticamente al ver cero coincidencias.

### S13 — Verde bajo política futura explícita

Entrada: project.
Política ficticia P2: indispensables A/B documentados, aplicabilidad resuelta, fuentes aptas, verde enabled.
A/B: no_alert_detected, consultas completas y sufficient.
Esperado: green + complete_for_scope.
Mostrar: “Sin alertas detectadas en los controles realizados”, cobertura y límites.
Acción: continuar verificaciones documentales posteriores.
Prohibido: activar P2 en producto por aceptar este documento; “compra recomendada”.

### S14 — Controles no aplicables y condición desconocida

Entrada: project.
A not_applicable con razón de dominio sustentada.
B indeterminate porque condición de aplicabilidad se desconoce.
Esperado: undetermined + incomplete, salvo otra alerta suficiente.
Mostrar: A excluido con razón; B pendiente.
Prohibido: contar A como favorable o excluir B para habilitar verde.

### S15 — Varias alertas y datos contradictorios

Entrada: project.
A critical at_location suficiente; B warning nearby suficiente; C contradicción pendiente de otro control.
Esperado: red + incomplete.
Mostrar: ambos hallazgos y contradicción sin promediar.
Si C contradice la evidencia que fundamentaba A, reevaluar suficiencia de A; no mantener rojo automáticamente. Con A insuficiente y B aún válido: yellow + incomplete.
Prohibido: resolver contradicción por mayoría de fuentes.

### S16 — Ubicación fuera o en límite del alcance

Entrada A: ubicación inequívocamente fuera de provincia → outside_scope, sin indicador provincial.
Entrada B: límite provincial no resuelto → eligibility unresolved; sin indicador provincial concluyente.
Mostrar: motivo y solicitud de ubicación mejorada cuando corresponda.
Prohibido: asignar distrito/normativa por proximidad arbitraria.

## Evidencia y salida comunes

Cada caso exige: entrada utilizada; significado del pin; ámbito explorado; resultados por control; hallazgos y evidencia; fuente/capa; fechas diferenciadas; regla/política y versiones; motivos de insuficiencia; acciones para comprador y pendientes técnicos separados.

Mapa: pin y capas disponibles; no contorno inventado. Hallazgos de oficina, punto y entorno diferenciados.
Reporte: información comprensible; distinguir ausencia de alerta de datos ausentes. Antecedentes y coincidencias sin interpretación no se presentan como alertas confirmadas.

## Cobertura distrital de pruebas

Futuras pruebas reales deben contemplar Trujillo, Alto Trujillo, El Porvenir, Florencia de Mora, La Esperanza, Víctor Larco Herrera, Huanchaco, Moche, Salaverry, Laredo, Simbal y Poroto.
Un escenario sintético parametrizado por distrito prueba comportamiento, no cobertura real de la fuente.
E0-T07/T08 seleccionarán ubicaciones reales de prueba y documentarán cobertura; no simularán que cada escenario existe en cada distrito.
Límites/UBIGEO deben provenir de catálogo oficial verificado posteriormente.

## Trazabilidad

| Necesidad | Escenarios |
| --- | --- |
| Ausencia de datos y fallos | S01, S08, S09, S12 |
| Punto frente a entorno | S02, S03, S04, S05, S11 |
| Pin de oficina/desconocido | S06, S07 |
| Áreas sin contorno | S03, S10 |
| Agregación y verde | S12, S13, S14, S15 |
| Alcance territorial | S16 |

## Criterio de cierre

Richard acepta escenarios y resultados; no contradicen E0-T01/T02; cubren flujo del usuario y fallos; evidencia sintética diferenciada de real; pendientes por fuente explícitos.
Sin programación ni ejecución de pruebas todavía.
Siguiente tarea tras aceptación: E0-T04, fichas de controles territoriales candidatos.
