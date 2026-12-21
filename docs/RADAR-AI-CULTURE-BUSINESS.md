# Radar AI for Culture Business — alcance y metodología inicial

## Propósito
Reunir señales documentables sobre libros y cultura en Argentina y América Latina, diferenciando trabajos de origen regional e internacional cuando exista evidencia editorial suficiente. Además, detectar artículos académicos recientes sobre filosofía de la inteligencia artificial en español o inglés.

## Cadencia
GitHub Actions consulta diariamente a las 08:00 de Argentina (11:00 UTC). Una compuerta anclada el 22 de diciembre de 2026 limita la recolección sustantiva a una vez cada 48 horas. En días intermedios el flujo finaliza sin consultar fuentes ni guardar un nuevo artefacto.

## Fuentes de la versión inicial
- **Google Books public catalog API:** búsquedas por relevancia para descubrir registros de libros.
- **OpenAlex Works API:** candidatos de artículos académicos recientes con la consulta “philosophy artificial intelligence ethics”.

## Interpretación
Google Books no proporciona en esta integración una lista de ventas o lecturas para Argentina o América Latina. Sus resultados son candidatos de catálogo y su orden por relevancia no es un ranking de consumo. El informe no etiqueta un libro como “más leído” ni como regional/internacional sin una fuente que sostenga esas afirmaciones.

OpenAlex permite descubrir publicaciones y enlazar su DOI o ficha. Aparecer en una búsqueda no prueba que el paper sea influyente, que esté generando debate mundial ni que tenga una determinada circulación. Los campos de idioma y metadatos pueden estar incompletos.

## Próximas fuentes necesarias
Para publicar rankings de lectura se necesita un conjunto de datos con metodología y alcance geográfico claros, por ejemplo, informes de ventas o préstamos de proveedores identificados que autoricen este uso. Para medir conversación o consumo cultural se requieren datos comparables de audiencia, ventas, préstamos o plataformas con cobertura regional y derechos de reutilización documentados.

## Datos y límites
El artefacto programado incluye hora de captura, grupos de búsqueda, candidatos, DOI/enlaces disponibles y limitaciones. No se infieren ventas, préstamos, lecturas, popularidad, origen editorial ni conversación global a partir de resultados de catálogo o metadatos aislados. Los artefactos de Actions se conservan 30 días.
