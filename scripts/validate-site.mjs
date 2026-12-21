import assert from "node:assert/strict";
import { existsSync, readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const htmlPath = resolve(root, "index.html");
assert.ok(existsSync(htmlPath), "index.html must exist");
const html = readFileSync(htmlPath, "utf8");
const spaceGroteskFont = "family=Space+Grotesk:wght@400;500;600;700";
const gstaticPreconnect = '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>';
assert.ok(html.includes(spaceGroteskFont) && html.includes(gstaticPreconnect), "The homepage must load its declared Space Grotesk family with a font-file preconnect");
const editorialTypographyRoot = ":root{--sans:'Space Grotesk',sans-serif;--mono:'DM Mono',monospace;--display:'VT323',monospace}";
function assertEditorialTypography(page, label) {
  const block = page.match(/<style id="vilanova-terminal-typography">([\s\S]*?)<\/style>/i);
  assert.ok(block, label + " must declare its editorial typography system");
  assert.ok(block[1].includes(editorialTypographyRoot), label + " must use Space Grotesk for prose, DM Mono for technical labels and VT323 only for display headings");
  assert.ok(block[1].includes("body,button,input,textarea,select{font-family:var(--sans)}"), label + " body copy and form controls must use the readable sans-serif family");
  assert.ok(block[1].includes("font-family:var(--mono)") && block[1].includes("font-family:var(--display)"), label + " must preserve distinct metadata and display type roles");
}
assertEditorialTypography(html, "The homepage");
const promptIntroTypography = html.match(/\.fabric-position-intro p\{([^}]*)\}/);
assert.ok(promptIntroTypography && promptIntroTypography[1].includes("font:clamp(15px,1.35vw,18px)/1.75 var(--sans)"), "The prompt-builder introduction must use the readable editorial text family");
assert.ok(html.includes('<details class="fabric-result" id="fabric-result" data-state="empty">') &&
  html.includes('<span id="fabric-status" aria-live="polite" aria-atomic="true" data-state="idle">'),
  "AI FABRIC must expose an explicit, accessible initial result and status state");
assert.ok(html.includes("fabricHasGenerated=true") && html.includes("fabricResult.open=true") &&
  html.includes("fabricStatus.dataset.state=key") && html.includes("fabricResult.dataset.state=resultState"),
  "AI FABRIC must open completed output and distinguish generated results from stale input");

const structuralHtml = html.replace(/<script\b[\s\S]*?<\/script>/gi, "");
const auditScript = readFileSync(resolve(root, "scripts/audit-influencer-freshness.mjs"), "utf8");
const auditTests = readFileSync(resolve(root, "scripts/test-influencer-freshness.mjs"), "utf8");
const reviewDocs = readFileSync(resolve(root, "docs/PROFILE-REVIEW-CADENCE.md"), "utf8");
const workflow = readFileSync(resolve(root, ".github/workflows/site-validation.yml"), "utf8");
const commercialBuilder = readFileSync(resolve(root, "scripts/build-commercial-intelligence.mjs"), "utf8");
const commercialTests = readFileSync(resolve(root, "scripts/test-commercial-intelligence.mjs"), "utf8");
const commercialDocs = readFileSync(resolve(root, "docs/COMMERCIAL-INTELLIGENCE-REPORT.md"), "utf8");
const providerRegistryPath = resolve(root, "data/provider-capabilities.json");
const providerValidatorPath = resolve(root, "scripts/validate-provider-registry.mjs");
const providerTestsPath = resolve(root, "scripts/test-provider-registry.mjs");
const providerDocsPath = resolve(root, "docs/DATA-PROVIDER-READINESS.md");
const providerRegistry = JSON.parse(readFileSync(providerRegistryPath, "utf8"));
const providerValidatorSource = readFileSync(providerValidatorPath, "utf8");
const providerTestsSource = readFileSync(providerTestsPath, "utf8");
const providerDocs = readFileSync(providerDocsPath, "utf8");
const siteContentHasReviewExport = auditScript.includes("exportReviewQueueCsv") &&
  auditTests.includes("Formula-like") && reviewDocs.includes("--csv > influencer-review-queue.csv") &&
  workflow.includes("actions/upload-artifact@v4");

const expectedSections = ["ecosystem", "ventures", "intelligence", "network", "ai-solutions"];
const expectedNav = ["THE ECOSYSTEM", "VENTURES", "VILANOVA AI MEDIA", "VILANOVA AI SOLUTIONS", "NETWORK", "VILANOVA ID®", "FORMACIÓN 2027"];
const expectedNavHrefs = ["/ecosistema/", "/ventures/", "/vilanova-ai-media/", "#ai-solutions", "/network/", "/id/", "/formacion/"];

assert.match(html, /<html\s+lang="en"/i, "The document must be English");
assert.ok(html.includes('class="hero-opportunity-link" href="#ecosystem"') && html.includes('"EXPLORE OPPORTUNITIES ↗":"EXPLORAR OPORTUNIDADES ↗"'), "The homepage hero must expose a bilingual route into the opportunity section");
assert.ok(html.includes('class="hero-bottom-copy"') && html.includes('id="hero-opportunity-hierarchy"'), "The hero opportunity action must retain its responsive editorial hierarchy");
const navMatch = html.match(/<nav\b[^>]*aria-label="Primary navigation"[^>]*>([\s\S]*?)<\/nav>/i);
assert.ok(navMatch, "Primary navigation must exist");
const navLinks = [...navMatch[1].matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)]
  .map(([, href, label]) => ({ href, label: label.replace(/<[^>]*>/g, "").trim() }));
assert.deepEqual(navLinks.map(x => x.label), expectedNav, "Primary navigation labels and order must match the approved architecture");
assert.deepEqual(navLinks.map(x => x.href), expectedNavHrefs, "Primary navigation must include the five sections and VILANOVA ID");
const vilanovaIdPath = resolve(root, "id/index.html");
assert.ok(existsSync(vilanovaIdPath), "VILANOVA ID registration portal must exist");
const vilanovaIdPage = readFileSync(vilanovaIdPath, "utf8");
for (const required of ['id="register-form"', 'id="login-form"', 'id="profile-form"', 'id="recovery-form"', 'vilanova_id_profiles', 'emailRedirectTo']) {
  assert.ok(vilanovaIdPage.includes(required), "VILANOVA ID must include " + required);
}
const trainingPagePath = resolve(root, "formacion/index.html");
assert.ok(existsSync(trainingPagePath), "The 2027 training page must exist");
const trainingPage = readFileSync(trainingPagePath, "utf8");
for (const required of [
  'lang="es-AR"',
  "9 DE ENERO DE 2027",
  "13 DE FEBRERO DE 2027",
  "Transformación IA para Profesionales y Empresas",
  "Comunicación Estratégica e IA",
  "Virtual por Zoom",
  "20 participantes por taller",
  "Beca del 100%",
  "Lic. Erica Acosta",
  "Leandro A. Cuellar",
  "https://wa.me/5491162904196"
]) {
  assert.ok(trainingPage.includes(required), "The 2027 training page must include " + required);
}
assert.ok(html.includes('href="/formacion/">FORMACIÓN 2027</a>'),
  "The homepage must link to the 2027 training page");
const trainingSitemap = readFileSync(resolve(root, "sitemap.xml"), "utf8");
assert.ok(trainingSitemap.includes("https://vilanovagroup.site/formacion/"), "The sitemap must include the 2027 training page");

assert.ok(html.includes("02 / VENTURES") && !html.includes("02 / RESULTS"),
  "The homepage must use the approved VENTURES section label");

const sectionIds = [...structuralHtml.matchAll(/<section\b[^>]*\bid="([^"]+)"/gi)].map(([, id]) => id).filter(id => id !== "hidden-transmission"); // Nested hidden media panel, not a primary homepage section.
assert.deepEqual(sectionIds, expectedSections, "The page must contain exactly the five approved primary sections");
assert.ok(!/id="contact"/i.test(html), "A CONTACT section must not return");
assert.ok(!/href="#contact"/i.test(html), "A CONTACT navigation or content link must not return");

const ids = [...structuralHtml.matchAll(/\bid="([^"]+)"/g)].map(([, id]) => id);
const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
assert.deepEqual([...new Set(duplicateIds)], [], "HTML IDs must be unique");
const idSet = new Set(ids);
for (const [, target] of structuralHtml.matchAll(/href="#([^"]+)"/g)) {
  assert.ok(idSet.has(target), "Internal link target #" + target + " must exist");
}

