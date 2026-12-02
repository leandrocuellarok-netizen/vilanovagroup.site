import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Script } from "node:vm";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(resolve(root, "ecosistema/index.html"), "utf8");
const css = readFileSync(resolve(root, "assets/editorial-instrument.css"), "utf8");

const sectionStart = html.indexOf('<section class="origination-framework reveal" aria-labelledby="origination-framework-heading">');
assert.notEqual(sectionStart, -1, "THE ECOSYSTEM must contain the five-stage opportunity-origination framework.");
const sectionEnd = html.indexOf("</section>", sectionStart);
assert.notEqual(sectionEnd, -1, "The opportunity-origination framework must close correctly.");
const framework = html.slice(sectionStart, sectionEnd + "</section>".length);
const stepMarker = '<li class="origination-framework-step">';
const steps = framework.split(stepMarker).slice(1).map(block => block.slice(0, block.indexOf("</li>")));
assert.equal(steps.length, 5, "The opportunity-origination framework must contain exactly five stages.");

const expectedStages = [
  ["01", "01 / ORIGINATION", "Receive an initial presentation of land, property, a project or an investment interest."],
  ["02", "02 / RESEARCH CONTEXT", "Gather available information and territorial context, keeping source attribution and unknowns visible."],
  ["03", "03 / INDEPENDENT REVIEW", "Identify technical, title and urban-planning matters that require independent professional review."],
  ["04", "04 / STAKEHOLDER CONNECTION", "Where there is a relevant basis, explore a conversation between owners or project holders and interested investors, developers or partners."],
  ["05", "05 / NEXT-STEP STRUCTURE", "Define what information, conditions and professional input would be needed to determine whether the opportunity could progress."]
];
for (let index = 0; index < expectedStages.length; index++) {
  const [number, title, description] = expectedStages[index];
  assert.ok(steps[index].includes('class="origination-framework-index">' + number + "</span>"), "Stage " + number + " must retain its sequence number.");
  assert.ok(steps[index].includes("<h4>" + title + "</h4>"), "Stage " + number + " must retain its approved title.");
  assert.ok(steps[index].includes("<p>" + description + "</p>"), "Stage " + number + " must retain its explanatory copy.");
}

const bilingualStart = html.indexOf('<script id="bilingual-interface">');
assert.notEqual(bilingualStart, -1, "THE ECOSYSTEM bilingual interface must remain present.");
const bilingualContentStart = html.indexOf(">", bilingualStart) + 1;
const bilingualEnd = html.indexOf("</script>", bilingualContentStart);
assert.notEqual(bilingualEnd, -1, "The bilingual interface script must close correctly.");
const bilingualScript = html.slice(bilingualContentStart, bilingualEnd);
new Script(bilingualScript);

const translations = [
  ["REAL ESTATE / ORIGINATION FRAMEWORK", "INMOBILIARIO / MARCO DE ORIGINACIÓN"],
  ["From an initial signal to a structured next step.", "De una señal inicial a un próximo paso estructurado."],
  ["Each opportunity is different. This framework organizes an initial conversation; it does not imply feasibility, approval, financing or a completed transaction.", "Cada oportunidad es diferente. Este marco ordena una conversación inicial; no implica factibilidad, aprobación, financiamiento ni una operación concretada."],
  ["01 / ORIGINATION", "01 / ORIGINACIÓN"],
  ["Receive an initial presentation of land, property, a project or an investment interest.", "Recibir una presentación inicial de un terreno, inmueble, proyecto o interés de inversión."],
  ["02 / RESEARCH CONTEXT", "02 / CONTEXTO DE INVESTIGACIÓN"],
  ["Gather available information and territorial context, keeping source attribution and unknowns visible.", "Reunir información disponible y contexto territorial, manteniendo visibles las fuentes y los datos desconocidos."],
  ["03 / INDEPENDENT REVIEW", "03 / REVISIÓN INDEPENDIENTE"],
  ["Identify technical, title and urban-planning matters that require independent professional review.", "Identificar los aspectos técnicos, dominiales y urbanísticos que requieren revisión profesional independiente."],
  ["04 / STAKEHOLDER CONNECTION", "04 / VINCULACIÓN DE ACTORES"],
  ["Where there is a relevant basis, explore a conversation between owners or project holders and interested investors, developers or partners.", "Cuando exista una base pertinente, explorar una conversación entre propietarios o titulares de proyectos y personas interesadas en invertir, desarrollar o asociarse."],
  ["05 / NEXT-STEP STRUCTURE", "05 / ESTRUCTURACIÓN DE PRÓXIMOS PASOS"],
  ["Define what information, conditions and professional input would be needed to determine whether the opportunity could progress.", "Definir qué información, condiciones e intervención profesional serían necesarias para determinar si la oportunidad puede avanzar."],
  ["Framework only — no guarantee of feasibility, financing, permits or transaction. Independent due diligence remains essential.", "Marco orientativo: no garantiza factibilidad, financiamiento, permisos ni una operación. La debida diligencia independiente sigue siendo esencial."]
];
for (const [en, es] of translations) {
  assert.ok(bilingualScript.includes(JSON.stringify(en) + ":" + JSON.stringify(es)), "Missing Spanish translation for: " + en);
}
assert.ok(framework.includes("does not imply feasibility, approval, financing or a completed transaction"), "The framework must not imply guaranteed outcomes.");
assert.ok(framework.includes("Independent due diligence remains essential"), "The framework must preserve independent due-diligence disclosure.");

