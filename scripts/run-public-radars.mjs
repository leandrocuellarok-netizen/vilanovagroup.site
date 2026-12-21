import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createGdeltDocClient } from "./gdelt-doc-adapter.mjs";

const client = createGdeltDocClient({ minIntervalMs: 15000, maxRetries: 3, baseBackoffMs: 15000, maxBackoffMs: 120000 });
const query = '(politica OR político OR política OR gobierno OR elecciones OR economía OR inflación OR Congreso OR Milei OR kirchnerismo OR peronismo OR "Unión por la Patria" OR "La Libertad Avanza" OR Gelatina OR Carajo) sourcecountry:ARG sourcelang:Spanish';
let result;
let providerFailure = null;
try {
  result = await client.search({ query, timespan: "24h", maxRecords: 250, sort: "DateDesc" });
} catch (error) {
  providerFailure = { code: error.code ?? "request_failed", http_status: error.status ?? null };
  result = { retrieved_at: null, result_count: 0, articles: [] };
}
const capturedAt = new Date().toISOString();

const outletGroups = [
  { id: "large_national_outlets", label: "Medios nacionales de gran alcance", domains: ["clarin.com","lanacion.com.ar","infobae.com","pagina12.com.ar","perfil.com","ambito.com","cronista.com","tn.com.ar","c5n.com","canal26.com"] },
  { id: "political_streams", label: "Streams políticos", domains: ["gelatina.com.ar","carajostream.tv"] },
  { id: "independent_and_niche", label: "Medios independientes o de nicho", domains: ["eldestapeweb.com","eldiarioar.com","cenital.com","elcohetealaluna.com","filonews.com","dataclave.com.ar","datapolitica.com"] }
];
const domainGroup = domain => outletGroups.find(group => group.domains.some(item => domain === item || domain.endsWith("." + item)))?.id ?? "other_or_unclassified";
const stop = new Set("a al algo algunas algunos ante antes como con contra cual cuando de del desde donde durante e el ella ellas ellos en entre era erais eran eras eres es esa esas ese eso esos esta estaba estaban estado estamos están estar estas este esto estos estoy fui fue fueron ha habéis había han hasta hay la las le les lo los más me mi mis mucho muy nada ni no nos o os otra otras otro otros para pero poco por porque que quien se sea según ser si sin sobre son su sus también te tiene tienen todo todos tras tu un una unas unos y ya the and for with from says said into about after this that are was".split(" "));
const normalize = text => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const counts = new Map();
for (const article of result.articles) {
  const title = article.title;
  const tokens = normalize(title).match(/[a-zñ0-9]{4,}/g) ?? [];
  for (const token of tokens) {
    if (stop.has(token)) continue;
    const item = counts.get(token) ?? { term: token, article_count: 0, source_domains: new Set(), evidence_urls: [] };
    item.article_count++;
    item.source_domains.add(article.source_domain);
    if (item.evidence_urls.length < 5) item.evidence_urls.push(article.canonical_url);
    counts.set(token, item);
  }
}
const topTerms = [...counts.values()].sort((a,b) => b.article_count-a.article_count || a.term.localeCompare(b.term,"es")).slice(0,30).map(item => ({ ...item, source_domains:[...item.source_domains].sort() }));
const bySource = {};
for (const group of [...outletGroups, {id:"other_or_unclassified",label:"Otros o sin clasificación"}]) {
 const articles = result.articles.filter(article => domainGroup(article.source_domain) === group.id);
 bySource[group.id] = { label: group.label, article_count: articles.length, articles: articles.map(article => ({title:article.title,url:article.canonical_url,domain:article.source_domain,provider_seen_at:article.provider_seen_at})) };
}
const report = {
  product: "Influence Radar AI + Vilanova Province Lab",
  generated_at: capturedAt,
  timezone_display: "America/Argentina/Buenos_Aires",
  observation_window: "Últimas 24 horas",
  provider: "GDELT DOC 2.0 — búsqueda de noticias abiertas",
  status: providerFailure ? "upstream_unavailable" : result.result_count ? "headline_discovery_only" : "no_results",
  upstream_status: providerFailure ? providerFailure : "ok",
  summary: { articles_returned: result.result_count, terms_ranked: topTerms.length },
  top_terms_in_headlines: topTerms,
  source_groups: bySource,
  social_platforms: { x: "not_connected", meta: "not_connected", tiktok: "not_connected", note: "No se recopilan métricas ni tendencias de estas plataformas en esta ejecución." },
  sentiment: { status: "not_scored", note: "No se infiere valoración positiva o negativa a partir de titulares. La clasificación requiere análisis contextual y revisión." },
  provincial_coverage: { status: "not_available_from_this_run", note: "GDELT source country no determina con fiabilidad la provincia de publicación o alcance de un medio. Las asignaciones regionales requieren un registro de medios revisado." },
  limitations: [
    "La frecuencia es el número de títulos devueltos por GDELT que contienen cada término; no representa audiencia, alcance, conversación social ni opinión pública.",
    "El muestreo depende de indexación, consulta y disponibilidad de fuentes, y puede contener duplicados o cobertura desigual.",
    "La categoría de streams identifica dominios conocidos, pero una noticia que menciona un stream no prueba que se haya analizado el contenido completo de una emisión.",
    "La lista de outlets es inicial, no exhaustiva; los dominios sin registro quedan como otros o sin clasificación."
  ]
};
const out = resolve(process.cwd(), "artifacts/public-radars");
mkdirSync(out, { recursive: true });
writeFileSync(resolve(out, "influence-radar.json"), JSON.stringify(report,null,2)+"\n");
writeFileSync(resolve(out, "vilanova-province-lab.json"), JSON.stringify({
 product: "Vilanova Province Lab", generated_at: capturedAt, status: "regional_source_registry_required",
 description: "El corte automatizado puede descubrir titulares argentinos, pero no asigna provincia, tono de cobertura ni opinión pública sin un registro regional y revisión contextual.",
 headline_discovery: { provider: report.provider, observation_window: report.observation_window, returned: report.summary.articles_returned, examples: result.articles.slice(0,50).map(a=>({title:a.title,url:a.canonical_url,domain:a.source_domain,provider_seen_at:a.provider_seen_at})) },
 coverage_concentration: (()=>{const counts=new Map();for(const article of result.articles)counts.set(article.source_domain,(counts.get(article.source_domain)??0)+1);const ranked=[...counts.entries()].sort((a,b)=>b[1]-a[1]);return {metric:"proporción de titulares devueltos por dominio",top_domains:ranked.slice(0,10).map(([domain,count])=>({domain,count,share_percent:result.articles.length?Number((count/result.articles.length*100).toFixed(1)):null})),interpretation:"concentración del conjunto indexado, no control de la opinión pública",status:providerFailure?"unavailable":result.articles.length?"descriptive_proxy":"no_results"};})(),
 regional_tone: "not_scored",
 public_opinion: "not_measured",
 limitations: report.limitations
},null,2)+"\n");
console.log(JSON.stringify({status:report.status,articles:result.result_count,terms:topTerms.length,captured_at:capturedAt},null,2));