const mailto = [...new Set([...html.matchAll(/mailto:([^"'?]+)/g)].map(([, address]) => address))];
assert.deepEqual(mailto, ["strategy@vilanovagroup.site"], "The only contact channel must be the approved strategy email");
const footerMatch = html.match(/<footer>([\s\S]*?)<\/footer>/i);
assert.ok(footerMatch, "A footer must exist");
assert.match(footerMatch[1], /^\s*<a href="mailto:strategy@vilanovagroup\.site">STRATEGY@VILANOVAGROUP\.SITE<\/a>\s*$/i,
  "The footer must contain only the strategy email link");
assert.ok(html.includes("VILANOVA AI MAP"), "The VILANOVA AI MAP brand must appear in the main page");
assert.ok(html.includes('href="/mapa-ia/"'), "The main page must link to the approved VILANOVA AI MAP route");
assert.ok(html.includes('class="ticker home-signal-ticker"'), "The homepage must use the restrained institutional signal strip");
assert.ok(html.includes("Radar para") && html.includes("Vilanova Province Lab"), "The current homepage must present the new AI radar product language");
assert.ok(html.includes("SIGNAL LOST / 2040") && html.includes("SEÑAL PERDIDA / 2040"), "The marquee status must display the bilingual lost-signal state");
assert.ok(!html.includes("Apocalyptic technology signal"), "The replaced apocalyptic technology section must not be advertised as an active product");
assert.ok(!/APOCALIPSIS 9:6|APOCALYPSE SIGNAL|scripture-marquee|errorBlink|class="error-code"/i.test(html), "Apocalyptic and blinking error treatments must not return to the homepage");
assert.ok(!html.includes("APOCALIPSIS VERSION TECH"), "The replaced frontier-news edition line must not return");
const riskGridStart = html.indexOf('<div class="risk-news-grid">');
const riskGridEnd = html.indexOf('<div class="risk-watch-foot">', riskGridStart);
assert.ok(riskGridStart >= 0 && riskGridEnd > riskGridStart, "The VILANOVA AI SOLUTIONS product grid must exist");
const riskGrid = html.slice(riskGridStart, riskGridEnd);
for (const product of ["Influence Radar AI","Vilanova Province Lab","Radar AI for Culture Business"]) {
  assert.ok(riskGrid.includes(product), "The product grid must include " + product);
}
assert.ok(riskGrid.includes("Comunicadores Libres") && riskGrid.includes("https://libres.sbs"), "The product copy must identify Comunicadores Libres and its public site");
assert.ok(riskGrid.includes("not connected") || riskGrid.includes("no conectadas"), "Unconnected social platforms must be clearly disclosed");
assert.ok(riskGrid.includes("positive") || riskGrid.includes("positiva"), "Province Lab copy must disclose the approximate media tone dimension");
assert.ok(html.includes("https://wa.me/5491130538404") && html.includes("Poliqa"), "Poliqa must include the approved WhatsApp consultation link");
assert.ok(html.includes('href="/docs/VILANOVA-PROVINCE-LAB.md"') && html.includes('href="/docs/RADAR-AI-CULTURE-BUSINESS.md"'),
  "The new radar products must link to their scope and methodology documents");
assert.ok(html.includes(".home-signal-ticker>span{display:flex") && html.includes("@media(forced-colors:active)"), "The signal strip must retain responsive and forced-colors styling");
assert.match(html, /name="description" content="[^"]*VILANOVA AI SOLUTIONS/i, "Main SEO description must identify VILANOVA AI SOLUTIONS and its radar portfolio");
assert.match(html, /property="og:title" content="[^"]*VILANOVA AI SOLUTIONS/i, "Open Graph title must identify VILANOVA AI SOLUTIONS");
assert.match(html, /name="twitter:title" content="[^"]*VILANOVA AI SOLUTIONS/i, "Twitter title must identify VILANOVA AI SOLUTIONS");
assert.ok(html.includes('meta[property="og:description"]') && html.includes('meta[name="twitter:description"]'),
  "Language switching must update social descriptions");
const organizationJson = html.match(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/i);
assert.ok(organizationJson, "Organization structured data must exist");
const organizationData = JSON.parse(organizationJson[1]);
assert.equal(organizationData.employee.name, "Erica M. Acosta", "Structured data must use Erica's full approved name");
assert.equal(organizationData.employee.jobTitle, "General Coordinator", "Structured data must identify the General Coordinator role");
assert.equal(organizationData.areaServed.name, "Provincia de Buenos Aires, Argentina", "Structured data must state the supported geographic area");
assert.equal(organizationData.subjectOf.url, "https://vilanovagroup.site/mapa-ia/", "Structured data must point to the approved VILANOVA AI MAP route");
const mapPagePath = resolve(root, "mapa-ia/index.html");
assert.ok(existsSync(mapPagePath), "The /mapa-ia/ route must resolve to a GitHub Pages index file");
const mapPage = readFileSync(mapPagePath, "utf8");
assert.ok(mapPage.includes(spaceGroteskFont) && mapPage.includes(gstaticPreconnect), "VILANOVA AI MAP must load Space Grotesk with a font-file preconnect");
assert.ok(mapPage.includes("--sans:'Space Grotesk',sans-serif") && mapPage.includes("--mono:'DM Mono',monospace") && mapPage.includes("font-family:var(--sans)"), "VILANOVA AI MAP must preserve the shared readable sans-serif and technical metadata hierarchy");
assert.match(mapPage, /<html lang="en"/i, "The VILANOVA AI MAP page must declare its initial language");
assert.ok(mapPage.includes("VILANOVA AI MAP"), "The map route must preserve the exact brand name");
assert.ok(mapPage.includes('rel="canonical" href="https://vilanovagroup.site/mapa-ia/"'), "The map route must declare its canonical URL");
assert.ok(mapPage.includes("does not currently display a live cadastral map") && mapPage.includes("NO LIVE PARCEL FEED"),
  "The map route must disclose that live cadastral data is not connected");
assert.ok(mapPage.includes("aria-pressed") && mapPage.includes("prefers-reduced-motion:reduce") && mapPage.includes("focus-visible"),
  "The map route must preserve keyboard focus, language-state and reduced-motion accessibility");
assert.ok(mapPage.includes("@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto!important}*,*:before,*:after{animation:none!important;transition:none!important}}"),
  "VILANOVA AI MAP must disable continuous animation for reduced-motion users");
assert.ok(mapPage.includes('id="yellow-native-pointer"') && mapPage.includes("body{cursor:url('/assets/yellow-pointer.svg') 3 2,auto!important}"), "The VILANOVA AI MAP route must use the standard yellow arrow cursor");

const pathwayStart = mapPage.indexOf('<section class="research-pathway" aria-labelledby="pathway-heading">');
const pathwayEnd = mapPage.indexOf("</section>", pathwayStart);
const pathwaySection = pathwayStart >= 0 && pathwayEnd > pathwayStart
  ? mapPage.slice(pathwayStart, pathwayEnd + "</section>".length)
  : "";
assert.ok(pathwaySection.includes('<ol class="research-pathway-grid">') && pathwaySection.includes('aria-labelledby="pathway-heading"'),
  "VILANOVA AI MAP must present its research pathway as a labelled semantic section and ordered list");
assert.equal((pathwaySection.match(/class="research-step"/g) || []).length, 3,
  "The research pathway must contain exactly three clearly separated stages");
const pathwayCopyKeys = ["pathway-label","pathway-heading","pathway-intro","pathway-step1-label","pathway-step1-title","pathway-step1-copy","pathway-step2-label","pathway-step2-title","pathway-step2-copy","pathway-step3-label","pathway-step3-title","pathway-step3-copy","pathway-note"];
for (const key of pathwayCopyKeys) {
  assert.ok(pathwaySection.includes('data-copy="' + key + '"'), "The bilingual research pathway must expose the " + key + " translation key");
}
for (const phrase of [
  "From first signal to professional review.",
  "De la primera señal a la revisión profesional.",
  "These stages describe questions to address; they are not automated outputs from the current page.",
  "Estas etapas describen preguntas a resolver; no son resultados automatizados de la página actual.",
  "VILANOVA AI MAP DOES NOT CURRENTLY AUTOMATE THESE CHECKS",
  "VILANOVA AI MAP NO AUTOMATIZA ACTUALMENTE ESTAS VERIFICACIONES"
]) {
  assert.ok(mapPage.includes(phrase), "The research pathway must retain accurate bilingual scope language: " + phrase);
}
assert.ok(mapPage.includes(".research-pathway-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))") &&
  mapPage.includes("@media(max-width:900px){.research-pathway-grid{grid-template-columns:1fr}") &&
  mapPage.includes("@media(forced-colors:active){.research-pathway-grid"),
  "The research pathway must preserve its desktop, mobile and forced-colors layouts");
const evidenceStart = mapPage.indexOf('<section class="evidence-status" aria-labelledby="evidence-status-heading">');
const evidenceEnd = mapPage.indexOf("</section>", evidenceStart);
const evidenceSection = evidenceStart >= 0 && evidenceEnd > evidenceStart
  ? mapPage.slice(evidenceStart, evidenceEnd + "</section>".length)
  : "";
assert.ok(evidenceSection.includes('<ol class="evidence-status-grid">') && evidenceSection.includes('aria-labelledby="evidence-status-heading"'),
  "VILANOVA AI MAP must present evidence states as a labelled semantic section and ordered list");
assert.equal((evidenceSection.match(/class="evidence-status-card"/g) || []).length, 3,
  "The evidence model must contain exactly three states");
const evidenceCopyKeys = ["evidence-label","evidence-heading","evidence-intro","evidence-identified-label","evidence-identified-title","evidence-identified-copy","evidence-research-label","evidence-research-title","evidence-research-copy","evidence-reviewed-label","evidence-reviewed-title","evidence-reviewed-copy","evidence-note"];
for (const key of evidenceCopyKeys) {
  assert.ok(evidenceSection.includes('data-copy="' + key + '"'), "The bilingual evidence model must expose the " + key + " translation key");
}
for (const phrase of [
  "A proposed labeling standard for future opportunity records.",
  "Un estándar de etiquetado propuesto para futuros registros de oportunidades.",
  "Identification does not confirm title, ownership or feasibility.",
  "La identificación no confirma titularidad, dominio ni factibilidad.",
  "Use this state only when a qualified independent professional has documented the review scope",
  "Este estado solo corresponde cuando un profesional independiente y calificado documentó el alcance",
  "NO LIVE PROPERTY RECORDS OR PROFESSIONAL REVIEW DATA ARE CURRENTLY CONNECTED",
  "NO TIENE CONECTADOS REGISTROS INMOBILIARIOS EN VIVO NI DATOS DE REVISIONES PROFESIONALES"
]) {
  assert.ok(mapPage.includes(phrase), "The evidence model must retain accurate bilingual scope language: " + phrase);
}
assert.ok(mapPage.includes(".evidence-status-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))") &&
  mapPage.includes("@media(max-width:900px){.evidence-status-grid{grid-template-columns:1fr}") &&
  mapPage.includes("@media(forced-colors:active){.evidence-status-grid"),
  "The evidence model must preserve its desktop, mobile and forced-colors layouts");
const sectionRoutes = [
  { path: "ecosistema/index.html", url: "https://vilanovagroup.site/ecosistema/", href: "/ecosistema/", label: "THE ECOSYSTEM", heroTitle: "THE ECOSYSTEM", heroTitleEs: "EL ECOSISTEMA", heroEyebrow: "SYSTEM ARCHITECTURE / EST. BY LEANDRO A. CUELLAR", heroEyebrowEs: "ARQUITECTURA DEL SISTEMA / FUNDADO POR LEANDRO A. CUELLAR", heroIntro: "We connect ideas, ventures, intelligence and people to shape what comes next. A system in constant evolution.", heroIntroEs: "Conectamos ideas, iniciativas, inteligencia y personas para dar forma a lo que viene. Un sistema en constante evolución.", heroVisual: "specimen-plate.svg" },
  { path: "ventures/index.html", url: "https://vilanovagroup.site/ventures/", href: "/ventures/", label: "VENTURES", heroTitle: "VENTURES", heroTitleEs: "INICIATIVAS", heroEyebrow: "SELECTED INITIATIVES / CULTURE · MEDIA · EDUCATION", heroEyebrowEs: "INICIATIVAS SELECCIONADAS / CULTURA · MEDIOS · EDUCACIÓN", heroIntro: "A portfolio of initiatives and institutional projects across culture, media, civic work, education and brand identity.", heroIntroEs: "Un portafolio de iniciativas y proyectos institucionales en cultura, medios, acción ciudadana, educación e identidad de marca.", heroVisual: "ventures-assembly.svg" },
  { path: "vilanova-ai-media/index.html", url: "https://vilanovagroup.site/vilanova-ai-media/", href: "/vilanova-ai-media/", label: "VILANOVA AI MEDIA", heroTitle: "SIGNALS", heroTitleEs: "SEÑALES", heroEyebrow: "MEDIA RESEARCH / GROUPS · FORMATS · SIGNALS", heroEyebrowEs: "INVESTIGACIÓN DE MEDIOS / GRUPOS · FORMATOS · SEÑALES", heroIntro: "An editorial research space for technology, media signals and influence.", heroIntroEs: "Un espacio editorial de investigación sobre tecnología, señales de medios e influencia.", heroVisual: "media-signal.svg" },
  { path: "network/index.html", url: "https://vilanovagroup.site/network/", href: "/network/", label: "NETWORK", heroTitle: "NETWORK", heroTitleEs: "RED", heroEyebrow: "RELATIONSHIP INFRASTRUCTURE / EXCHANGE · CONNECTION · EXPANSION", heroEyebrowEs: "INFRAESTRUCTURA DE RELACIONES / INTERCAMBIO · CONEXIÓN · EXPANSIÓN", heroIntro: "A thematic view of exchange, connection and expansion across people, ideas and initiatives within VILANOVA GROUP.", heroIntroEs: "Una mirada temática al intercambio, la conexión y la expansión entre personas, ideas e iniciativas de VILANOVA GROUP.", heroVisual: "network-bridge.svg" }
];
assert.equal(new Set(sectionRoutes.map(route => route.heroVisual)).size, sectionRoutes.length,
  "Every primary section must have a distinct original hero plate");
for (const route of sectionRoutes) {
  const pagePath = resolve(root, route.path);
  assert.ok(existsSync(pagePath), "Every primary section must have a GitHub Pages index file: " + route.path);
  const page = readFileSync(pagePath, "utf8");
  assert.ok(page.includes(spaceGroteskFont) && page.includes(gstaticPreconnect), "Each primary section must load Space Grotesk with a font-file preconnect: " + route.path);
  assertEditorialTypography(page, route.path);
  assert.ok(page.includes(`<link rel="canonical" href="${route.url}">`), "Each section must declare its own canonical URL: " + route.path);
  assert.ok(page.includes(`<meta property="og:url" content="${route.url}">`), "Each section Open Graph URL must match its canonical URL: " + route.path);
  assert.match(page, /name="description" content="[^"]*VILANOVA AI MAP/i, "Each section SEO description must preserve VILANOVA AI MAP: " + route.path);
  assert.match(page, /property="og:title" content="[^"]*VILANOVA AI MAP/i, "Each section Open Graph title must preserve VILANOVA AI MAP: " + route.path);
  assert.ok(page.includes("const pageMeta="), "Each section must retain bilingual page-specific metadata: " + route.path);
  assert.ok(page.includes("02 / VENTURES") && !page.includes("02 / RESULTS"),
    "The approved VENTURES section label must remain consistent on " + route.path);
  const navStart = page.indexOf("<nav");
  const navEnd = page.indexOf("</nav>", navStart);
  const pageNav = navStart >= 0 && navEnd >= 0 ? page.slice(navStart, navEnd + 6) : "";
  assert.ok(pageNav, "Each section must expose primary navigation: " + route.path);
  assert.ok(pageNav.includes(`<a href="${route.href}" aria-current="page">`), "The current section must be identified in navigation: " + route.path);
  assert.ok(pageNav.includes(`>${route.label}</a>`), "The primary navigation must use the approved English section label: " + route.path);
  const translationsStart = page.indexOf("const translations=");
  const translationsEnd = page.indexOf("const original=new Map();", translationsStart);
  const translations = translationsStart >= 0 && translationsEnd > translationsStart ? page.slice(translationsStart, translationsEnd) : "";
  for (const [english, spanish] of [[route.heroTitle, route.heroTitleEs], [route.heroEyebrow, route.heroEyebrowEs], [route.heroIntro, route.heroIntroEs], ["THE ECOSYSTEM", "EL ECOSISTEMA"], ["VENTURES", "INICIATIVAS"], ["NETWORK", "RED"], ["← HOME / THE ECOSYSTEM", "← INICIO / EL ECOSISTEMA"]]) {
    assert.ok(translations.includes(JSON.stringify(english) + ":" + JSON.stringify(spanish)), "The section must translate its hero and navigation label: " + route.path + " / " + english);
  }
  assert.ok(page.includes(`<h1 class="home-title">${route.heroTitle}</h1>`), "Each section must have its own editorial hero heading: " + route.path);
  assert.ok(page.includes(`<div class="eyebrow">${route.heroEyebrow}</div>`), "Each section must have its own technical hero eyebrow: " + route.path);
  assert.ok(page.includes(`<div class="hero-bottom"><p>${route.heroIntro}</p>`), "Each section must have its own descriptive hero introduction: " + route.path);
  assert.ok(page.includes(`url('/assets/${route.heroVisual}')`), "Each section must use its assigned original hero plate: " + route.path);
  const heroPlatePath = resolve(root, "assets", route.heroVisual);
  assert.ok(existsSync(heroPlatePath), "The assigned hero plate must exist: " + route.heroVisual);
  const heroPlate = readFileSync(heroPlatePath, "utf8");
  assert.match(heroPlate, /<svg\b[\s\S]*<title\b[\s\S]*<desc\b/i,
    "Each original hero plate must be a self-contained, described SVG: " + route.heroVisual);
  assert.ok(page.includes('<a class="route-home" href="/">← HOME / THE ECOSYSTEM</a>'), "Each section must use the bilingual home breadcrumb: " + route.path);
  assert.ok(pageNav.includes('href="/#ai-solutions"'), "VILANOVA AI SOLUTIONS must link to its homepage anchor: " + route.path);
  assert.ok(page.includes('<div id="cursor" aria-hidden="true"><span>SCAN</span></div>') && page.includes('id="yellow-native-pointer"') && page.includes("body{cursor:url('/assets/yellow-pointer.svg') 3 2,auto!important}") && page.includes("#cursor{display:none!important}"), "Every primary section must use the standard yellow arrow cursor: " + route.path);
  assert.ok(!pageNav.includes("/vilanova-ai-solutions/"), "Navigation must not link to the removed standalone AI Solutions route: " + route.path);
}
const mediaMarkupPages = [{ path: "index.html", page: html }, ...sectionRoutes.map(route => ({
  path: route.path,
  page: readFileSync(resolve(root, route.path), "utf8")
}))];
for (const entry of mediaMarkupPages) {
  const mediaFigure = entry.page.match(/<figure class="intel-visual reveal">([\s\S]*?)<\/figure>/i);
  assert.ok(mediaFigure, "VILANOVA AI MEDIA must use a semantic figure on " + entry.path);
  assert.match(mediaFigure[1], /<img\b[^>]*src="\/assets\/signal-anatomy\.svg"[^>]*alt="[^"]+"/i,
    "The media signal plate must retain its descriptive image alternative text on " + entry.path);
  assert.match(mediaFigure[1], /<figcaption class="intel-caption">RESEARCH \/ TECHNOLOGY \/ INNOVATION — ARGENTINA’S MEDIA LANDSCAPE<\/figcaption>/i,
    "The media signal plate must have one semantic caption on " + entry.path);
  assert.equal((entry.page.match(/class="intel-caption"/g) || []).length, 1,
    "The media signal caption must not be duplicated on " + entry.path);
}
const editorialCss = readFileSync(resolve(root, "assets/editorial-instrument.css"), "utf8");
assert.ok(html.includes('<h2 id="solutions-heading">Signals.<br>Structure. Experiments.</h2>'),
  "VILANOVA AI SOLUTIONS must describe its modules without promising unlimited execution");
