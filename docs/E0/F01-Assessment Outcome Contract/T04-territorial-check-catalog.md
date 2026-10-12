# E0-T04 — Define Territorial Check Profiles

Epic: E0 — Assessment Rules and Data Sources.
Estado: en revisión; catálogo de candidatos, no controles habilitados.
Dependencias: E0-T01/T02/T03 aceptadas.
Fuentes públicas revisadas: 12 octubre 2026. Revisión documental no equivale a prueba operativa.
Programación futura de investigación: JavaScript/Node.js.

## Propósito

Precisar preguntas, fuentes, evidencia y límites de siete controles iniciales para evaluar ubicación y entorno de proyectos de terrenos destinados a vivienda. No comprobar propiedad, fraude, habilitación aprobada ni seguridad del lote.

Las fichas son propuestas asistidas por IA, sin validación profesional independiente. E0-T05 profundizará explicaciones y evidencia; E0-T06 resolverá inventario/capas; E0-T07 probará acceso; E0-T08 cobertura; E0-T09 seleccionará primer control.

## Requisitos comunes

Entrada mínima: coordenadas válidas, significado del pin, ámbito punto/entorno definido. No exigir polígono. Área declarada no genera contorno.
Cada capa: autoridad/productor original, custodio, identificación, geometría, referencia espacial, atributos, fecha del dato y consulta, escala/precisión, cobertura temática, exhaustividad, procedencia, términos de uso y evidencia reproducible.
Separar capas de peligro, susceptibilidad y riesgo; conservar su denominación.
Alerta warning propuesta solo cuando fuente, atributos y precisión sustentan una advertencia delimitada. critical queda sin habilitar hasta justificar condición concreta. Una etiqueta “alto” en la fuente no se transforma automáticamente en critical.
nearby necesita regla de relevancia específica; no fijar radio universal. Distancias pendientes se registran como pendientes de diseño y no se ejecutan como alertas.
Sin coincidencias: no_alert_detected únicamente con requisitos de E0-T01 satisfechos. Cobertura/precisión desconocida, truncamiento o evidencia no apta: indeterminate.
Pin office/unknown: aplicar tratamiento de E0-T02. Ni punto ni entorno acreditan afectación de un lote no identificado.
Un WMS útil para visualizar no demuestra acceso a geometrías consultables. Un PDF no se convierte automáticamente en capa.
No asignar not_applicable solo porque el distrito parezca urbano, interior o sin registros: requiere condición documentada.
Todas las fichas: versión inicial 0.1, rule_status proposed, connector_status not_tested, coverage_by_district unknown.

## TC-01 — Flood and Debris Flow Indicators

Pregunta: ¿La ubicación o su entorno presentan indicadores oficiales de inundación o huaicos relevantes para construir vivienda?
Fuentes candidatas: SIGRID/CENEPRED; estudios de INGEMMET, ANA u otros productores publicados allí.
Evidencia documental localizada: zonificación de susceptibilidad a huaicos e inundación fluvial de Trujillo, documento 4003 [R1].
Consulta futura: identificar capas aptas; intersección con punto; exploración de entorno con geometría/método justificados.
Evidencia específica: fenómeno, clase, leyenda, ámbito y método del estudio, geometría utilizable, fecha y escala.
Condición propuesta: coincidencia interpretable con categoría relevante según estudio → warning; proximidad solo con criterio sustentado.
critical: pendiente; no inferir riesgo no mitigable de “susceptibilidad alta”.
Sin datos: indeterminate; un estudio de ciudad no acredita toda la provincia.
Limitación: susceptibilidad no da probabilidad individual de daño ni evaluación de mitigación.
Texto: “La ubicación coincide con una zona que la fuente identifica con susceptibilidad a [fenómeno]. Falta comprobar la relación con el proyecto y lote.”
Pregunta vendedor: ¿Puede entregar plano de ubicación y documentación sobre evaluaciones o medidas relacionadas con este fenómeno?
Pruebas futuras: clase identificable; clase desconocida; borde impreciso; capa sin cobertura; proximidad sin regla. Trazabilidad: S02/S03/S04/S11.

## TC-02 — Ground Instability Indicators

Pregunta: ¿Hay indicadores documentados de movimientos en masa u otras condiciones del terreno que requieran evaluación especializada?
Fuentes candidatas: INGEMMET y SIGRID; estudios locales.
Acceso/capa local: por resolver; no se ha localizado una capa específica apta en esta tarea.
Consulta futura: tratar deslizamientos, caídas u otros procesos en controles por fenómeno; no mezclar peligro sísmico regional con aptitud de un lote.
Evidencia específica: tipo de proceso, geometría, clase y fundamento; un punto de evento histórico no equivale al área afectable.
Condición propuesta: señal interpretada según estudio → warning. critical pendiente de fundamento específico.
Sin datos: indeterminate; no extrapolar rellenos o capacidad portante desde imágenes satelitales.
Texto: “La fuente registra un indicador de [proceso] en esta ubicación/entorno; puede requerir evaluación técnica antes de planificar una vivienda.”
Pregunta: ¿Existe estudio técnico del terreno y qué área comprende?
Pruebas: evento puntual frente a zona; ausencia de escala; geometría apta; cobertura desconocida. S05/S11.
Fuera de alcance: certificar suelo o sustituir estudio geotécnico.

