# E0-T06 — Data Source Inventory

Estado: en revisión. Fecha de revisión documental: 2026-10-12.
Dependencia: E0-T01 a E0-T05 aceptadas.
Investigación con publicaciones/directorios oficiales; sin scripts ejecutados ni consultas espaciales reales. E0-T07 usará JavaScript/Node.js.

## Convenciones

confirmed_metadata: página/directorio de metadatos consultado; no acredita funcionamiento espacial.
official_reference: recurso localizado en fuente oficial o índice de búsqueda oficial; contenido completo/endpoint por comprobar.
unresolved: falta resolver URL/capa/atributos.
Todos los recursos: runtime_test not_run; aptitud del control y cobertura por distrito unknown; condiciones de reutilización pendientes salvo restricciones expresas anotadas.
No inferir licencia libre, SLA, precisión o cobertura por acceso público.
No interpretar enlaces Login/Get Token como exigencia automática de autenticación.

## Resumen

| ID | Autoridad/custodio | Controles | Estado documental | Ruta para E0-T07 |
| --- | --- | --- | --- | --- |
| DS01 | CENEPRED/SIGRID; productor por capa | TC01/TC02 | confirmed_metadata | Metadatos por capa y distinguir ráster/vector |
| DS02 | INGEMMET | TC02, complemento TC01 | official_reference | Localizar servicio específico de peligros, no catastro minero |
| DS03 | Ministerio de Cultura/SIGDA | TC03 | Portal confirmed_metadata; endpoint unresolved | Resolver servicio oficial del visor |
| DS04 | ANA | TC04 | official_reference | Metadatos del MapServer y capas |
| DS05 | SBN | TC05 | official_reference; servicio unresolved | Resolver visor ZPP y origen de capas |
| DS06 | SERNANP | TC06 | confirmed_metadata | Query vectorial de capas separadas |
| DS07 | MPT/PLANDET y municipios | TC07 | official_reference | Documentos, vigencia y formato |
| DS08 | INEI/PCM | Elegibilidad territorial | confirmed_metadata | Descarga distrital y comprobar Alto Trujillo |

## DS01 — SIGRID

Servicio consultado: https://sig.cenepred.gob.pe/sigrid/rest/services/S05CP/MapServer
Nombre: CARTOGRAFIA DE PELIGROS. Referencia del servicio 4326; formatos declarados JSON, geoJSON, PBF; MaxRecordCount 2000 a nivel servicio. No trasladar estos valores a todas las capas.

Capas confirmadas por metadatos:
- 5010502: Susceptibilidad regional de inundación. Raster Layer, Geometry Type null, campo niv_sus; descripción atribuye mapa regional a INGEMMET; MaxRecordCount 0.
- 5020302: Susceptibilidad regional de movimientos en masa. Raster Layer, Geometry Type null, campo niv_sus; productor descrito INGEMMET; MaxRecordCount 0.

URLs:
https://sig.cenepred.gob.pe/sigrid/rest/services/S05CP/MapServer/5010502
https://sig.cenepred.gob.pe/sigrid/rest/services/S05CP/MapServer/5020302

Inventario de capas solo por listado del servicio, pendiente inspección individual:
5010100 inventario inundación; 5020100 inventario movimientos en masa; 5020300 tramos críticos; 5020500 zonas críticas; 5090024 susceptibilidad a inundaciones por lluvias fuertes; 5090023 por eventos El Niño.

Advertencia: páginas ráster muestran enlaces Query y formatos, pero no prueban geometrías GeoJSON consultables ni muestreo apto. E0-T07 debe probar método apropiado (p. ej. Identify si servicio/capa lo permiten), leyenda, NoData, resolución y parámetros. No inventar polígonos.
Full Extent mundial del servicio no acredita cobertura temática mundial.
Fecha del dato, precisión, licencia y cobertura local: pendientes.
Documento local complementario: https://sigrid.cenepred.gob.pe/sigridv3/documento/4003 ; no sustituye capa operativa.

## DS02 — INGEMMET