assert.ok(html.includes('<p class="solutions-deck reveal">Three experimental modules for structuring prompts, defining public-evidence standards and testing front-end code. Each module states its current scope; live feeds and external AI models are not implied when they are not connected.</p>'),
  "The AI Solutions introduction must state the three module types and disclose disconnected live feeds and external models");
assert.ok(html.includes('"Signals.":"Señales."') &&
  html.includes('"Structure. Experiments.":"Estructura. Experimentos."') &&
  html.includes('"Three experimental modules for structuring prompts, defining public-evidence standards and testing front-end code. Each module states its current scope; live feeds and external AI models are not implied when they are not connected.":"Tres módulos experimentales para estructurar prompts, definir criterios de evidencia pública y probar código front-end. Cada módulo informa su alcance actual; no se presume que haya flujos de datos en vivo ni modelos de IA externos conectados."'),
  "The AI Solutions heading and scope statement must remain bilingual");
assert.ok(!html.includes("Infinite execution.") && !html.includes("One sentence."),
  "The AI Solutions section must not reintroduce its previous overpromising headline");
assert.ok(editorialCss.includes("border-left: 2px solid rgba(141,43,58,.78);") &&
  editorialCss.includes("padding: 8px 0 8px 16px;") &&
  editorialCss.includes("font-size: clamp(15px, 4vw, 17px);"),
  "The AI Solutions introduction must retain its responsive editorial accent and mobile typography");

const opportunityPages = [
  { path: "index.html", page: html },
  { path: "ecosistema/index.html", page: readFileSync(resolve(root, "ecosistema/index.html"), "utf8") }
];
const opportunityPathTranslations = [
  ["REAL ESTATE / BUENOS AIRES PROVINCE", "INMOBILIARIO / PROVINCIA DE BUENOS AIRES"],
  ["From land and projects to a first conversation.", "Del terreno y el proyecto a una primera conversación."],
  ["Erica M. Acosta coordinates the initial connection between landowners and project holders and people seeking to invest, develop or partner. VILANOVA AI MAP is an evolving research initiative for early-stage location and opportunity context.", "Erica M. Acosta coordina la originación de oportunidades inmobiliarias y conecta a propietarios de terrenos y titulares de proyectos con personas interesadas en invertir, desarrollar o asociarse. VILANOVA AI MAP es una iniciativa de investigación en evolución para analizar el contexto territorial y las oportunidades en etapas iniciales."],
  ["Initial conversations do not replace technical, title or urban-planning due diligence.", "Las conversaciones iniciales no reemplazan la debida diligencia técnica, dominial ni urbanística."],
  ["EXPLORE VILANOVA AI MAP ↗", "EXPLORAR VILANOVA AI MAP ↗"],
  ["START A CONVERSATION ↗", "INICIAR UNA CONVERSACIÓN ↗"],
  ["DISCUSS THIS PATH ↗", "CONSULTAR ESTA OPCIÓN ↗"],
  ["THREE ENTRY POINTS", "TRES FORMAS DE INICIAR"],
  ["LAND / PROPERTY", "TERRENO / INMUEBLE"],
  ["An existing site or property to present.", "Un terreno o inmueble existente para presentar."],
  ["PROJECT / DEVELOPMENT", "PROYECTO / DESARROLLO"],
  ["A project or development concept to explore.", "Un proyecto o una idea de desarrollo para evaluar."],
  ["INVESTMENT / PARTNERSHIP", "INVERSIÓN / ASOCIACIÓN"],
  ["An interest in investing, developing or partnering.", "Interés en invertir, desarrollar o asociarse."],
  ["Use the closest category in your first message, with the approximate location and your intended role.", "En tu primer mensaje, indicá la categoría más cercana a tu situación, la ubicación aproximada y el rol que te interesa explorar."]
];

for (const entry of opportunityPages) {
  const actionStart = entry.page.indexOf('<div class="opportunity-actions">');
  const actionEnd = entry.page.indexOf("</div>", actionStart);
  assert.ok(actionStart >= 0 && actionEnd > actionStart,
    "The real-estate opportunity action panel must exist on " + entry.path);
  const actionMarkup = entry.page.slice(actionStart, actionEnd + 6);
  const actionHrefs = [...actionMarkup.matchAll(/<a\b[^>]*href="([^"]+)"/gi)].map(([, href]) => href);
  assert.equal(actionHrefs.length, 2, "The opportunity panel must expose exactly two clear next steps on " + entry.path);
  assert.equal(actionHrefs[0], "/mapa-ia/", "The research route must remain the secondary action on " + entry.path);
  assert.ok(actionHrefs[1].startsWith("mailto:strategy@vilanovagroup.site?subject="),
    "The primary conversation action must use the approved strategy email on " + entry.path);
  assert.ok(actionMarkup.includes("EXPLORE VILANOVA AI MAP") && actionMarkup.includes("START A CONVERSATION"),
    "The opportunity actions must retain their explicit labels on " + entry.path);
  assert.equal((entry.page.match(/class="opportunity-path"/g) || []).length, 3,
    "The opportunity intake must present exactly three supported entry paths on " + entry.path);
  const pathLinks = [...entry.page.matchAll(/<a\b(?=[^>]*class="opportunity-path")[^>]*>[\s\S]*?<\/a>/gi)];
  assert.equal(pathLinks.length, 3, "Each opportunity entry path must be an actionable email link on " + entry.path);
  const expectedPathSubjects = [
    ["Land or property — Vilanova Group", "Terreno o inmueble — Vilanova Group"],
    ["Project or development concept — Vilanova Group", "Proyecto o idea de desarrollo — Vilanova Group"],
    ["Investment or partnership interest — Vilanova Group", "Interés en inversión o asociación — Vilanova Group"]
  ];
  for (let index = 0; index < pathLinks.length; index++) {
    const markup = pathLinks[index][0];
    const openingTag = markup.match(/^<a\b[^>]*>/i)?.[0] || "";
    const [subjectEn, subjectEs] = expectedPathSubjects[index];
    assert.ok(openingTag.includes('href="mailto:strategy@vilanovagroup.site?subject=') &&
      openingTag.includes('data-subject-en="' + subjectEn + '"') &&
      openingTag.includes('data-subject-es="' + subjectEs + '"') &&
      openingTag.includes('data-body-en="') && openingTag.includes('data-body-es="'),
      "Each opportunity path must carry its own bilingual email subject and body on " + entry.path);
    assert.ok(markup.includes('class="opportunity-path-action" aria-hidden="true">DISCUSS THIS PATH ↗</span>'),
      "Each opportunity path must expose a visible, non-duplicative action label on " + entry.path);
  }
  assert.ok(entry.page.includes('class="opportunity-paths"') &&
    entry.page.includes('aria-labelledby="opportunity-paths-heading"'),
    "The entry paths must have a labelled semantic group on " + entry.path);
  for (const [source, target] of opportunityPathTranslations) {
    assert.ok(entry.page.includes(JSON.stringify(source) + ":" + JSON.stringify(target)),
      "The opportunity intake must translate into Spanish: " + source + " on " + entry.path);
  }
  assert.ok(actionMarkup.includes("data-subject-en=") && actionMarkup.includes("data-subject-es=") &&
    actionMarkup.includes("data-body-en=") && actionMarkup.includes("data-body-es="),
    "The conversation link must provide bilingual email templates on " + entry.path);
  assert.ok(entry.page.includes("document.querySelectorAll('a[data-subject-en]')") &&
    entry.page.includes("encodeURIComponent(subject)") && entry.page.includes("encodeURIComponent(body)"),
    "The language switch must update the prefilled conversation email on " + entry.path);
}
assert.ok(editorialCss.includes("#ecosystem .opportunity-actions a::before") &&
  editorialCss.includes('#ecosystem .opportunity-actions a:last-child::before') &&
  editorialCss.includes('content: "01"') && editorialCss.includes('content: "02"'),
  "The opportunity action rail must distinguish the primary conversation step from the map research route");