## TC-03 — Archaeological Heritage Indicators

Pregunta: ¿La ubicación o entorno presentan elementos arqueológicos registrados que deban aclararse?
Autoridad/fuente: Ministerio de Cultura, SIGDA [R2].
Revisión realizada: portal declara actualización permanente, uso que no sustituye opinión técnica/legal y límites administrativos referenciales.
Consulta futura: geovisor/capas por comprobar; diferenciar monumentos, delimitaciones y certificados.
Evidencia específica: tipo de objeto, código/nombre, delimitación, estado documental cuando disponible; no interpretar una capa de certificados como capa de monumentos.
Condición propuesta: coincidencia interpretable con patrimonio registrado → warning. Proximidad necesita justificación específica.
critical: pendiente de régimen y evidencia; no declarar ilegalidad solo por consulta al visor.
Sin coincidencias: no acredita ausencia de restos ni sustituye documentación arqueológica.
Texto: “Se identificó información arqueológica registrada en la ubicación/entorno. Debe aclararse su relación con el proyecto.”
Pregunta: ¿Qué documentación arqueológica corresponde al proyecto y a qué área aplica?
No exigir CIRAS universalmente: verificar procedimiento aplicable; existe publicación oficial sobre DAS como alternativa [R3/R4].
Pruebas: monumento frente a certificado; límite referencial; actualización desconocida; sin coincidencias. S02/S04/S11.

## TC-04 — Watercourse and Riparian Boundary Indicators

Pregunta: ¿Hay cauces o fajas marginales oficialmente delimitadas relevantes para la ubicación?
Autoridad: ANA; servicio candidato FajaMarginal y resoluciones de delimitación [R5/R6/R7].
Separar dos evidencias: cauce y faja marginal delimitada. No construir faja legal con buffer genérico alrededor de un río.
Consulta futura: capas y atributos; comprobar si representan polígonos, límites o hitos y vincular documentación.
Evidencia específica: cuerpo de agua, resolución/fecha, geometría y significado; fundamento de límites.
Condición propuesta: coincidencia con ámbito interpretable → warning; clasificación critical requiere fundamentación concreta, pendiente.
Sin datos: falta de registro no significa inexistencia de cauce/faja o aptitud residencial.
Texto: “La ubicación presenta una coincidencia con información de [cauce/faja marginal]. Solicita aclaración del ámbito y su relación con el proyecto.”
Pregunta: ¿Existe delimitación de ANA aplicable y plano que ubique el proyecto respecto de ella?
Pruebas: hitos sin polígono; delimitación/documento discordantes; cauce sin faja registrada; consulta truncada. S08/S15.

## TC-05 — Protected Coastal Zone Indicators

Pregunta: ¿La ubicación coincide con información de zona de playa protegida que requiera aclarar su régimen?
Fuente: SBN, visor ZPP/SINABIP; publicación de incorporación de LAM de La Libertad [R8/R9].
Consulta futura: resolver capas vigentes, geometrías y acceso; distinguir área de playa y zona de dominio restringido.
Evidencia específica: delimitación, LAM, fecha, objeto y documentación; no sustituir por distancia a costa de mapa base.
Condición propuesta: coincidencia interpretable → warning; régimen y posibles excepciones requieren revisión antes de critical.
Sin datos: indeterminate; cobertura liberteña anunciada no demuestra cobertura técnica completa de cada consulta.
Texto: “La ubicación coincide con información de zona de playa protegida. Se debe aclarar el régimen aplicable al terreno.”
Pregunta: ¿Qué documentos respaldan la situación del proyecto respecto de la zona de playa protegida?
Pruebas: límite; área de playa frente a dominio restringido; capa ausente; interior con aplicabilidad resuelta. S11/S14.
No dibujar restricción con distancia fija desde una línea costera no oficial.

## TC-06 — Environmental Protection Indicators

