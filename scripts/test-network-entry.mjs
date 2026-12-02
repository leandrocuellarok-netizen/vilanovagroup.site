import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync("network/index.html", "utf8");
const css = readFileSync("assets/editorial-instrument.css", "utf8");

const networkStart = page.indexOf('<section id="network"');
const networkEnd = page.indexOf("</section>", networkStart);
assert.ok(networkStart >= 0 && networkEnd > networkStart, "The dedicated NETWORK section must exist");
const network = page.slice(networkStart, networkEnd);

assert.ok(network.includes('<div class="network-grid">'), "The three thematic connection cards must remain present");
assert.ok(network.includes('<figure class="network-plate reveal">') &&
  network.includes('<div class="network-entry-panel reveal"') &&
  (network.match(/<article class="reveal">/g) || []).length === 3,
  "The network diagram, three connection cards and entry panel must retain their reveal structure");
assert.equal((network.match(/<article class="reveal">/g) || []).length, 3,
  "The NETWORK model must retain exactly three thematic cards");

const panelStart = network.indexOf('<div class="network-entry-panel reveal"');
const panelEnd = network.indexOf("</div>", network.indexOf('<a class="network-entry-action"', panelStart));
assert.ok(panelStart >= 0 && panelEnd > panelStart, "The strategic entry panel must follow the conceptual network cards");
const panel = network.slice(panelStart, network.indexOf("</div>", panelEnd + 6) > panelEnd ? network.indexOf("</div>", panelEnd + 6) : network.length);
for (const phrase of [
  "Bring a concrete connection into focus.",
  "Share a project, territory, capability or introduction",
  "NO EXISTING PARTNERSHIP, REPRESENTATION OR ENDORSEMENT IS IMPLIED.",
  "PROPOSE A CONNECTION"
]) assert.ok(panel.includes(phrase), "The strategic entry panel must include: " + phrase);

const action = panel.match(/<a class="network-entry-action"([\s\S]*?)>([\s\S]*?)<\/a>/);
assert.ok(action, "The strategic entry action must be a real link");
for (const attribute of [
  'href="mailto:strategy@vilanovagroup.site?',
  'data-subject-en="',
  'data-subject-es="',
  'data-body-en="',
  'data-body-es="'
]) assert.ok(action[1].includes(attribute), "The strategic entry link must include " + attribute);

for (const [en, es] of [
  ["STRATEGIC EXCHANGE / OPEN INVITATION", "INTERCAMBIO ESTRATÉGICO / INVITACIÓN ABIERTA"],
  ["Bring a concrete connection into focus.", "Dale forma a una conexión concreta."],
  ["Share a project, territory, capability or introduction you believe could create mutual value. Include context and your role; any potential relationship remains subject to independent review and agreement.", "Compartí un proyecto, territorio, capacidad o presentación que consideres capaz de generar valor mutuo. Incluí el contexto y tu rol; cualquier vínculo potencial queda sujeto a revisión y acuerdo independiente."],
  ["CONCEPTUAL NETWORK / NO EXISTING PARTNERSHIP, REPRESENTATION OR ENDORSEMENT IS IMPLIED.", "RED CONCEPTUAL / NO IMPLICA ALIANZAS, REPRESENTACIONES NI RESPALDOS EXISTENTES."],
  ["PROPOSE A CONNECTION ↗", "PROPONER UNA CONEXIÓN ↗"]
]) {
  assert.ok(page.includes(JSON.stringify(en) + ":" + JSON.stringify(es)),
    "The NETWORK entry panel must have a Spanish translation for: " + en);
}

assert.ok(page.includes("const networkEntryAction=document.querySelector('.network-entry-action')") &&
  page.includes("encodeURIComponent(subject)") &&
  page.includes("encodeURIComponent(body)"),
  "The mailto subject and body must follow the selected language");
assert.deepEqual(
  [...new Set([...page.matchAll(/mailto:([^"'?]+)/g)].map(([, address]) => address))],
  ["strategy@vilanovagroup.site"],
  "The NETWORK route must use only the approved strategy email"
);

assert.ok(!/APOCALIPSIS 9:6|scripture-marquee|scripture-marquee-style/i.test(page),
  "The NETWORK route must not reintroduce the sensational scripture treatment");
assert.ok(page.includes('<div class="ticker network-signal-strip"><span>OBSERVE / QUESTION / CONNECT / BUILD / EVOLVE / OBSERVE / QUESTION / CONNECT / BUILD / EVOLVE /</span></div>'),
  "The NETWORK signal strip must use the restrained static editorial line");
assert.ok(page.includes('"OBSERVE / QUESTION / CONNECT / BUILD / EVOLVE / OBSERVE / QUESTION / CONNECT / BUILD / EVOLVE /":"OBSERVAR / PREGUNTAR / CONECTAR / CONSTRUIR / EVOLUCIONAR / OBSERVAR / PREGUNTAR / CONECTAR / CONSTRUIR / EVOLUCIONAR /"'),
  "The static signal strip must switch between English and Spanish");

for (const required of [
  ".network-entry-panel", ".network-entry-panel::before", ".network-entry-action",
  ".network-entry-action:focus-visible", "@media (max-width: 900px)",
  "@media (max-width: 560px)", "@media (prefers-reduced-motion: reduce)",
  "@media (forced-colors: active)", ".ticker.network-signal-strip span",
  "animation: none !important"
]) assert.ok(css.includes(required), "NETWORK styling must include " + required);

assert.ok(!css.includes(".network-entry-action::after"), "The CTA must not duplicate its directional arrow with a pseudo-element");
assert.ok(!/id="contact"|href="#contact"/i.test(page), "The NETWORK page must not add a CONTACT section");
const footer = page.match(/<footer>([\s\S]*?)<\/footer>/i);
assert.ok(footer && /^\s*<a href="mailto:strategy@vilanovagroup\.site">STRATEGY@VILANOVAGROUP\.SITE<\/a>\s*$/i.test(footer[1]),
  "The footer must contain only the approved strategy email");

console.log("NETWORK ENTRY TESTS PASSED — bilingual strategic CTA, language-aware mailto, conceptual-network disclaimer, restrained signal strip, responsive layout, keyboard focus, reduced motion and forced-colors support.");