assert.ok(editorialCss.includes("@media (max-width: 900px)") &&
  editorialCss.includes("@media (max-width: 760px)") &&
  editorialCss.includes("@media (max-width: 560px)"),
  "The opportunity action rail must adapt across tablet and mobile breakpoints");
assert.ok(editorialCss.includes("#ecosystem .opportunity-actions a:focus-visible") &&
  editorialCss.includes("@media (prefers-reduced-motion: reduce)") &&
  editorialCss.includes("@media (forced-colors: active)"),
  "The opportunity action rail must preserve keyboard focus, reduced-motion and forced-colors accessibility");
assert.ok(editorialCss.includes("#ecosystem .opportunity-path-grid") &&
  editorialCss.includes("grid-template-columns: repeat(3, minmax(0, 1fr))") &&
  editorialCss.includes("#ecosystem .opportunity-path-note") &&
  editorialCss.includes("@media (max-width: 560px)") &&
  editorialCss.includes("@media (forced-colors: active)"),
  "The real-estate entry paths must retain their responsive and high-contrast presentation");
assert.ok(editorialCss.includes("#ecosystem a.opportunity-path:focus-visible") &&
  editorialCss.includes("#ecosystem .opportunity-path-action") &&
  editorialCss.includes("@media (prefers-reduced-motion: reduce)") &&
  editorialCss.includes("@media (forced-colors: active)"),
  "The category-specific opportunity links must preserve keyboard focus, reduced-motion and forced-colors accessibility");

const paletteAuditPages = [
  { path: "index.html", page: html },
  ...sectionRoutes.map(route => ({ path: route.path, page: readFileSync(resolve(root, route.path), "utf8") })),
  { path: "mapa-ia/index.html", page: mapPage }
];
// #10100f is a neutral charcoal used for legible text and input surfaces, not a retired lime/olive accent.
const legacyPalettePattern = /#(?:c8ff36|d4ff3f|20221a|10110f|11110f|0a0b09|0a0a09|283020|10120d|090a08|11130f|12150d|0b0c0b|6b7651|899b38|42473a|343832|92948a|77796f|11150d|758d13|8cae20)(?:[0-9a-f]{2})?/i;
for (const entry of paletteAuditPages) {
  const activeMarkup = entry.page.replace(/<script\b[\s\S]*?<\/script>/gi, "");
  assert.ok(!legacyPalettePattern.test(activeMarkup), "Legacy lime/olive palette must not return in active markup on " + entry.path);
}
const originalVisualAssets = [
  "assets/specimen-plate.svg",
  "assets/experimental-rig.svg",
  "assets/signal-anatomy.svg",
  "assets/network-topology.svg"
];
for (const assetPath of originalVisualAssets) {
  const assetSource = readFileSync(resolve(root, assetPath), "utf8");
  assert.ok(!legacyPalettePattern.test(assetSource), "Original visual assets must follow the burgundy palette: " + assetPath);
  assert.ok(assetSource.includes("#d2a0a4"), "Original visual assets must use the shared burgundy highlight: " + assetPath);
}
for (const entry of paletteAuditPages.slice(0, 5)) {
  assert.ok(entry.page.includes("--signal:#8d2b3a"), "Primary pages must declare the burgundy signal token on " + entry.path);
}
assert.ok(mapPage.includes("--acid:#b77b85"), "VILANOVA AI MAP must use an accessible burgundy accent");
assert.ok(mapPage.includes("outline:2px solid #d2a0a4"), "VILANOVA AI MAP keyboard focus must use a visible high-contrast accent");
assert.ok(editorialCss.includes("outline-color: #d2a0a4"), "Shared pages must retain a high-contrast keyboard focus indicator");
assert.ok(editorialCss.includes(".intel-visual .intel-caption") &&
  editorialCss.includes("@media (prefers-reduced-motion: reduce)") &&
  editorialCss.includes(".intel .media-marquee b"),
  "The shared editorial system must style the media caption, reduce image motion and use the burgundy signal palette");
