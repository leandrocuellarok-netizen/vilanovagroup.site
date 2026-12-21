# INFLUENCE RADAR AI — método de descubrimiento de noticias

## Estado
Prototipo automatizado de descubrimiento de titulares con GDELT DOC 2.0. GitHub Actions lo ejecuta a las 08:00 y 17:00 de Argentina (11:00 y 20:00 UTC). Cada ejecución deja archivos JSON como artefacto de GitHub, con retención de 30 días.

## Qué se recopila
El script consulta noticias argentinas en español detectadas por GDELT durante las últimas 24 horas. Conserva titular, URL canónica, dominio y hora en que el proveedor vio la nota. Cuenta términos de cuatro o más caracteres en los titulares devueltos y presenta hasta cinco URL de evidencia por término.

Las fuentes se agrupan inicialmente como:
- Medios nacionales de gran alcance.
- Streams políticos (solo cuando el dominio del resultado coincide con la lista configurada).
- Medios independientes o de nicho.
- Otros o sin clasificación.

El registro de dominios es parcial; no pretende ser un censo exhaustivo ni afirmar alcance o propiedad editorial. Una nota que menciona un stream no significa que se haya monitorizado el stream completo.

## Lo que no recopila todavía
- No consulta tendencias ni métricas de X, Meta o TikTok.
- No mide audiencia, alcance, impresiones, participación ni opinión pública.
- No analiza contenido íntegro de medios o streams.
- No etiqueta tono positivo/negativo en automático.
- No determina propiedad, afiliación política ni intención editorial.
- No prueba publicaciones patrocinadas o acuerdos comerciales.

Estas plataformas y variables deben permanecer como “sin conexión” o “no medido” hasta contar con APIs/proveedores autorizados, credenciales, alcance, costos y permisos revisados.

## Interpretación de resultados
El conteo indica cuántos titulares recuperados contienen el término normalizado. No equivale a total de menciones en el ecosistema informativo ni a importancia social. Las búsquedas, la indexación del proveedor, duplicados y cobertura desigual afectan los resultados. La frecuencia de palabras no prueba atención pública.

## Revisión humana
Los hallazgos deben verificarse en el medio original antes de usarse como evidencia editorial. Para análisis de tono, marcos o imagen positiva/negativa de espacios políticos, se requiere revisión contextual de la nota completa, un libro de códigos explícito, muestra de evidencia y tasa de cobertura. No se debe interpretar el tono mediático como opinión ciudadana ni apoyo electoral.

## Automatización
Workflow: `.github/workflows/influence-radar-hourly.yml` (nombre heredado; ya no corre cada hora).
Script: `scripts/run-public-radars.mjs`.
Ejecución: GitHub Actions programada a 11:00 y 20:00 UTC. GitHub puede demorar la ejecución programada. Se puede iniciar manualmente desde la pestaña Actions mediante `workflow_dispatch`.

El workflow genera `influence-radar.json` y `vilanova-province-lab.json` y los adjunta a la ejecución como artefactos. La web pública no consulta esos artefactos como un tablero vivo.

## Próximas capacidades
Para X se requiere un producto/API con búsqueda pública autorizada, cuotas y presupuesto. Para Meta y TikTok se requiere una ruta comercial compatible; programas de investigación no se presumen disponibles para un servicio comercial. Streams completos y menciones en pantalla requieren feeds autorizados o un proveedor licenciado. No se activan compras ni cuentas con este prototipo.
