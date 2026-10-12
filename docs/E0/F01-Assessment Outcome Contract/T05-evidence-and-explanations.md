# E0-T05 — Define Evidence Requirements and User Explanations

Epic: E0 — Assessment Rules and Data Sources
Estado: en revisión; propuesta documental, sin programación.
Dependencias: E0-T01/T02/T03/T04 aceptadas por Richard.

## Objetivo

Establecer evidencia mínima por afirmación y contenido de reporte para compradores sin experiencia. Las plantillas son propuestas de producto; no dictámenes. Ningún ejemplo implica hallazgo real ni control operativo.
No redefinir estados, colores o catálogo. No ejecutar fuentes ni asignar critical a fenómenos.

## 1. Niveles de afirmación

| Afirmación | Evidencia requerida |
| --- | --- |
| “Encontramos un registro en la fuente” | Fuente/capa identificadas, respuesta interpretable y objeto trazable |
| “Coincide con la ubicación indicada” | Lo anterior, geometrías/referencia espacial compatibles y precisión apta para regla |
| “Está próximo a la ubicación indicada” | Método/distancia, ámbito consultado y regla de relevancia justificada |
| “Puede requerir aclaración para el uso residencial” | Interpretación de atributos y fundamento que vincule indicador con uso previsto |
| “No detectamos alertas en este control” | Consulta exhaustiva, cobertura apta, precisión/vigencia suficiente y regla aplicada |
| “El proyecto/lote está afectado” | Fuera de v0.1 con pin sin delimitación corroborada; no emitir |

No basta acceso al visor ni HTTP 200. Un registro cercano sin regla interpretativa puede mostrarse como información exploratoria, separado de alertas.

## 2. Registro común de evidencia

Identificación: evidenceId, assessmentId, controlId, ruleVersion.
Entrada: coordenadas, referencia espacial, significado y procedencia del pin; áreas declaradas diferenciadas.
Fuente: autoridad, productor original, custodio, publicación, URL/capa/identificador y términos conocidos.
Consulta: parámetros sin secretos, ámbito/método, momento, estado, respuesta o referencia a archivo preservado.
Dato: fecha o unknown, leyenda, atributos interpretados, geometría, escala/precisión conocidas o unknown.
Calidad: cobertura/fundamento, exhaustividad/paginación, suficiencia para cada afirmación, limitaciones.
Hallazgo: relación espacial, regla y fundamento; clasificación sustentada o pendiente.

Estas son categorías conceptuales; nombres finales JSON se decidirán al implementar. No exigir todos los metadatos inexistentes para registrar fallo o not_run.
Conservar geometría necesaria para comprobar el hallazgo sin crear límites del proyecto.
Una captura complementa evidencia; no sustituye atributos/metadatos imprescindibles.

## 3. Evidencia específica por control

| Control | Mínimo adicional para alerta | Qué bloquea una afirmación espacial concluyente |
| --- | --- | --- |
| TC-01 Inundación/huaicos | Fenómeno, clase/leyenda, estudio y ámbito; distinguir susceptibilidad/peligro/riesgo | Leyenda desconocida, escala no apta, geometría no comprobable |
| TC-02 Inestabilidad | Tipo de proceso y significado de punto histórico o zona; fundamento del estudio | Extrapolar un evento puntual a área sin soporte |
| TC-03 Arqueología | Tipo/código de objeto y delimitación cuando exista; diferenciar monumento de certificado | Mezclar certificado y afectación, límite impreciso |
| TC-04 Cauces/fajas | Distinguir cauce y faja; significado de geometría; resolución cuando sustente límite legal | Inventar faja con buffer o convertir hitos en polígono sin respaldo |
| TC-05 Litoral | Tipo de franja, delimitación oficial y procedencia | Distancia desde costa de mapa base, régimen desconocido tratado como prohibición |
| TC-06 Ambiente | Categoría del ámbito, delimitación y fundamento relevante | Equiparar prioridad de conservación con ANP o amortiguamiento con prohibición |
| TC-07 Urbanismo | Instrumento/leyenda, ámbito, fecha/vigencia y modificaciones aplicables | Plan base sin comprobar cambios, plano no georreferenciado usado como límite preciso |

