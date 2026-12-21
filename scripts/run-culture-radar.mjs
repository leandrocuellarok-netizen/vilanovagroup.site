import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const scheduleAnchor = Date.parse("2026-12-22T11:00:00Z");
const dayIndex = Math.floor((Date.now() - scheduleAnchor) / 86400000);
if (dayIndex < 0 || dayIndex % 2 !== 0) {
  console.log(JSON.stringify({ status: "not_scheduled_today", anchor_utc: "2026-12-22T11:00:00Z", interval_hours: 48 }));
  process.exit(0);
}
const capturedAt = new Date().toISOString();
async function getJson(url, source) {
  const response = await fetch(url, { headers: { accept: "application/json", "user-agent": "VilanovaGroup-CultureRadar/1.0 (public research prototype)" }, signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(source + " returned HTTP " + response.status);
  return response.json();
}
const bookQueries = [
  { key:"argentina", label:"Búsqueda de catálogo relacionada con Argentina", q:"subject:Argentina bestseller books" },
  { key:"latin_america", label:"Búsqueda de catálogo relacionada con América Latina", q:"subject:Latin America books" },
  { key:"international", label:"Búsqueda de catálogo internacional", q:"bestseller international books" }
];
const bookResults = [];
const sourceErrors = [];
for (const item of bookQueries) {
  const url = new URL("https://www.googleapis.com/books/v1/volumes");
  url.searchParams.set("q", item.q);
  url.searchParams.set("maxResults", "20");
  url.searchParams.set("orderBy", "relevance");
  url.searchParams.set("printType", "books");
  let data;
  try { data = await getJson(url, "Google Books"); }
  catch (error) { sourceErrors.push({source:"Google Books", group:item.key, message:String(error.message).slice(0,180)}); bookResults.push({key:item.key,label:item.label,provider:"Google Books public catalog API",result_count:null,ranking:null,note:"Source unavailable in this execution; no ranking inferred.",candidates:[]}); continue; }
  bookResults.push({
    key:item.key, label:item.label, provider:"Google Books public catalog API",
    result_count:data.totalItems ?? 0,
    ranking:null,
    note:"Resultados por relevancia del catálogo; no son ventas ni lecturas verificadas.",
    candidates:(data.items ?? []).map(book=>({
      title:book.volumeInfo?.title ?? null,
      authors:book.volumeInfo?.authors ?? [],
      published_date:book.volumeInfo?.publishedDate ?? null,
      publisher:book.volumeInfo?.publisher ?? null,
      categories:book.volumeInfo?.categories ?? [],
      catalog_url:book.volumeInfo?.infoLink ?? null,
      source_region:"unclassified"
    }))
  });
}
const date = new Date();
const from = new Date(date.getTime() - 14*86400000).toISOString().slice(0,10);
const openAlexUrl = new URL("https://api.openalex.org/works");
openAlexUrl.searchParams.set("search", "philosophy artificial intelligence ethics");
openAlexUrl.searchParams.set("filter", "from_publication_date:"+from+",type:article");
openAlexUrl.searchParams.set("sort", "publication_date:desc");
openAlexUrl.searchParams.set("per-page", "50");
openAlexUrl.searchParams.set("select", "id,doi,title,publication_date,language,authorships,primary_location,biblio");
let academic = { results: [] };
try { academic = await getJson(openAlexUrl, "OpenAlex"); }
catch (error) { sourceErrors.push({source:"OpenAlex", message:String(error.message).slice(0,180)}); }
const papers = (academic.results ?? []).map(work=>({
  title:work.title ?? null,
  published_date:work.publication_date ?? null,
  language:work.language ?? "not_provided",
  doi:work.doi ?? null,
  openalex_id:work.id ?? null,
  landing_page:work.primary_location?.landing_page_url ?? work.doi ?? work.id ?? null,
  journal:work.primary_location?.source?.display_name ?? null,
  authors:(work.authorships ?? []).map(a=>a.author?.display_name).filter(Boolean).slice(0,10)
}));
const report = {
  product:"Radar AI for Culture Business",
  generated_at:capturedAt,
  timezone_display:"America/Argentina/Buenos_Aires",
  status:sourceErrors.length ? "partial_or_unavailable_sources" : "catalog_discovery_and_paper_search",
  source_errors:sourceErrors,
  books:{source:"Google Books public catalog API", groups:bookResults, limitation:"No sales, lending, reading or country-level popularity data is inferred. Catalog relevance is not a bestseller or most-read ranking."},
  papers:{source:"OpenAlex Works API", query:"philosophy artificial intelligence ethics", published_since:from, result_count:papers.length, items:papers, retrieval_status:sourceErrors.some(e=>e.source==="OpenAlex")?"unavailable":"ok", limitation:"Search results are discovery candidates, not a claim that a paper is globally influential or generating broad discussion. Language follows provider metadata."},
  cultural_consumption:{status:"not_measured", note:"No licensed or authoritative comparable audience/consumption dataset is configured. Books/catalog searches do not measure cultural consumption."},
  region_classification:{status:"not_available", note:"Publication region is not inferred from search terms or language; a verified publisher and origin registry is needed to separate regional from international works."},
  limitations:[
    "Google Books relevance order is not a readership or sales ranking.",
    "OpenAlex search coverage, metadata and language labels can be incomplete.",
    "The search does not measure global discussion, citations over time, or cultural audience size."
  ]
};
const out=resolve(process.cwd(),"artifacts/culture-radar");
mkdirSync(out,{recursive:true});
writeFileSync(resolve(out,"radar-ai-culture-business.json"),JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({status:report.status,book_candidates:bookResults.reduce((n,g)=>n+g.candidates.length,0),paper_candidates:papers.length,captured_at:capturedAt},null,2));