assert.match(editorialCss, /\.results-grid\s*>\s*\.result-card:first-child\s*\{[\s\S]*?grid-column:\s*1\s*\/\s*-1;/,
  "The lead RESULTS initiative must receive a full-width editorial treatment");
assert.match(editorialCss, /@media\s*\(max-width:\s*760px\)[\s\S]*?\.results-grid\s*>\s*\.result-card:first-child[\s\S]*?grid-template-areas:\s*"meta"\s*"title"\s*"copy"\s*"action"/,
  "The lead RESULTS treatment must reflow into a single-column mobile layout");
assert.match(editorialCss, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*?\.results-grid\s*>\s*\.result-card:not\(:first-child\)[\s\S]*?transition:\s*none/,
  "RESULTS card motion must respect reduced-motion preferences");
assert.match(editorialCss, /@media\s*\(forced-colors:\s*active\)[\s\S]*?\.results-grid\s*>\s*\.result-card:first-child/,
  "The lead RESULTS treatment must retain a forced-colors fallback");
assert.ok(editorialCss.includes("RESULTS — archival instrumentation for supporting initiatives") &&
  editorialCss.includes(".results-grid > .result-card:not(:first-child)::after"),
  "Supporting VENTURES cards must carry the restrained archival corner instrumentation");
assert.ok(editorialCss.includes(":focus-within") &&
  editorialCss.includes("prefers-reduced-motion: reduce") &&
  editorialCss.includes("forced-colors: active"),
  "Supporting VENTURES cards must preserve keyboard, reduced-motion and forced-colors states");
const venturesRoutePage = readFileSync(resolve(root, "ventures/index.html"), "utf8");
const venturesSignalMarkup = venturesRoutePage.match(/<div class="ticker ventures-signal-strip" aria-hidden="true">([\s\S]*?)<\/div>/i);
assert.ok(venturesSignalMarkup && venturesSignalMarkup[1].includes("OBSERVE / QUESTION / CONNECT / BUILD / EVOLVE"),
  "VENTURES must use a restrained, non-sensational field-note strip");
assert.ok(!/scripture-marquee|APOCALIPSIS 9:6|Y en aquellos días/i.test(venturesRoutePage),
  "The dedicated VENTURES route must not use death imagery or sensationalist scripture in its visual ticker");
assert.ok(venturesRoutePage.includes('"OBSERVE / QUESTION / CONNECT / BUILD / EVOLVE":"OBSERVAR / PREGUNTAR / CONECTAR / CONSTRUIR / EVOLUCIONAR"'),
  "The VENTURES field-note strip must translate with the selected language");
const venturesStripCssStart = editorialCss.indexOf("/* VENTURES — restrained field-note strip; static by design. */");
assert.ok(venturesStripCssStart >= 0, "VENTURES must use the shared editorial field-note treatment");
const venturesStripCss = editorialCss.slice(venturesStripCssStart);
assert.ok(venturesStripCss.includes(".ticker.ventures-signal-strip span") &&
  venturesStripCss.includes("animation: none;") &&
  venturesStripCss.includes("@media (max-width: 760px)") &&
  venturesStripCss.includes("@media (forced-colors: active)") &&
  venturesStripCss.includes("overflow-wrap: anywhere;"),
  "The VENTURES field-note strip must remain static, responsive, and legible in forced-colors mode");

const ventureDomainLabels = [
  ["MEDIA / JOURNALISM", "MEDIOS / PERIODISMO"],
  ["CINEMA / EDUCATION", "CINE / EDUCACIÓN"],
  ["CULTURAL SPONSORSHIP", "PATROCINIO CULTURAL"],
  ["EDUCATION / RECOGNITION", "EDUCACIÓN / RECONOCIMIENTO"],
  ["INSTITUTIONAL RECOGNITION", "RECONOCIMIENTO INSTITUCIONAL"],
  ["CULTURAL ARCHIVE", "ARCHIVO CULTURAL"],
  ["INSTITUTIONAL COMMUNICATION", "COMUNICACIÓN INSTITUCIONAL"],
  ["TECHNOLOGY / EDUCATION", "TECNOLOGÍA / EDUCACIÓN"],
  ["CIVIC PARTICIPATION", "PARTICIPACIÓN CIUDADANA"],
  ["AI GOVERNANCE", "GOBERNANZA DE IA"],
  ["ENTREPRENEURSHIP", "EMPRENDEDURISMO"],
  ["BRAND IDENTITY", "IDENTIDAD DE MARCA"]
];
const ventureCards = [...venturesRoutePage.matchAll(/<article class="result-card reveal">([^]*?)<[/]article>/g)]
  .map(([, card]) => card);
assert.equal(ventureCards.length, 12, "VENTURES must retain its twelve documented initiative cards");
ventureCards.forEach((card, index) => {
  const domain = card.match(/<div class="result-domain">([^<]+)<[/]div>/);
  assert.ok(domain, "VENTURES card " + (index + 1) + " must show an editorial discipline label");
  assert.equal(domain[1], ventureDomainLabels[index][0], "VENTURES category order must remain tied to the documented initiatives");
});
for (const [source, target] of ventureDomainLabels) {
  assert.ok(venturesRoutePage.includes(JSON.stringify(source) + ":" + JSON.stringify(target)),
    "VENTURES category label must have a Spanish translation: " + source);
}
assert.ok(editorialCss.includes("/* VENTURES — readable editorial card titles. */") &&
  editorialCss.includes(".results-grid .result-card h3") &&
  editorialCss.includes("font-family: var(--sans, \"Space Grotesk\", sans-serif)") &&
  editorialCss.includes("text-wrap: balance") &&
  editorialCss.includes("@media (forced-colors: active)"),
  "VENTURES initiative titles must use readable editorial typography with balanced wrapping and forced-colors support");

assert.ok(editorialCss.includes("/* VENTURES — category labels for the field-note index. */") &&
  editorialCss.includes(".results-grid .result-domain") &&
  editorialCss.includes("grid-template-areas:") &&
  editorialCss.includes('"meta domain"') &&
  editorialCss.includes('"title" "domain" "copy" "action"') &&
  editorialCss.includes("@media (max-width: 760px)") &&
  editorialCss.includes("@media (forced-colors: active)"),
  "VENTURES category labels must retain shared styling, first-card layout, mobile reflow and forced-colors support");

const homepageVenturesMatch = html.match(/<section id="ventures"[^>]*>([^]*?)<section id="intelligence"/);
assert.ok(homepageVenturesMatch, "The homepage must retain its dedicated VENTURES section");
const homepageVentureCards = [...homepageVenturesMatch[1].matchAll(/<article class="result-card reveal">([^]*?)<[/]article>/g)]
  .map(([, card]) => card);
assert.equal(homepageVentureCards.length, 12, "The homepage must retain the twelve VENTURES initiative cards");
homepageVentureCards.forEach((card, index) => {
  const domain = card.match(/<div class="result-domain">([^<]+)<[/]div>/);
  assert.ok(domain, "Homepage VENTURES card " + (index + 1) + " must show its editorial discipline label");
  assert.equal(domain[1], ventureDomainLabels[index][0], "Homepage and dedicated VENTURES category order must match");
});
for (const [source, target] of ventureDomainLabels) {
  assert.ok(homepageVenturesMatch[1].includes('<div class="result-domain">' + source + '</div>') &&
    html.includes(JSON.stringify(source) + ":" + JSON.stringify(target)),
    "Homepage VENTURES category label must be present and translated: " + source);
}

const networkTreatmentStart = editorialCss.indexOf("/* NETWORK — archival topology plate and editorial connection grid */");
assert.ok(networkTreatmentStart >= 0, "NETWORK must use the shared archival topology treatment");
const networkTreatment = editorialCss.slice(networkTreatmentStart);
assert.ok(networkTreatment.includes("aspect-ratio: 16 / 9") &&
  networkTreatment.includes("html body .network-plate figcaption") &&
  networkTreatment.includes("html body .network-grid article:before"),
  "NETWORK must retain its framed topology plate and technical connection panels");
assert.ok(networkTreatment.includes("aspect-ratio: 4 / 3") &&
  networkTreatment.includes("@media (prefers-reduced-motion: reduce)") &&
  networkTreatment.includes("@media (forced-colors: active)"),
  "NETWORK must preserve mobile, reduced-motion and forced-colors treatments");
const networkMarkupPages = [
  { path: "index.html", page: html },
  { path: "network/index.html", page: readFileSync(resolve(root, "network/index.html"), "utf8") }
];
for (const entry of networkMarkupPages) {
  const figureStart = entry.page.indexOf('<figure class="network-plate reveal">');
  const figureEnd = entry.page.indexOf("</figure>", figureStart);
  const networkFigure = figureStart >= 0 && figureEnd >= 0 ? entry.page.slice(figureStart, figureEnd) : "";
  assert.ok(networkFigure.includes('src="/assets/network-topology.svg"') &&
    networkFigure.includes('alt="') &&
    networkFigure.includes('data-alt-en="') &&
    networkFigure.includes('data-alt-es="'),
    "NETWORK must retain the original diagram and bilingual image alternatives on " + entry.path);
  assert.ok(entry.page.includes('<div class="network-grid">') &&
    ["01 / EXCHANGE", "02 / CONNECTION", "03 / EXPANSION"].every(label => entry.page.includes(label)),
    "NETWORK must retain its three thematic cards on " + entry.path);
}
assert.ok(editorialCss.includes('.fabric-shell .fabric-actions #fabric-status[data-state="generated"]') &&
  editorialCss.includes('.fabric-shell .fabric-actions #fabric-status[data-state="changed"]') &&
  editorialCss.includes('.fabric-shell .fabric-result[data-state="stale"]') &&
  editorialCss.includes("@media (forced-colors: active)"),
  "AI FABRIC must visually distinguish generated and stale output while preserving forced-colors accessibility");
assert.ok(editorialCss.includes("VILANOVA AI SOLUTIONS — evidence and prompt workflow instrument panels") &&
  editorialCss.includes(".radar-shell::before") &&
  editorialCss.includes(".fabric-shell .fabric-sequence::before"),
  "VILANOVA AI SOLUTIONS must retain its radar and prompt-workflow instrument-panel treatment");
assert.match(editorialCss, /@media\s*\(max-width:\s*760px\)[\s\S]*?\.fabric-shell \.fabric-sequence::before[\s\S]*?left:\s*31px/,
  "The VILANOVA AI FABRIC workflow connector must become vertical on mobile");
const radarMobileStart = editorialCss.indexOf("@media (max-width: 760px) {\n  .radar-shell::before");
const radarMobileEnd = editorialCss.indexOf("@media (prefers-reduced-motion: reduce)", radarMobileStart);
const radarMobileStyles = radarMobileStart >= 0 && radarMobileEnd >= 0
  ? editorialCss.slice(radarMobileStart, radarMobileEnd)
  : "";
assert.ok(radarMobileStyles.includes("grid-template-columns: repeat(2, minmax(0, 1fr))") &&
  radarMobileStyles.includes(".radar-metrics div:nth-child(2n)") &&
  radarMobileStyles.includes("grid-column: 1 / -1"),
  "Influence Radar metrics must reflow into a balanced two-column mobile grid");
assert.ok(radarMobileStyles.includes(".radar-head") &&
  radarMobileStyles.includes("flex-direction: column") &&
  radarMobileStyles.includes("white-space: normal"),
  "Influence Radar heading and evidence status must wrap without horizontal overflow on mobile");
assert.ok(radarMobileStyles.includes(".radar-empty") &&
  radarMobileStyles.includes(".radar-orbit") &&
  radarMobileStyles.includes("flex-basis: 88px"),
  "Influence Radar empty state must stack its instrument graphic and explanation on mobile");
assert.match(editorialCss, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*?\.radar-orbit\s*\{\s*animation:\s*none;/,
  "The Influence Radar decorative orbit must stop when reduced motion is requested");
assert.match(editorialCss, /@media\s*\(forced-colors:\s*active\)[\s\S]*?\.fabric-shell \.fabric-step b\s*\{[\s\S]*?box-shadow:\s*none;/,
  "The AI FABRIC workflow markers must remain legible in forced-colors mode");
const fabricInstrumentPath = resolve(root, "assets/ai-fabric-instrument.svg");
assert.ok(existsSync(fabricInstrumentPath), "The original AI FABRIC instrument plate must exist");
const fabricInstrument = readFileSync(fabricInstrumentPath, "utf8");
assert.match(fabricInstrument, /<svg\b[\s\S]*<title\b[\s\S]*<desc\b/i,
  "The AI FABRIC instrument plate must be a self-contained, described SVG");
assert.ok(!/<script\b|<foreignObject\b|<image\b/i.test(fabricInstrument),
  "The AI FABRIC instrument plate must not embed scripts, foreign content or remote imagery");
assert.ok(editorialCss.includes("VILANOVA AI FABRIC — original instruction-architecture plate") &&
  editorialCss.includes(".fabric-head::after") &&
  editorialCss.includes("url('/assets/ai-fabric-instrument.svg')"),
  "The AI FABRIC header must display its original technical instrument plate");
assert.match(editorialCss, /@media\s*\(max-width:\s*760px\)[\s\S]*?\.fabric-head::after[\s\S]*?height:\s*112px/,
  "The AI FABRIC instrument plate must fit the mobile header");
assert.match(editorialCss, /@media\s*\(forced-colors:\s*active\)[\s\S]*?\.fabric-head::after[\s\S]*?background:\s*none/,
  "The decorative AI FABRIC plate must not interfere with forced-colors accessibility");
const fabricCompactMobileStart = editorialCss.indexOf("/* VILANOVA AI FABRIC — narrow-screen input and output ergonomics. */");
const fabricCompactMobileStyles = fabricCompactMobileStart >= 0
  ? editorialCss.slice(fabricCompactMobileStart)
  : "";
assert.ok(fabricCompactMobileStyles.includes("@media (max-width: 560px)") &&
  fabricCompactMobileStyles.includes("grid-template-columns: minmax(0, 1fr)") &&
  fabricCompactMobileStyles.includes("min-height: 52px"),
  "AI FABRIC controls must use a spacious single-column layout and touch-sized controls on narrow screens");
assert.ok(fabricCompactMobileStyles.includes("font-size: 16px") &&
  fabricCompactMobileStyles.includes("min-height: 148px"),
  "AI FABRIC text inputs must remain readable and comfortable on narrow touch screens");
assert.ok(fabricCompactMobileStyles.includes("white-space: pre-wrap") &&
  fabricCompactMobileStyles.includes("overflow-wrap: anywhere") &&
  fabricCompactMobileStyles.includes(".fabric-shell .fabric-result pre:focus-visible"),
  "AI FABRIC generated prompts must wrap without horizontal overflow and retain visible keyboard focus");

const aiSolutionsPages = [
  { path: "index.html", page: html },
  ...sectionRoutes.map(route => ({ path: route.path, page: readFileSync(resolve(root, route.path), "utf8") }))
];
for (const entry of aiSolutionsPages) {
  assert.ok(entry.page.includes('href="/assets/editorial-instrument.css"'),
    "The shared AI Solutions design system must load on " + entry.path);
  assert.ok(entry.page.includes('id="ai-solutions"') &&
    entry.page.includes('class="radar-shell reveal"') &&
    entry.page.includes('class="fabric-shell reveal"'),
    "The AI Solutions modules must remain present on " + entry.path);
}
const robotsPath = resolve(root, "robots.txt");
const sitemapPath = resolve(root, "sitemap.xml");
assert.ok(existsSync(robotsPath) && existsSync(sitemapPath), "Robots policy and XML sitemap must exist");
assert.ok(readFileSync(robotsPath, "utf8").includes("https://vilanovagroup.site/sitemap.xml"), "Robots policy must expose the sitemap");
const sitemap = readFileSync(sitemapPath, "utf8");
assert.ok(["https://vilanovagroup.site/", "https://vilanovagroup.site/mapa-ia/", "https://vilanovagroup.site/formacion/", ...sectionRoutes.map(route => route.url)].every(url => sitemap.includes(url)),
  "Sitemap must include the homepage, VILANOVA AI MAP and every primary section route");
assert.equal(readFileSync(resolve(root, "CNAME"), "utf8").trim(), "vilanovagroup.site",
  "GitHub Pages custom-domain file must remain unchanged");
assert.ok(!/\bcontact\b/i.test(html), "Obsolete CONTACT labels and styling must not remain in the main page");
assert.match(html, /@media\s*\(max-width:\s*760px\)/i, "The main page must include a mobile responsive breakpoint");
assert.ok(!/pinterest/i.test(html), "The homepage must not retain Pinterest embeds, scripts, branding or references");
assert.ok(html.includes('<div class="hero-ambient" aria-hidden="true"><img src="/assets/yellow-horse.svg" alt="" width="1200" height="760" decoding="async"></div>'), "The homepage hero must display the original yellow horse artwork");
assert.ok(html.includes('<div id="cursor" aria-hidden="true"><span>SCAN</span></div>') && html.includes('id="yellow-native-pointer"') && html.includes("body{cursor:url('/assets/yellow-pointer.svg') 3 2,auto!important}") && html.includes("#cursor{display:none!important}"), "The homepage must use a standard yellow arrow and hide the legacy cursor overlay");
assert.ok(html.includes('id="hero-ambient-motion"') && html.includes("@keyframes yellow-horse-run") &&
  html.includes("@media(prefers-reduced-motion:reduce)"), "The yellow horse must move when allowed and remain static for reduced-motion users");
const horseArtwork = readFileSync(resolve(root, "assets/yellow-horse.svg"), "utf8");
assert.ok(html.includes("yellow-horse.svg") && horseArtwork.includes("#f2cf35"), "The hero horse artwork must retain its approved yellow SVG treatment");
assert.ok(existsSync(resolve(root, "assets/yellow-horse.svg")) && existsSync(resolve(root, "assets/yellow-pointer.svg")), "The original hero horse and yellow pointer SVG assets must exist in the repository");
assert.ok(!html.includes('<img src="/assets/yellow-horse-cursor.svg"'), "The legacy horse cursor artwork must not be used as the active pointer");
assert.ok(html.includes("hero-ambient img{animation:none!important;transform:none!important}"), "The horse background must fall back to a static image when reduced motion is requested");

assert.ok(!/<img\b(?![^>]*\balt=)[^>]*>/i.test(html), "Every main-page image must have alternative text");
assert.ok(html.includes("skip-link") && html.includes("data-language") && html.includes("aria-pressed"),
  "The main page must expose a skip link and accessible language controls");
const translationSource = html.match(/const translations=(\{[\s\S]*?\});/);
assert.ok(translationSource, "The main page bilingual dictionary must exist");
const translations = JSON.parse(translationSource[1]);
assert.equal(translations["A system."], "Un sistema.", "Spanish translation must cover the split ecosystem heading");
assert.ok(!Object.hasOwn(translations, "THE ECOSYSTEM") && !Object.hasOwn(translations, "VENTURES"),
  "Approved section architecture labels must remain in English");
assert.ok(html.includes('data-hero-word="solutions"') && html.includes("solutions:spanish?'TRANSFORMACIÓN & LABORATORIO IA':'AI TRANSFORMATION & LAB'") && html.includes("document.documentElement.lang=lang"),
  "The current AI SOLUTIONS hero title and document language must switch between English and Spanish");
assert.ok(html.includes("data-alt-es") && html.includes("taskField.placeholder") &&
  html.includes('meta[property="og:locale"]') && html.includes("organizationData.textContent=JSON.stringify(schema,null,2)"),
  "Language switching must update alternative text, input placeholder, social locale and structured data");
const docLinks = [...html.matchAll(/href="https:\/\/github\.com\/leandrocuellarok-netizen\/vilanovagroup\.site\/blob\/main\/([^"]+)"/g)]
  .map(([, path]) => path);
for (const path of docLinks) {
  assert.ok(existsSync(resolve(root, path)), "Every public documentation link must resolve in the repository: " + path);
}
const mapIds = [...mapPage.matchAll(/\bid="([^"]+)"/g)].map(([, id]) => id);
assert.deepEqual([...new Set(mapIds.filter((id, index) => mapIds.indexOf(id) !== index))], [],
  "VILANOVA AI MAP page IDs must be unique");
for (const [, target] of mapPage.matchAll(/href="#([^"]+)"/g)) {
  assert.ok(mapIds.includes(target), "VILANOVA AI MAP internal link target #" + target + " must exist");
}
assert.match(mapPage, /name="description" content="[^"]*VILANOVA AI MAP/i,
  "VILANOVA AI MAP page SEO description must retain the exact brand name");
assert.match(mapPage, /property="og:title" content="[^"]*VILANOVA AI MAP/i,
  "VILANOVA AI MAP page Open Graph title must retain the exact brand name");