La falta de documento jurídico puede permitir describir un registro cartográfico, pero no atribuirle efectos jurídicos definitivos.
Clasificación de severidad y proximidad aún pendientes: E0-T04 propone candidatos, no justifica umbrales universales.

## 4. Estructura de tarjeta al comprador

1. Qué encontramos: nombre sencillo, categoría original cuando corresponda.
2. Dónde aplica: punto/entorno y significado del pin.
3. Por qué importa: posible consecuencia para objetivo residencial, condicionada al alcance.
4. Qué falta comprobar: relación con proyecto/lote o limitación documental.
5. Qué pedir al vendedor: pregunta/documento concreto, sin exigir universalmente un trámite no verificado.
6. Ver evidencia: fuente, fechas, regla, ámbito y limitaciones.

No obligar a ver detalles técnicos para entender alerta. No ocultar pendientes detrás de una pantalla secundaria.

## 5. Plantillas por control

Todas se completan únicamente con datos sustentados. No publicar placeholders. Texto para nearby cambia “coincide” por “se identificó en el entorno” e indica distancia solo si verificada. Para ingreso especificar “ingreso indicado”.

### TC-01
Encontramos: “La ubicación indicada coincide con una zona que la fuente clasifica como [categoría] de [susceptibilidad/peligro/riesgo] por [fenómeno].”
Importa: “Si el proyecto o tu lote están dentro de esa zona, podría haber condiciones relevantes para la seguridad y construcción de una vivienda. Esta consulta no determina los daños que sufriría un lote.”
Falta: delimitación del proyecto/lote y evaluación específica cuando corresponda.
Pregunta: “¿Puede entregarme el plano del proyecto y la información técnica sobre este fenómeno y las medidas previstas?”

### TC-02
Encontramos: “La fuente registra [proceso/tipo de indicador] en la ubicación o entorno indicado.”
Importa: “Podría requerir una evaluación del terreno antes de planificar una vivienda.”
Falta: alcance del indicador, ubicación del lote y estudio especializado si aplica.
Pregunta: “¿Existe un estudio técnico del terreno? ¿Qué área evalúa y qué conclusiones tiene?”

### TC-03
Encontramos: “Se identificó [tipo de registro arqueológico] en la ubicación/entorno indicado.”
Importa: “Puede haber condiciones relacionadas con la protección del patrimonio que deban aclararse antes de planificar obras.”
Falta: relación del proyecto con registro y documentación aplicable.
Pregunta: “¿Qué documentación arqueológica corresponde al proyecto y qué área comprende?”
No afirmar ausencia de restos por no coincidencia ni exigir CIRAS para todo caso.

### TC-04
Encontramos: “La fuente identifica [cauce/faja marginal delimitada] en la ubicación/entorno indicado.”
Importa: “Debe aclararse su relación con el terreno y las condiciones de uso; también puede ser relevante para la exposición a eventos de agua.”
Falta: ubicación del proyecto respecto de delimitación y resolución cuando corresponda.
Pregunta: “¿Existe una delimitación de ANA aplicable y un plano que muestre dónde queda el proyecto respecto de ella?”

### TC-05
Encontramos: “La ubicación coincide con información oficial de [área de playa/zona de dominio restringido/tipo identificado].”
Importa: “El terreno puede estar sujeto a un régimen especial que necesitas aclarar.”
Falta: situación particular del proyecto y documentación aplicable.
Pregunta: “¿Qué documentos respaldan la situación del terreno respecto de la zona de playa protegida?”

### TC-06
Encontramos: “La fuente identifica [categoría/nombre de ámbito] en esta ubicación.”
Importa: “Puede haber condiciones específicas para el uso o desarrollo de un proyecto residencial.”
Falta: categoría, reglas aplicables y relación con proyecto/lote.
Pregunta: “¿Qué información respalda la compatibilidad del proyecto con este ámbito?”
No afirmar prohibición automática por zona de amortiguamiento.

