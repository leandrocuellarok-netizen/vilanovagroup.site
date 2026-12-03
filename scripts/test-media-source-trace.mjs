import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync("vilanova-ai-media/index.html", "utf8");
const css = readFileSync("assets/editorial-instrument.css", "utf8");
const ledger = JSON.parse(readFileSync("data/evidence-events.json", "utf8"));

const start = page.indexOf("<!-- MEDIA SOURCE TRACE / START -->");
const end = page.indexOf("<!-- MEDIA SOURCE TRACE / END -->");
assert.ok(start >= 0 && end > start, "The dedicated VILANOVA AI MEDIA route must expose the source trace panel");
const trace = page.slice(start, end);
assert.equal((trace.match(/class="media-source-card"/g) || []).length, 4,
  "The source trace must separate legislative coverage, economic context, ownership claims and structured evidence");

for (const url of [
  "https://tn.com.ar/politica/2026/11/26/diputados-convirtio-en-ley-la-reforma-de-la-carta-organica-del-banco-central/",
  "https://www.infobae.com/politica/2026/11/26/diputados-convirtio-en-ley-la-reforma-de-la-carta-organica-del-banco-central/",
  "https://www.eldiarioar.com/politica/diputados-convirtio-ley-reforma-banco-central-ajustes-realizados-senado_1_13698137.html",
  "https://apnews.com/article/javier-milei-central-bank-economy-argentina-peso-primaries-paso-e4598186ef6cbcf05ecc598788c52cec",
  "https://www.reuters.com/world/americas/argentina-economic-activity-declines-120-september-2026-11-24/"
]) {
  assert.ok(trace.includes(url), "The source trace must retain the dated publisher URL: " + url);
}
assert.ok(trace.includes("ARGENTINA-MEDIA-OWNERSHIP-REGISTER-2026-11-28.md"),
  "Ownership claims must link to the dated claim register");
assert.ok(trace.includes("docs/EVIDENCE-LEDGER.md") && trace.includes("docs/MEDIA-EVIDENCE-PROMOTION.md"),
  "Structured evidence must link to the ledger contract and human-review promotion rules");
assert.ok(trace.includes("no promoted events") && trace.includes("not a live social-listening feed"),
  "The panel must disclose the empty structured ledger and the absence of live social listening");
assert.deepEqual(ledger.events, [], "The current structured evidence ledger must remain empty unless source-reviewed events are actually promoted");

for (const [en, es] of [
  ["A claim should show its trail.", "Cada afirmación debe mostrar su recorrido."],
  ["Four dated reports cover the 26 November vote. This is an editorial coverage signal—not a measure of public opinion or platform attention.", "Cuatro informes fechados cubren la votación del 26 de noviembre. Es una señal de cobertura editorial, no una medición de opinión pública ni de atención en plataformas."],
  ["Different measures stay separate", "Los indicadores se mantienen separados"],
  ["Claim status matters", "El estado de cada afirmación importa"],
  ["The event ledger is empty", "El registro de eventos está vacío"],
  ["OPEN OWNERSHIP CLAIM REGISTER ↗", "ABRIR REGISTRO DE AFIRMACIONES DE TITULARIDAD ↗"],
  ["OPEN EVIDENCE LEDGER CONTRACT ↗", "ABRIR CONTRATO DEL REGISTRO DE EVIDENCIAS ↗"],
  ["OPEN PROMOTION RULES ↗", "ABRIR REGLAS DE INCORPORACIÓN ↗"]
]) {
  assert.ok(page.includes(JSON.stringify(en) + ":" + JSON.stringify(es)),
    "The source trace must include its Spanish translation: " + en);
}
assert.ok(page.includes("document.querySelector('.media-source-trace')?.setAttribute('aria-label',spanish?'Trazabilidad de fuentes':'Source traceability')"),
  "The source trace region must update its accessible label with the selected language");

for (const required of [
  ".media-source-trace", ".media-source-grid", ".media-source-card",
  ".media-source-links a:focus-visible", ".media-source-trace-head h3", ".media-source-card h4", "@media (max-width: 760px)",
  "@media (max-width: 760px)", "@media (forced-colors: active)"
]) assert.ok(css.includes(required), "Source trace styling must include " + required);
assert.ok(trace.includes('target="_blank" rel="noopener noreferrer"'),
  "External source links must open safely in a separate browsing context");

console.log("VILANOVA AI MEDIA SOURCE TRACE TESTS PASSED — four evidence classes, dated source links, ownership register, empty-ledger disclosure, bilingual labels, accessible language state, responsive layout and keyboard focus.");
