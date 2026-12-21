# Vilanova Province Lab — alcance y metodología inicial

## Propósito
Vilanova Province Lab organiza evidencia pública sobre cómo medios de comunicación relevantes, independientes y de nicho cubren espacios políticos en regiones argentinas. El objetivo inicial es describir temas, palabras y marcos de cobertura con enlaces comprobables.

## Cadencia
GitHub Actions inicia dos ejecuciones diarias a las 08:00 y 17:00 de Argentina (11:00 y 20:00 UTC, respectivamente). El corte actual es una ventana móvil de 24 horas; una ejecución programada no garantiza que la fuente haya actualizado sus datos.

## Cobertura de la versión inicial
La recolección usa GDELT DOC 2.0, un índice de noticias abiertas. La consulta actual busca titulares en español vinculados con política y actualidad de Argentina. El reporte conserva título, dominio, URL canónica y hora de detección del proveedor. Los términos frecuentes se cuentan en titulares devueltos, no en texto íntegro.

La clasificación de dominios es un registro inicial y parcial. Los dominios conocidos se agrupan como medios nacionales de gran alcance, streams políticos, o medios independientes/de nicho. Los demás quedan explícitamente como “otros o sin clasificación”. Una nota periodística sobre un stream no significa que se haya analizado la transmisión completa.

## Lectura regional y tono
La búsqueda de noticias argentinas no basta para asignar provincia o región. El reporte actual ofrece una proporción descriptiva de titulares recuperados por dominio para observar concentración del conjunto indexado; no es una medida de poder ni de opinión pública. El reporte automático no adjudica alcance provincial ni puntúa el tono. La siguiente fase necesita un registro revisado de medios y regiones, criterios de inclusión, y una revisión contextual de menciones. El tono, cuando se habilite, describirá el tratamiento mediático y llevará una muestra de evidencia; no será una medición del apoyo a un espacio político.

## Lo que no mide
- Opinión pública, intención de voto o apoyo electoral.
- Audiencia única, alcance total o influencia causal de un medio.
- Conversaciones de X, Meta, TikTok, streams completos ni métricas privadas.
- Sentimiento fiable a partir de palabras aisladas.

X, Meta y TikTok aparecen como fuentes sin conexión. Se requiere una API o proveedor autorizado, credenciales, revisión de alcance/condiciones y controles de costo antes de integrarlos.

## Datos y revisión
Cada informe incluye hora de captura, ventana, proveedor, conteos, términos destacados, enlaces y limitaciones. El conteo es reproducible sobre el conjunto recuperado, pero depende de la cobertura e indexación de GDELT. Los informes de Actions se conservan durante 30 días como artefactos.

## Registro de medios y región requerido
Para asignar provincia se necesita, como mínimo: nombre del medio, dominio canónico, tipo editorial, región/provincia, evidencia de cobertura regional, fuentes públicas que respaldan la clasificación, fecha de revisión y estado (confirmado, informado, pendiente). No se debe inferir propiedad o línea editorial por los temas cubiertos.

## Estado
**Prototipo ejecutable de descubrimiento de titulares.** Aún no produce una medición regional exhaustiva, valoración positiva/negativa ni una estimación de opinión pública.