assert.match(mapPage, /@media\s*\(max-width:\s*700px\)/i, "VILANOVA AI MAP page must include a mobile responsive breakpoint");
assert.ok(!/<img\b(?![^>]*\balt=)[^>]*>/i.test(mapPage), "Every VILANOVA AI MAP image must have alternative text");
const mapFooter = mapPage.match(/<footer>([\s\S]*?)<\/footer>/i);
assert.ok(mapFooter && /^\s*<a href="mailto:strategy@vilanovagroup\.site">STRATEGY@VILANOVAGROUP\.SITE<\/a>\s*$/i.test(mapFooter[1]),
  "VILANOVA AI MAP footer must contain only the strategy email link");

assert.ok(html.includes("INFLUENCE RADAR AI"), "Influence Radar AI module must exist");
assert.ok(html.includes("VILANOVA AI FABRIC"), "Vilanova AI Fabric module must exist");
assert.ok(html.includes("LIVE FEED NOT CONNECTED"), "Influence Radar must not imply an unconnected live feed");
assert.ok(html.includes("DOWNSTREAM EXPANSION REQUIREMENT"), "AI Fabric must distinguish a local blueprint from model-generated expansion");
assert.ok(html.includes("NO MODEL CONNECTED"), "AI Fabric must disclose that no model is connected");
assert.ok(!html.includes("while(count<target"), "AI Fabric must not pad word counts by repeating generic sections");
assert.ok(html.includes("prefers-reduced-motion: reduce"), "Reduced-motion support must remain in place");
assert.ok(html.includes("focus-visible"), "Visible keyboard focus styles must remain in place");

const evidenceSchemaPath = resolve(root, "schemas/evidence-event.schema.json");
const evidenceLedgerPath = resolve(root, "data/evidence-events.json");
assert.ok(existsSync(evidenceSchemaPath), "The evidence-event JSON Schema must exist");
assert.ok(existsSync(evidenceLedgerPath), "The evidence ledger must exist");
const evidenceSchema = JSON.parse(readFileSync(evidenceSchemaPath, "utf8"));
const evidenceLedger = JSON.parse(readFileSync(evidenceLedgerPath, "utf8"));
assert.equal(evidenceSchema.$schema, "https://json-schema.org/draft/2020-12/schema", "Evidence schema must declare JSON Schema 2020-12");
assert.equal(evidenceLedger.schema_version, "1.0.0", "Evidence ledger version must be explicit");
assert.ok(Array.isArray(evidenceLedger.events), "Evidence ledger events must be an array");
assert.ok(existsSync(resolve(root, "scripts/validate-evidence-ledger.mjs")), "Evidence validator must exist");
assert.ok(existsSync(resolve(root, "scripts/test-evidence-ledger.mjs")), "Evidence regression tests must exist");
assert.ok(html.includes('href="https://github.com/leandrocuellarok-netizen/vilanovagroup.site/blob/main/docs/EVIDENCE-LEDGER.md"'), "The public site must link to its evidence protocol");
assert.ok(existsSync(resolve(root, "schemas/influencer-profile.schema.json")), "The public influencer profile schema must exist");
assert.ok(existsSync(resolve(root, "data/influencer-profiles.json")), "The public influencer directory must exist");
assert.ok(existsSync(resolve(root, "scripts/validate-influencer-profiles.mjs")), "The public influencer validator must exist");
assert.ok(existsSync(resolve(root, "scripts/test-influencer-profiles.mjs")), "The public influencer regression tests must exist");
assert.ok(existsSync(resolve(root, "scripts/audit-influencer-freshness.mjs")), "The public influencer freshness audit must exist");
assert.ok(existsSync(resolve(root, "scripts/test-influencer-freshness.mjs")), "The public influencer freshness audit tests must exist");
assert.ok(existsSync(resolve(root, "docs/PROFILE-REVIEW-CADENCE.md")), "The profile review cadence must be documented");
assert.ok(siteContentHasReviewExport, "Spreadsheet-safe review queue export and CI artifact must remain wired and documented");
assert.ok(html.includes("PROFILE-REVIEW-CADENCE.md"), "The public site must link to the profile review cadence");
assert.ok(existsSync(resolve(root, "scripts/build-commercial-intelligence.mjs")), "Commercial intelligence report builder must exist");
assert.ok(existsSync(resolve(root, "scripts/test-commercial-intelligence.mjs")), "Commercial intelligence regression tests must exist");
assert.ok(existsSync(resolve(root, "docs/COMMERCIAL-INTELLIGENCE-REPORT.md")), "Commercial intelligence report standard must exist");
assert.ok(html.includes('href="https://github.com/leandrocuellarok-netizen/vilanovagroup.site/blob/main/docs/COMMERCIAL-INTELLIGENCE-REPORT.md"'), "The public site must link to the commercial intelligence standard");
assert.ok(workflow.includes("node scripts/build-commercial-intelligence.mjs --json") && workflow.includes("commercial-intelligence-report"), "Commercial intelligence JSON/CSV artifact must be wired into CI");
assert.ok(commercialBuilder.includes("commercialEventKey") && commercialBuilder.includes("duplicate_source_event") &&
  commercialTests.includes("tracking-parameter duplicate") && commercialDocs.includes("Source-level deduplication"),
  "Commercial intelligence must deduplicate repeated source events and document its limits.");
assert.equal(providerRegistry.schema_version, "1.0.0", "Provider capability registry version must be explicit");
assert.ok(providerRegistry.providers.length >= 7, "Provider readiness must cover multiple relevant data routes");
assert.ok(providerRegistry.providers.every(provider => provider.connection_status !== "connected"), "No provider may be shown as connected without permission");
assert.equal(providerRegistry.providers.find(provider => provider.provider_id === "tiktok-research-api")?.commercial_product_eligible, false,
  "TikTok Research API must not be treated as a commercial feed");
assert.equal(providerRegistry.providers.find(provider => provider.provider_id === "meta-content-library-api")?.commercial_product_eligible, false,
  "Meta Content Library must remain restricted to qualifying research access");
assert.ok(providerValidatorSource.includes("authorization_record") && providerValidatorSource.includes("spend_limit_configured"),
  "Provider validator must enforce approval and spend-limit gates");
assert.ok(providerTestsSource.includes("synthetic-secret-must-never-be-stored") && providerTestsSource.includes("duplicate provider_id"),
  "Provider regression tests must cover credential leakage and duplicate records");
assert.ok(providerDocs.includes("Research checked") && providerDocs.includes("No provider is connected"),
  "Provider readiness assessment must state its review date and unconnected status");
assert.ok(html.includes('href="https://github.com/leandrocuellarok-netizen/vilanovagroup.site/blob/main/docs/DATA-PROVIDER-READINESS.md"'),
  "Influence Radar must link to the provider readiness assessment");

const gdeltAdapterPath = resolve(root, "scripts/gdelt-doc-adapter.mjs");
const gdeltTestsPath = resolve(root, "scripts/test-gdelt-doc-adapter.mjs");
const gdeltProtocolPath = resolve(root, "docs/GDELT-NEWS-INGESTION.md");
const currentMediaBriefPath = resolve(root, "docs/AI-MEDIA-INTELLIGENCE-2026-11-28.md");
assert.ok(existsSync(gdeltAdapterPath), "The read-only GDELT DOC adapter prototype must exist");
assert.ok(existsSync(gdeltTestsPath), "The offline GDELT adapter regression suite must exist");
assert.ok(existsSync(gdeltProtocolPath), "The GDELT ingestion protocol must be documented");
assert.ok(existsSync(currentMediaBriefPath), "The dated 28 November Argentina media brief must exist");
const gdeltAdapterSource = readFileSync(gdeltAdapterPath, "utf8");
const gdeltTestsSource = readFileSync(gdeltTestsPath, "utf8");
const gdeltProtocol = readFileSync(gdeltProtocolPath, "utf8");
const currentMediaBrief = readFileSync(currentMediaBriefPath, "utf8");
assert.ok(gdeltAdapterSource.includes("publication_at: null") && gdeltAdapterSource.includes("review_status: \"unreviewed\""),
  "GDELT discovery candidates must not be promoted to verified publication evidence");
assert.ok(gdeltTestsSource.includes("Retry-After") && gdeltTestsSource.includes("NON_JSON_RESPONSE"),
  "GDELT tests must cover rate-limit handling and non-JSON upstream failures");
assert.ok(gdeltProtocol.includes("six seconds") && gdeltProtocol.includes("not connected"),
  "GDELT protocol must disclose conservative pacing and unconnected status");
assert.ok(currentMediaBrief.includes("not proof that it is the most discussed topic") &&
  currentMediaBrief.includes("No live trend rank"),
  "The current media brief must distinguish editorial coverage from measured social trends");