Portal oficial: https://geocatmin.ingemmet.gob.pe/geocatmin_v3/
Portal alternativo publicado: https://app.ingemmet.gob.pe/geocatmin/
Directorio candidato: https://geocatmin.ingemmet.gob.pe/arcgis/rest/services
Directorio no recuperado por búsqueda web (timeout); no concluir indisponibilidad permanente.
Servicio específico para peligros geológicos no confirmado. No utilizar SERV_REINFO, catastro minero o cartas base como sustituto de capa de peligro.
Revisar fuente original de mapas SIGRID y estudios pertinentes; evitar contar el mismo estudio publicado por dos custodios como corroboración independiente.

## DS03 — SIGDA

Portal: https://sigda.cultura.gob.pe/
Descripción confirmada: catastro de monumentos arqueológicos prehispánicos.
Términos publicados: actualización permanente; no sustituye opinión técnica/legal; límites administrativos referenciales.
Endpoint candidato a investigar, no confirmado: https://sigda.cultura.gob.pe/sigda/rest/services
No accesible mediante herramienta de búsqueda al abrir; existen páginas de SDK, que no demuestran capa activa.
Enlace GeoVisor no expuso un recurso diferente en recuperación web.
Pendientes: URL de servicio, IDs, tipos de objeto, campos, geometría, fecha, formatos, acceso y licencia.
No usar documentos SDK ni ejemplos sampleserver como endpoints reales.

## DS04 — ANA

Servicio oficial localizado:
https://geosnirh.ana.gob.pe/server/rest/services/P%C3%BAblico/FajaMarginal/MapServer
Tipo publicado: ArcGIS MapServer, copyright ANA - DSNIRH.
El índice muestra recurso; apertura directa terminó en timeout. Capas, formato, referencia espacial, geometría y límites no comprobados.
Espejo/integración oficial auxiliar localizado:
https://geo.serfor.gob.pe/geoservicios/rest/services/Integracion/Int_IDE_ANA/MapServer
Listado indexado incluye FajaMarginal (0).
Si se usa espejo, registrar custodio SERFOR, productor ANA y fecha/actualización; no dar por sincronizado.
Priorizar fuente ANA; comparar metadatos antes de alternativa.
Necesario: distinguir hitos/líneas/polígonos; vínculo con resolución y cobertura.
Información sobre fajas:
https://www.gob.pe/institucion/ana/informes-publicaciones/5139289-que-es-una-faja-marginal-y-por-que-es-importante

## DS05 — SBN / ZPP

Portal de entrada: https://www.gob.pe/sbn
Publicación oficial de incorporación LAM de La Libertad:
https://www.gob.pe/institucion/sbn/noticias/1081947-sbn-linea-de-alta-marea-del-litoral-liberteno-fue-incorporada-al-sinabip
Índice oficial describe incorporación a SINABIP y visor ZPP. Recuperación directa falló (418), no prueba fallo del visor.
URL operativa de visor/capas: unresolved. No crear endpoint por conjetura.
Pendientes: límites, tipo de franja, CRS, atributos, documentos, actualización, condiciones de uso.
La incorporación anunciada no acredita cobertura exhaustiva o precisión apta para todo punto liberteño.

## DS06 — SERNANP

Catálogo: https://geoportal.sernanp.gob.pe/servicios-web/
Servicio confirmado:
https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer
Descripción: Servicio de descarga WFS. CRS 4326. Formatos declarados JSON, geoJSON, PBF. Operaciones en servicio incluyen Identify; Query se observa por capa.

Capas por listado:
1 ANP Nacional Definitiva; 2 Zona Reservada; 3 ACR; 4 ACP; 5 Sitios Prioritarios; 8 Zona Amortiguamiento; 9 zonificación ANP; 10 zonificación ACR; 11 zonificación ACP.
No agrupar 5 con ANP constituidas.

Metadatos individuales revisados:
- /1: Feature Layer, polígonos, CRS 4326, MaxRecordCount 200000, pagination true, distance query true, formatos JSON/geoJSON/PBF.
  Campos: objectid, anp_codi, anp_cate, anp_nomb, anp_balem, anp_felem, met_link entre otros.
- /8: Feature Layer, polígonos, CRS 4326, MaxRecordCount 200000, pagination true, distance query true.
  Campos: objectid, anp_codi, anp_nomb, za_balem, za_felem, g_docreg entre otros.