Pregunta: ¿La ubicación presenta superposición con un ámbito de conservación que pueda condicionar el uso?
Fuentes: SERNANP; autoridades regionales según ámbito [R10].
Revisión: catálogo oficial diferencia ANP, ACR, ACP, zonas reservadas, amortiguamiento y zonificación.
Consulta futura: endpoints/capacidades reales pendientes; obtener categoría y norma/delimitación cuando disponible.
Evidencia específica: tipo de ámbito, nombre, geometría, norma y zonificación; no confundir sitio prioritario con ANP constituida.
Condición propuesta: coincidencia interpretable con ámbito regulado → warning de régimen pendiente. Amortiguamiento no significa prohibición automática.
critical pendiente de condición legal específica.
Sin datos: aplicar cobertura real; no inferir inexistencia de protección.
Texto: “La ubicación coincide con un ámbito de [categoría]. Se debe revisar qué condiciones corresponden al uso residencial.”
Pregunta: ¿Qué documentación respalda la compatibilidad del proyecto con este ámbito?
Pruebas: ANP/amortiguamiento/ACP separados; capa de prioridad; norma ausente; cobertura insuficiente. S02/S14.

## TC-07 — Residential Urban Planning Context

Pregunta: ¿El contexto urbanístico disponible respalda o contradice el objetivo de construir vivienda?
Fuentes: MPT/PLANDET, planes y modificaciones oficiales, municipalidad competente [R11].
Acceso: publicación candidata identificada; descarga/documentos completos, vigencia y modificaciones pendientes.
Consulta futura: zonificación, ámbito urbano/expansión y afectaciones oficiales cuando utilizables; cada subcontrol conserva su fundamento.
Evidencia específica: instrumento vigente, ámbito, código/leyenda, usos y condiciones, modificación aplicable y geometría georreferenciada apta.
Condición propuesta: incompatibilidad interpretada conforme al instrumento → warning inicial; critical requiere confirmación suficiente y regla jurídica explícita.
Expansión urbana o suelo rural no equivale automáticamente a fraude, prohibición definitiva ni habilitación.
Sin datos: indeterminate; no reconstruir situación urbanística solo desde aspecto del mapa.
Texto: “La información urbanística consultada requiere aclarar si el uso residencial previsto es compatible en esta ubicación.”
Pregunta: ¿Qué zonificación y documentación urbanística respaldan el proyecto y las obras ofrecidas?
Pruebas: modificación frente a plan base; límite distrital incierto; PDF sin georreferenciación; leyenda faltante; zonificación sin habilitación. S11/S15/S16.
Fuera de alcance: acreditar licencia, recepción de obras, servicios disponibles o posibilidad definitiva de construir.

## Decisiones pendientes comunes

1. Descomponer fenómenos/subcapas en reglas concretas.
2. Verificar productor original y aptitud; SIGRID puede ser custodio, no autor.
3. Comprobar capas y cobertura de los 12 distritos.
4. Establecer reglas de proximidad, precisión y vigencia por fuente.
5. Justificar warning/critical con fuente y régimen específico.
6. Seleccionar indispensables para política de verde, que sigue disabled.
7. Definir consultas mínimas reproducibles antes de programarlas.

## Fuentes documentales

R1: https://sigrid.cenepred.gob.pe/sigridv3/documento/4003
R2: https://sigda.cultura.gob.pe/
R3: https://www.gob.pe/39932-obtener-el-certificado-de-inexistencia-de-restos-arqueologicos-en-superficie-ciras
R4: https://www.gob.pe/institucion/cultura/campañas/112993-diagnostico-arqueologico-de-superficie-das
R5: https://www.gob.pe/institucion/ana/informes-publicaciones/5139289-que-es-una-faja-marginal-y-por-que-es-importante
R6: https://www.gob.pe/es/institucion/ana/normas-legales/538418-r-j-332-2016-ana
R7: https://geosnirh.ana.gob.pe/server/rest/services/P%C3%BAblico/FajaMarginal/MapServer
R8: https://www.gob.pe/institucion/sbn/noticias/1081947-sbn-linea-de-alta-marea-del-litoral-liberteno-fue-incorporada-al-sinabip
R9: https://www.gob.pe/institucion/sbn/noticias/1065144-sbn-mejora-precision-y-agilidad-en-delimitacion-de-zonas-de-playa-protegida
R10: https://geoportal.sernanp.gob.pe/servicios-web/
R11: https://www.gob.pe/institucion/munitrujillo/informes-publicaciones/2672206-plan-de-desarrollo-metropolitano-de-trujillo-2020-2040

Estas referencias acreditan publicaciones y categorías, no funcionamiento del conector. Hubo timeout al abrir directorio SIGRID y error de recuperación en publicación MPT mediante búsqueda web; no prueban caída permanente de esas fuentes.

## Criterio de cierre

Richard acepta catálogo y límites; cada candidato tiene pregunta, fuente o búsqueda pendiente, evidencia, regla propuesta, tratamiento sin datos, explicación, acción y pruebas. No se exige tener todos los conectores ni criticidad definitiva en esta tarea.
Estado actual: en revisión. Ningún control habilitado en software ni fuente probada por script.