assert.ok(html.includes('href="https://github.com/leandrocuellarok-netizen/vilanovagroup.site/blob/main/docs/AI-MEDIA-INTELLIGENCE-2026-11-28.md"'),
  "The public media section must link to Report 002");
assert.ok(html.includes('href="https://github.com/leandrocuellarok-netizen/vilanovagroup.site/blob/main/docs/GDELT-NEWS-INGESTION.md"'),
  "The public media section must link to the GDELT ingestion protocol");
assert.ok(workflow.includes("node scripts/test-gdelt-doc-adapter.mjs"),
  "The offline GDELT adapter tests must run in CI");

const mediaQueueScriptPath = resolve(root, "scripts/build-media-review-queue.mjs");
const mediaQueueTestsPath = resolve(root, "scripts/test-media-review-queue.mjs");
const mediaQueueSchemaPath = resolve(root, "schemas/media-review-queue.schema.json");
const mediaQueueDocsPath = resolve(root, "docs/MEDIA-REVIEW-QUEUE.md");
assert.ok(existsSync(mediaQueueScriptPath), "The GDELT human-review queue builder must exist");
assert.ok(existsSync(mediaQueueTestsPath), "The human-review queue regression tests must exist");
assert.ok(existsSync(mediaQueueSchemaPath), "The media review queue JSON Schema must exist");
assert.ok(existsSync(mediaQueueDocsPath), "The human-review queue protocol must be documented");
const mediaQueueScript = readFileSync(mediaQueueScriptPath, "utf8");
const mediaQueueTests = readFileSync(mediaQueueTestsPath, "utf8");
const mediaQueueSchema = JSON.parse(readFileSync(mediaQueueSchemaPath, "utf8"));
const mediaQueueDocs = readFileSync(mediaQueueDocsPath, "utf8");
assert.equal(mediaQueueSchema.$schema, "https://json-schema.org/draft/2020-12/schema", "Media review queue schema must declare JSON Schema 2020-12");
assert.equal(mediaQueueSchema.properties.ledger_imported.const, false, "Discovery candidates must never be marked as imported evidence");
assert.equal(mediaQueueSchema.$defs.candidate.properties.publication_at.const, null, "Publisher publication time must remain unknown until human review");
assert.ok(!("confidence" in mediaQueueSchema.$defs.candidate.properties) && !("verification_status" in mediaQueueSchema.$defs.candidate.properties),
  "Discovery candidates must not contain confidence or verification claims");
assert.ok(mediaQueueScript.includes("ledger_imported: false") && mediaQueueScript.includes('review_status: "unreviewed"') &&
  mediaQueueScript.includes("publication_at: null"), "Queue builder must preserve candidate-only status");
assert.ok(mediaQueueTests.includes("no evidence imported") && mediaQueueTests.includes("deterministic") &&
  mediaQueueTests.includes("publication_at must remain null"), "Queue tests must cover provenance, deterministic deduplication and non-promotion");
assert.ok(mediaQueueDocs.includes("does not fetch articles") && mediaQueueDocs.includes("Required human review"),
  "Queue documentation must state its offline boundary and review requirements");
assert.ok(html.includes('href="https://github.com/leandrocuellarok-netizen/vilanovagroup.site/blob/main/docs/MEDIA-REVIEW-QUEUE.md"'),
  "The public media desk must link to the human-review queue protocol");
assert.ok(workflow.includes("node scripts/test-media-review-queue.mjs"), "Media review queue tests must run in CI");
const mediaPromotionScriptPath = resolve(root, "scripts/promote-reviewed-media-candidate.mjs");
const mediaPromotionTestsPath = resolve(root, "scripts/test-media-evidence-promotion.mjs");
const mediaPromotionSchemaPath = resolve(root, "schemas/media-review-decision.schema.json");
const mediaPromotionDocsPath = resolve(root, "docs/MEDIA-EVIDENCE-PROMOTION.md");
assert.ok(existsSync(mediaPromotionScriptPath), "Reviewed media candidate promotion must exist");
assert.ok(existsSync(mediaPromotionTestsPath), "Reviewed media promotion regression tests must exist");
assert.ok(existsSync(mediaPromotionSchemaPath), "Human media decision schema must exist");
assert.ok(existsSync(mediaPromotionDocsPath), "Media evidence promotion protocol must exist");
const mediaPromotionSource = readFileSync(mediaPromotionScriptPath, "utf8");
const mediaPromotionTests = readFileSync(mediaPromotionTestsPath, "utf8");
const mediaPromotionSchema = JSON.parse(readFileSync(mediaPromotionSchemaPath, "utf8"));
const mediaPromotionDocs = readFileSync(mediaPromotionDocsPath, "utf8");
const evidenceValidatorSource = readFileSync(resolve(root, "scripts/validate-evidence-ledger.mjs"), "utf8");
assert.equal(mediaPromotionSchema.$schema, "https://json-schema.org/draft/2020-12/schema");
assert.equal(mediaPromotionSchema.properties.steps.minItems, 6);
assert.ok(mediaPromotionSource.includes("Exactly six completed review steps") &&
  mediaPromotionSource.includes("already been promoted") &&
  mediaPromotionSource.includes("validateEvent(event)"), "Promotion must require complete review and ledger validation");
assert.ok(mediaPromotionTests.includes("immutable inputs") && mediaPromotionTests.includes("already been promoted"),
  "Promotion tests must cover immutable inputs and duplicate candidate rejection");
assert.ok(evidenceValidatorSource.includes("duplicate promoted media candidate") &&
  evidenceValidatorSource.includes("provenance.provider_id"), "Evidence Ledger must validate and deduplicate media provenance");
assert.ok(mediaPromotionDocs.includes("does not fetch") && mediaPromotionDocs.includes("refuses to overwrite"),
  "Promotion protocol must document its offline and non-destructive boundaries");
assert.ok(workflow.includes("node scripts/test-media-evidence-promotion.mjs"),
  "Media evidence promotion tests must run in CI");
assert.ok(html.includes('href="https://github.com/leandrocuellarok-netizen/vilanovagroup.site/blob/main/docs/MEDIA-EVIDENCE-PROMOTION.md"'),
  "The public media desk must link to the promotion protocol");

assert.ok(workflow.includes("node scripts/validate-provider-registry.mjs") && workflow.includes("node scripts/test-provider-registry.mjs"),
  "Provider registry validation and regression tests must run in CI");

const influencerSchema = JSON.parse(readFileSync(resolve(root, "schemas/influencer-profile.schema.json"), "utf8"));
const influencerDirectory = JSON.parse(readFileSync(resolve(root, "data/influencer-profiles.json"), "utf8"));
assert.equal(influencerSchema.$schema, "https://json-schema.org/draft/2020-12/schema", "Influencer profile schema must declare JSON Schema 2020-12");
assert.equal(influencerDirectory.schema_version, "1.0.0", "Influencer directory version must be explicit");
assert.ok(Array.isArray(influencerDirectory.profiles), "Influencer directory profiles must be an array");
assert.ok(html.includes('href="https://github.com/leandrocuellarok-netizen/vilanovagroup.site/blob/main/docs/ARGENTINA-INFLUENCER-DIRECTORY.md"'), "The public site must link to the Argentina influencer directory protocol");

const ecosystemProfilePage = readFileSync(resolve(root, "ecosistema/index.html"), "utf8");
const editorialStyles = readFileSync(resolve(root, "assets/editorial-instrument.css"), "utf8");
const globalReducedMotionStart = editorialStyles.lastIndexOf("/* Global reduced-motion baseline for all VILANOVA sections. */");
assert.ok(globalReducedMotionStart >= 0, "The shared design system must define a global reduced-motion baseline");
const globalReducedMotion = editorialStyles.slice(globalReducedMotionStart);
assert.ok(globalReducedMotion.includes("@media (prefers-reduced-motion: reduce)") &&
  globalReducedMotion.includes("animation: none !important;") &&
  globalReducedMotion.includes("transition: none !important;") &&
  globalReducedMotion.includes(".js-ready .reveal") &&
  globalReducedMotion.includes("opacity: 1 !important;") &&
  globalReducedMotion.includes("transform: none !important;"),
  "Reduced-motion users must receive static decorative layers and immediately visible page content");
assert.ok(!/<style id="ecosystem-people-style">/i.test(ecosystemProfilePage),
  "THE ECOSYSTEM role profiles must use the shared editorial stylesheet");
assert.ok(ecosystemProfilePage.includes('class="ecosystem-people"') &&
  ecosystemProfilePage.includes('class="ecosystem-closing"'),
  "THE ECOSYSTEM page must retain its paired institutional role profiles and closing statement");
assert.equal((ecosystemProfilePage.match(/class="ecosystem-person(?:\s+[^"]*)?"/g) || []).length, 2,
  "THE ECOSYSTEM must present exactly the founder and general coordinator profiles");
assert.ok(ecosystemProfilePage.includes("Leandro A. Cuellar") &&
  ecosystemProfilePage.includes("Erica M. Acosta") &&
  ecosystemProfilePage.includes("FOUNDER / STRATEGY") &&
  ecosystemProfilePage.includes("GENERAL COORDINATION / OPPORTUNITY ORIGINATION"),
  "THE ECOSYSTEM profiles must preserve the approved people, roles and strategic focus");
assert.ok(editorialStyles.includes("#ecosystem .ecosystem-people") &&
  editorialStyles.includes("#ecosystem .ecosystem-person::after") &&
  editorialStyles.includes("counter-increment: ecosystem-role"),
  "THE ECOSYSTEM role profiles must use the shared numbered editorial treatment");
assert.ok(editorialStyles.includes("@media (max-width: 700px)") &&
  editorialStyles.includes("@media (prefers-reduced-motion: reduce)") &&
  editorialStyles.includes("@media (forced-colors: active)") &&
  editorialStyles.includes("#ecosystem .ecosystem-person h3 a:focus-visible"),
  "THE ECOSYSTEM role profiles must preserve responsive, reduced-motion, high-contrast and keyboard-focus states");

const ecosystemRoleTranslations = [
  ["FOUNDER / STRATEGY", "FUNDADOR / ESTRATEGIA"],
  ["Founder of VILANOVA GROUP. His work and perspective shape the ecosystem's strategic direction and its development as an independent network of ventures and initiatives.", "Fundador de VILANOVA GROUP. Su trabajo y perspectiva orientan la dirección estratégica del ecosistema y su desarrollo como una red independiente de iniciativas y emprendimientos."],
  ["GENERAL COORDINATION / OPPORTUNITY ORIGINATION", "COORDINACIÓN GENERAL / ORIGINACIÓN DE OPORTUNIDADES"],
  ["General Coordinator, focused on originating real-estate opportunities across Buenos Aires Province: connecting landowners and project holders with people seeking to invest, develop or partner.", "Coordinadora General, enfocada en originar oportunidades inmobiliarias en la Provincia de Buenos Aires: conecta propietarios de terrenos y titulares de proyectos con personas interesadas en invertir, desarrollar o asociarse."],
  ["Not limited by a single industry. Defined by the connections it creates, the questions it asks and the things it brings into existence.", "No se limita a una sola industria. Se define por las conexiones que crea, las preguntas que plantea y aquello que ayuda a hacer realidad."]
];
for (const [source, target] of ecosystemRoleTranslations) {
  assert.ok(ecosystemProfilePage.includes(JSON.stringify(source) + ":" + JSON.stringify(target)),
    "THE ECOSYSTEM role profile must translate into Spanish: " + source);
}

const ecosystemFooterMatch = ecosystemProfilePage.match(/<footer>([\s\S]*?)<\/footer>/i);
assert.ok(ecosystemFooterMatch, "THE ECOSYSTEM page must retain its footer");
assert.match(ecosystemFooterMatch[1], /^\s*<a href="mailto:strategy@vilanovagroup\.site">STRATEGY@VILANOVAGROUP\.SITE<\/a>\s*$/i,
  "THE ECOSYSTEM footer must contain only the strategy email link");