const coordinationProfile = html.match(/<article class="ecosystem-person ecosystem-person-coordination">([\\s\\S]*?)<\\/article>/);
assert.ok(coordinationProfile, "Erica M. Acosta's coordination profile must have a distinct editorial focal treatment.");
assert.ok(coordinationProfile[1].includes("GENERAL COORDINATION / OPPORTUNITY ORIGINATION") &&
  coordinationProfile[1].includes("<h3>Erica M. Acosta</h3>") &&
  coordinationProfile[1].includes("Buenos Aires Province"),
  "The highlighted profile must preserve Erica's title, name and real-estate opportunity-origination focus.");
assert.equal((html.match(/ecosystem-person-coordination/g) || []).length, 1,
  "Only Erica's coordination profile may receive the lead treatment.");
assert.ok(css.includes("#ecosystem .ecosystem-person-coordination {") &&
  css.includes("#ecosystem .ecosystem-person-coordination::before") &&
  css.includes("#ecosystem .ecosystem-person-coordination p {"),
  "The coordination profile must receive a distinct but restrained visual hierarchy.");
assert.ok(css.includes("#ecosystem .ecosystem-person-coordination {\\n    border-color: CanvasText;") &&
  css.includes("#ecosystem .ecosystem-person-coordination::before {\\n    background: CanvasText;"),
  "The highlighted coordination profile must preserve forced-colors accessibility.");
assert.ok(html.includes('href="/mapa-ia/"') && html.includes("VILANOVA AI MAP"), "VILANOVA AI MAP and its technical route must remain available.");
assert.ok(!html.includes('id="contact"') && !html.includes('href="#contact"'), "THE ECOSYSTEM must not reintroduce CONTACT.");

const footerStart = html.indexOf("<footer>");
const footerEnd = html.indexOf("</footer>", footerStart);
assert.notEqual(footerStart, -1, "THE ECOSYSTEM footer must remain present.");
assert.notEqual(footerEnd, -1, "THE ECOSYSTEM footer must close correctly.");
const footer = html.slice(footerStart + "<footer>".length, footerEnd).trim();
assert.equal(footer, '<a href="mailto:strategy@vilanovagroup.site">STRATEGY@VILANOVAGROUP.SITE</a>', "THE ECOSYSTEM footer must contain only the strategy email.");

for (const selector of [".origination-framework", ".origination-framework-head", ".origination-framework-list", ".origination-framework-step", ".origination-framework-note"]) {
  assert.ok(css.includes(selector), "Shared editorial CSS must style " + selector + ".");
}
for (const mediaRule of ["@media (max-width: 1100px)", "@media (max-width: 760px)", "@media (max-width: 520px)", "@media (prefers-reduced-motion: reduce)", "@media (forced-colors: active)"]) {
  assert.ok(css.includes(mediaRule), "Responsive/accessibility CSS must include " + mediaRule + ".");
}

console.log("THE ECOSYSTEM OPPORTUNITY-ORIGINATION FRAMEWORK PASSED — five ordered stages, bilingual copy, independent-review caveats, responsive layouts, reduced motion, forced-colors support and institutional invariants.");