### TC-07
Encontramos: “El instrumento urbanístico consultado identifica [categoría/condición sustentada] para la ubicación.”
Importa: “Necesitas comprobar si permite el uso residencial que esperas y qué condiciones exige.”
Falta: cambios aplicables y documentación del proyecto, según evidencia pendiente.
Pregunta: “¿Qué zonificación y documentos urbanísticos respaldan el proyecto?”
Zonificación no acredita habilitación, recepción de obras ni servicios.

## 6. Textos de estados y pendientes

| Situación | Texto propuesto |
| --- | --- |
| Fuente fallida | “No pudimos consultar esta fuente. Este control quedó pendiente.” |
| Cobertura desconocida | “No sabemos si la información disponible cubre esta ubicación.” |
| Sin alertas en control apto | “No detectamos alertas en este control, dentro de la información y el ámbito consultados.” |
| Sin datos suficientes | “La información disponible no permite concluir sobre este control.” |
| Dato previo utilizable | “Este hallazgo usa información consultada el [fecha anterior]. La consulta actual no se completó.” |
| Fecha del dato desconocida | “La fuente no permitió determinar la fecha del dato.” |
| Respuesta parcial | “La consulta no recuperó toda la información; pueden existir otros registros.” |
| Oficina | “Esta ubicación corresponde a la oficina de ventas. Necesitamos la ubicación del proyecto para evaluarlo.” |
| Pin desconocido | “No sabemos qué representa esta ubicación. Acláralo para relacionar los hallazgos con el proyecto.” |
| Relación espacial incierta | “La precisión disponible no permite confirmar si la ubicación coincide con esta área.” |

Separar acciones:
- Comprador: pedir plano, ubicación o documento.
- Producto: resolver cobertura, paginación, regla, acceso o actualización.
No pedir al usuario subsanar problemas técnicos de fuentes.

## 7. Resumen del reporte

Indicador y completitud separados conforme E0-T02.
Mostrar alcance: “Evaluación inicial de la ubicación y su entorno. El proyecto y el lote no están delimitados.”
Rojo: “Alerta territorial crítica en la ubicación indicada”; solo con regla y evidencia suficientes.
Amarillo: “Alertas territoriales que requieren aclaración.”
Indeterminado: “Información insuficiente para un resultado concluyente.”
Verde futuro: “Sin alertas detectadas en los controles realizados”; sigue disabled.
No trasladar alertas de oficina al indicador del proyecto.

## 8. Revisión de lenguaje

Prohibido: “es una estafa”, “proyecto ilegal”, “compra segura”, “sin riesgo”, “no puedes construir” sin fundamento/alcance verificable, “el lote está afectado” sin identificación, porcentajes de confianza inventados.
Evitar: siglas sin explicación, probabilidades deducidas de categorías, recomendar comprar/pagar.
Requerido: lugar de aplicación, incertidumbre visible, próxima acción y fuente.
Evitar duplicar preguntas: consolidar documentos comunes en checklist y conservar relación con hallazgos.

## 9. Aceptación

AC01: cada alerta enlaza evidencia y regla suficiente para el texto.
AC02: nearby no usa “tu terreno está dentro”.
AC03: ausencia de coincidencias no usa “libre de”.
AC04: fallo produce pendiente, no tarjeta favorable.
AC05: fecha anterior distinguida de consulta actual.
AC06: afirmación sobre patrimonio distingue registro de certificado.
AC07: categorías ambientales no se mezclan.
AC08: captura sin datos suficientes no habilita conclusión precisa.
AC09: campos desconocidos permanecen desconocidos.
AC10: checklist elimina duplicados sin perder trazabilidad.
AC11: textos no requieren área o contorno del comprador.
AC12: S01–S16 de E0-T03 pueden explicarse con estructura y plantillas sin exceder evidencia.

## Cierre

Richard revisa y acepta. No hay consultas ejecutadas, reglas profesionales validadas ni código. Pendientes operativos y clasificación específica pasan a tareas posteriores.
Siguiente tarea tras aceptación: E0-T06 — inventario oficial de fuentes y capacidades.