Campos de fecha/norma no equivalen automáticamente a fecha de actualización cartográfica; interpretar metadatos.
Can Modify Layer true en metadatos no autoriza escritura ni es función del proyecto.
Se recomienda empezar E0-T07 por lectura de metadatos y Query de /1 y /8: facilidad técnica aparente, no selección final de control.
No descargar masivamente por límite alto; consultas acotadas.

## DS07 — MPT / PLANDET / municipios

Publicación PDM:
https://www.gob.pe/institucion/munitrujillo/informes-publicaciones/2672206-plan-de-desarrollo-metropolitano-de-trujillo-2020-2040
Índice oficial anuncia archivos del plan. Recuperación directa falló (418); no se inspeccionaron todos los adjuntos.
PAT provincial también aparece en publicación oficial:
https://www.gob.pe/institucion/munitrujillo/noticias/547009-mpt-apuesta-por-el-desarrollo-sostenible-de-la-ciudad
Distinguir PAT provincial, PDM metropolitano y modificaciones. No asumir que el PDM cubre todos los distritos ni que su horizonte 2040 acredita vigencia sin cambios.
API de zonificación: no identificada en esta tarea; no afirmar inexistencia.
Pendientes: archivos, ordenanzas, anexos, formatos (no asumir todos PDF), georreferenciación, leyenda, modificaciones y ámbito por distrito.
Si solo documentos disponibles, registrar evidencia documental; habilitar cruce automático solo después de obtener geometría apta.

## DS08 — Cartografía de referencia territorial

Portal: https://ide.inei.gob.pe/
Página revisada ofrece límites departamentales, provinciales y distritales WMS/WFS y descargas GPKG rotuladas actualizado al 2023.
URLs exactas de descargas y servicios no extraídas todavía; pendientes en E0-T07.
Referencial: publicación PCM GEOPERÚ indica límites administrativos referenciales:
https://www.gob.pe/740-infraestructura-de-datos-espaciales-idep-acceder-a-la-plataforma-digital-geoperu
Verificar presencia de Alto Trujillo, UBIGEO actual, geometrías y topología; no inferir actualización por rótulo 2023 solamente.
Clasificar límite incierto conforme E0-T02. Fuente auxiliar de elegibilidad, no control de riesgo.

## Vacíos comunes

Para todas: cobertura específica de los 12 distritos, aptitud para conclusión a escala del pin, fecha de actualización, condiciones de reutilización y estabilidad de consulta pendientes.
Servicios ráster y vectoriales requieren rutas distintas. WMS de visualización no equivale a WFS/vector.
Metadatos declarados no garantizan soporte operativo; archivos GPKG requieren decidir cómo procesarlos en investigación JavaScript.
No solicitar PIDE ni datos personales: fuera de v0.1.

## Plan acotado de E0-T07

1. Confirmar versión Node.js disponible y estructura local, sin elegir stack de aplicación.
2. Script de metadatos: DS06 /1, /8; guardar respuesta JSON y fechas.
3. Script Query puntual y control positivo verificado a partir de geometría de la propia fuente; vacío controlado y fallos reproducibles.
4. Registrar paginación, geometría, precisión/fecha pendientes y términos; no inferir cobertura de vacíos.
5. Investigar DS01 ráster e Identify por separado.
6. Resolver DS03/DS05 y adjuntos DS07 como tareas específicas cuando haga falta.
7. DS04 metadatos con timeout/reintento acotado; probar espejo solo registrando procedencia.
8. DS08 descarga/servicio y catálogo de distritos.

Orden recomendado es técnico; selección de primer control de producto corresponde E0-T09. No implementar conectores de producción en esta fase.

## Criterios de cierre

Inventario cubre familias TC01–TC07 y fuente territorial; URLs confirmadas diferenciadas de candidatas; capacidades respaldadas por metadatos; bloqueos y prueba siguiente explícitos; ningún endpoint inventado.
Campos unresolved admitidos y visibles. No equivale a completar fuentes, demostrar cobertura ni ejecutar scripts.
Estado: listo para revisión de Richard. E0-T07 aún pendiente.