assert.ok(ecosystemProfilePage.includes('href="/mapa-ia/"') &&
  !/id="contact"|href="#contact"/i.test(ecosystemProfilePage),
  "THE ECOSYSTEM page must preserve VILANOVA AI MAP and must not reintroduce CONTACT");

const assetPaths = [...new Set([...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(([, path]) => path))];
for (const asset of assetPaths) {
  assert.ok(existsSync(resolve(root, "." + asset)), "Referenced asset must exist: " + asset);
}

const tempDir = mkdtempSync(join(tmpdir(), "vilanova-inline-js-"));
try {
  let checkedScripts = 0;
  for (const [, attrs, source] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/type=["']application\/ld\+json["']/i.test(attrs)) continue;
    const scriptPath = join(tempDir, "inline-" + checkedScripts + ".js");
    writeFileSync(scriptPath, source, "utf8");
    const result = spawnSync(process.execPath, ["--check", scriptPath], { encoding: "utf8" });
    assert.equal(result.status, 0, "Inline JavaScript " + (checkedScripts + 1) + " must parse: " + (result.stderr || result.stdout));
    checkedScripts++;
  }
  assert.ok(checkedScripts > 0, "At least one executable inline script must be checked");
  const mapTemp = join(tempDir, "map-page-inline.js");
  for (const [, attrs, source] of mapPage.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/type=["']application\/ld\+json["']/i.test(attrs)) {
      JSON.parse(source);
      continue;
    }
    writeFileSync(mapTemp, source, "utf8");
    const result = spawnSync(process.execPath, ["--check", mapTemp], { encoding: "utf8" });
    assert.equal(result.status, 0, "VILANOVA AI MAP inline JavaScript must parse: " + (result.stderr || result.stdout));
  }
 } finally {
  rmSync(tempDir, { recursive: true, force: true });
}


const mediaOwnershipRegistryPath = resolve(root, "data/argentina-media-ownership.json");
const mediaOwnershipSchemaPath = resolve(root, "schemas/media-ownership-registry.schema.json");
const mediaOwnershipDocsPath = resolve(root, "docs/ARGENTINA-MEDIA-OWNERSHIP-REGISTER-2026-11-28.md");
const mediaOwnershipValidatorPath = resolve(root, "scripts/validate-media-ownership-registry.mjs");
const mediaOwnershipTestsPath = resolve(root, "scripts/test-media-ownership-registry.mjs");
assert.ok(existsSync(mediaOwnershipRegistryPath), "Argentina media ownership claim register must exist");
assert.ok(existsSync(mediaOwnershipSchemaPath), "Media ownership registry schema must exist");
assert.ok(existsSync(mediaOwnershipDocsPath), "Dated media ownership research report must exist");
assert.ok(existsSync(mediaOwnershipValidatorPath) && existsSync(mediaOwnershipTestsPath), "Media ownership validation and regression tests must exist");
const mediaOwnershipRegistry = JSON.parse(readFileSync(mediaOwnershipRegistryPath, "utf8"));
const mediaOwnershipSchema = JSON.parse(readFileSync(mediaOwnershipSchemaPath, "utf8"));
assert.equal(mediaOwnershipSchema.$schema, "https://json-schema.org/draft/2020-12/schema", "Media ownership schema must declare JSON Schema 2020-12");
assert.equal(mediaOwnershipRegistry.registry_id, "argentina-media-ownership", "Media ownership registry ID must be explicit");
assert.ok(mediaOwnershipRegistry.claims.some(claim => claim.status === "disputed"), "Conflicting ownership claims must remain visible");
assert.ok(mediaOwnershipRegistry.entities.find(entity => entity.entity_id === "telefe")?.ownership_status === "unresolved", "Telefe current ownership must remain unresolved until primary reconciliation");
assert.ok(mediaOwnershipRegistry.entities.find(entity => entity.entity_id === "gelatina")?.ownership_status === "unresolved", "Gelatina ownership must not be inferred");
assert.ok(html.includes('href="https://github.com/leandrocuellarok-netizen/vilanovagroup.site/blob/main/docs/ARGENTINA-MEDIA-OWNERSHIP-REGISTER-2026-11-28.md"'), "VILANOVA AI MEDIA must link to the dated ownership claim register");
assert.ok(workflow.includes("node scripts/validate-media-ownership-registry.mjs") && workflow.includes("node scripts/test-media-ownership-registry.mjs"), "Media ownership validation and tests must run in CI");


const solutionsIndex = html.match(/<nav class="solutions-index reveal" aria-label="VILANOVA AI SOLUTIONS modules">([\s\S]*?)<\/nav>/i);
assert.ok(solutionsIndex, "VILANOVA AI SOLUTIONS must provide a direct module index");
const solutionCards = [...solutionsIndex[1].matchAll(/<a class="solutions-index-card" href="([^"]+)">([\s\S]*?)<\/a>/gi)]
  .map(([, href, card]) => ({ href, title: card.match(/<h3>([\s\S]*?)<\/h3>/i)?.[1]?.trim() }));
assert.deepEqual(solutionCards, [
  { href: "#ai-influence-radar", title: "INFLUENCE RADAR AI" },
  { href: "#ai-fabric", title: "VILANOVA AI FABRIC" },
  { href: "#vilanova-province-lab", title: "VILANOVA PROVINCE LAB" }
], "The module index must link to the three current AI Solutions modules in the approved order");
assert.ok(html.includes('id="ai-influence-radar"') && html.includes('id="ai-fabric"') && html.includes('id="vilanova-province-lab"'),
  "Every AI Solutions index destination must have a stable unique anchor");
const aiSolutionsStart = html.indexOf('<section id="ai-solutions"');
const solutionsIndexPosition = html.indexOf('<nav class="solutions-index reveal"');
const radarPosition = html.indexOf('id="ai-influence-radar"');
assert.ok(aiSolutionsStart >= 0 && aiSolutionsStart < solutionsIndexPosition && solutionsIndexPosition < radarPosition,
  "The module index must appear inside VILANOVA AI SOLUTIONS before the first module");
for (const [source, target] of [
  ["PUBLIC EVIDENCE", "EVIDENCIA PÚBLICA"],
  ["Review public signals with source attribution and explicit uncertainty.", "Revisá señales públicas con atribución de fuentes e incertidumbre explícita."],
  ["PROMPT ARCHITECTURE", "ARQUITECTURA DE PROMPTS"],
  ["Turn a Spanish brief into a structured English prompt blueprint in the local prototype.", "Convertí una idea en español en un esquema estructurado de instrucciones en inglés dentro del prototipo local."],
  ["FRONT-END WORKBENCH", "ENTORNO DE TRABAJO FRONT-END"],
  ["Draft HTML, CSS and JavaScript and inspect a sandboxed browser preview.", "Prepará HTML, CSS y JavaScript y revisá una vista previa aislada en el navegador."],
  ["OPEN MODULE ↗", "ABRIR MÓDULO ↗"]
]) {
  assert.ok(html.includes(JSON.stringify(source) + ":" + JSON.stringify(target)),
    "AI Solutions module index must include its Spanish translation: " + source);
}
assert.ok(html.includes("document.querySelector('.solutions-index')?.setAttribute('aria-label',spanish?'Módulos de VILANOVA AI SOLUTIONS':'VILANOVA AI SOLUTIONS modules')"),
  "AI Solutions module navigation must update its accessible label with the selected language");

const actionStudioStart = html.indexOf('<div class="action-studio"');
const actionStudioEnd = html.indexOf('<div class="code-lab-preview-head">', actionStudioStart);
assert.ok(actionStudioStart >= 0 && actionStudioEnd > actionStudioStart,
  "The Code Lab action studio must have a bounded, inspectable module region");
const actionStudioHtml = html.slice(actionStudioStart, actionStudioEnd);
assert.equal((actionStudioHtml.match(/class="action-card"/g) || []).length, 3,
  "The action studio must retain exactly three controlled demonstrations");
assert.ok(actionStudioHtml.includes("SYSTEM DIAGNOSTIC / 404") &&
  actionStudioHtml.includes('data-action-run="diagnostic"') &&
  actionStudioHtml.includes('data-action-copy="diagnostic"'),
  "The third action must use the restrained system-diagnostic demonstration");
assert.ok(!actionStudioHtml.includes("APOCALYPSE") &&
  !actionStudioHtml.includes("500 sequential original lines inspired by Revelation"),
  "The visible action studio must avoid sensationalist error-demo language");
assert.ok(html.includes("diagnostic:{") &&
  html.includes("ROUTE STATUS / NOT FOUND") &&
  html.includes("CHECK COMPLETE / ROUTE STILL UNAVAILABLE") &&
  html.includes('id="diagnostic-feedback" role="status" aria-live="polite"'),
  "The diagnostic demonstration must show route status and announce its result accessibly");
assert.ok(!html.includes("apocalypse:{") &&
  !html.includes("THE SKY WITHDRAWS ITS LIGHT") &&
  !html.includes("clearInterval(timer);document.body.innerHTML"),
  "The retired apocalyptic demo and destructive preview replacement must not return");
for (const [source, target] of [
  ["THREE CONTROLLED INTERVENTIONS", "TRES INTERVENCIONES CONTROLADAS"],
  ["SYSTEM DIAGNOSTIC / 404", "DIAGNÓSTICO DEL SISTEMA / 404"],
  ["A restrained error-state specimen with route status, a clear recovery cue and no intrusive animation.", "Una muestra sobria de estado de error, con estado de ruta, una indicación clara de recuperación y sin animaciones invasivas."],
  ["RUN ACTION ↗", "EJECUTAR ACCIÓN ↗"],
  ["COPY CODE", "COPIAR CÓDIGO"],
  ["PREVIEW ONLY / NOTHING IS PUBLISHED TO THE LIVE SITE FROM THIS PANEL.", "SOLO VISTA PREVIA / NADA DE ESTE PANEL SE PUBLICA EN EL SITIO."]
]) {
  assert.ok(html.includes(JSON.stringify(source) + ":" + JSON.stringify(target)),
    "Action Studio must include its Spanish translation: " + source);
}
const actionStudioStyle = html.match(/<style id="action-studio-style">([\s\S]*?)<\/style>/i);
assert.ok(actionStudioStyle &&
  actionStudioStyle[1].includes(".action-card h4{font:500") &&
  actionStudioStyle[1].includes(".action-card-controls button:focus-visible") &&
  actionStudioStyle[1].includes("@media(max-width:900px)") &&
  actionStudioStyle[1].includes("@media(max-width:760px)") &&
  actionStudioStyle[1].includes("@media(prefers-reduced-motion:reduce)") &&
  actionStudioStyle[1].includes("@media(forced-colors:active)"),
  "Action Studio must preserve its editorial typography, responsive layouts, keyboard focus, reduced motion and forced-colors support");
assert.ok(editorialStyles.includes(".solutions-index-card") &&
  editorialStyles.includes("@media (max-width: 900px)") &&
  editorialStyles.includes("@media (max-width: 760px)") &&
  editorialStyles.includes("@media (prefers-reduced-motion: reduce)") &&
  editorialStyles.includes("@media (forced-colors: active)") &&
  editorialStyles.includes(".solutions-index-card:focus-visible"),
  "AI Solutions module navigation must preserve responsive, reduced-motion, high-contrast and keyboard-focus states");

console.log("VILANOVA SITE VALIDATION PASSED — " + expectedSections.length + " sections, " + assetPaths.length + " local assets, unique IDs, internal links, footer/contact policy, AI module honesty, commercial intelligence pipeline, provider permissions and eligibility, reduced motion, keyboard focus and inline JavaScript syntax.");
