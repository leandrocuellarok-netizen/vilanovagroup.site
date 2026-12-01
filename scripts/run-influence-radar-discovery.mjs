import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createGdeltDocClient } from "./gdelt-doc-adapter.mjs";
import { buildMediaReviewQueue } from "./build-media-review-queue.mjs";

const query = '(influencer OR "creador de contenido" OR streamer OR youtuber OR "figura pública" OR "embajador de marca" OR Luzu OR OLGA OR "Ángel de Brito" OR Intrusos OR "Nenas del Cielo" OR "Fuerza") sourcecountry:ARG sourcelang:Spanish';
const client = createGdeltDocClient();
const discovery = await client.search({ query, timespan: "24h", maxRecords: 250, sort: "DateDesc" });
const queue = buildMediaReviewQueue(discovery);
const capturedAt = new Date().toISOString();

const sourceRegistry = [
  { name: "Seenka", url: "https://www.seenka.com/", role: "Licensed cross-media ad intelligence, social listening, streaming and ad monitoring", access: "public reports; product data requires authorized account/license" },
  { name: "Cámara Argentina de Anunciantes · Seenka streaming report", url: "https://anunciantes.org.ar/seenka-tv-streaming-reporte-de-publicidad/", role: "Historical benchmark for PNT and streaming brand appearances", access: "public report; 2024 baseline, not a current 24h feed" },
  { name: "HypeAuditor / CAA", url: "https://anunciantes.org.ar/hypeauditor-estado-del-marketing-de-influencers/", role: "Influencer market and creator performance research", access: "public summary; detailed analytics subject to provider access" },
  { name: "Heepsy Argentina Instagram rankings", url: "https://www.heepsy.com/es/buscar-influencers/instagram/argentina", role: "Public ranking and creator discovery", access: "public directory; validate metric timestamp and methodology" },
  { name: "Hafi Argentina Instagram rankings", url: "https://hafi.pro/top/most-followed-instagram/argentina", role: "Follower ranking and public creator analytics", access: "public ranking; independent cross-check required" },
  { name: "SocialRex Argentina Instagram rankings", url: "https://socialrex.com/es/top-instagram-in-ar/", role: "Public follower and engagement comparison", access: "public ranking; reconcile ranking scope/date" },
  { name: "IAB Argentina / Kantar", url: "https://www.iabargentina.com.ar/noticia-186.php", role: "Consumer advertising preferences and market research", access: "public summaries and reports" },
  { name: "Chequeado · Influencers libertarios", url: "https://chequeado.com/investigaciones/quienes-son-los-influencers-libertarios-que-dan-la-batalla-cultural-en-redes-y-milei-recibio-en-casa-rosada/comment-page-1/", role: "Contextual research on public political creator networks", access: "public reporting; distinguish claims from source evidence" },
  { name: "Ángel de Brito / LAM", url: "https://www.youtube.com/results?search_query=Angel+de+Brito+LAM+America+TV", role: "Public clips and entertainment commentary discovery", access: "public clips; verify original channel and date" },
  { name: "Intrusos / América TV", url: "https://www.youtube.com/results?search_query=Intrusos+America+TV", role: "Public entertainment program clips and commentary discovery", access: "public clips; verify original channel and date" }
];

const watchlist = {
  streaming_channels: ["Luzu TV", "OLGA", "Urbana Play", "Vorterix", "Gelatina", "Neura", "Bondi Live", "Blender", "Carnaval Stream"],
  entertainment_programs: ["LAM", "Intrusos"],
  public_topics: ["Nenas del Cielo", "Fuerza", "Libertad Avanza", "creadoras de contenido para adultos"],
  advertising_formats: ["PNT", "host-read", "zócalo", "placa", "mención", "integración", "auspicio", "sorteo", "código afiliado", "canje", "contenido patrocinado"]
};

const limitations = [
  "GDELT is a news discovery index, not a real-time social listening, Instagram/X analytics, streaming player capture, or ad-verification provider.",
  "No complete capture of ephemeral live advertisements is claimed. Live-stream PNT, lower-thirds and brand bumpers require a licensed monitoring provider or authorized data feed.",
  "Instagram and X follower counts and post metrics are not scraped. Use official/authorized APIs or provider exports; otherwise keep only dated public ranking references as contextual benchmarks.",
  "A brand mention is not automatically a paid collaboration. Mark format and commercial status as unreviewed unless explicit disclosure or independent proof exists.",
  "The labels “Nenas del Cielo” and “Fuerza” are monitored as public search terms; their meaning must be reviewed from context, not assumed.",
  "Never infer an individual's political affiliation from adult-content work, identity, relationships, or audience. Report only explicit public statements and observable public network interactions.",
  "Do not identify minors or infer age. The adult-creator category is limited to publicly self-identified adult creators with unambiguous adult status."
];

const outputDir = resolve(process.cwd(), "artifacts/influence-radar");
mkdirSync(outputDir, { recursive: true });

const enrichedQueue = {
  ...queue,
  captured_at: capturedAt,
  scope: "Argentina · rolling 24 hours",
  watchlist,
  source_registry: sourceRegistry,
  integration_requirements: [
    { provider: "Seenka or equivalent licensed provider", purpose: "Real-time streaming advertising, PNT, social listening and cross-media ad verification", secret_placeholders: ["SEENKA_API_KEY"], status: "not_configured" },
    { provider: "Meta authorized API/provider", purpose: "Public professional account insights and approved creator analytics", secret_placeholders: ["META_APP_ID", "META_APP_SECRET", "META_ACCESS_TOKEN"], status: "not_configured" },
    { provider: "X API or licensed social-listening provider", purpose: "Public posts and trend/query monitoring", secret_placeholders: ["X_BEARER_TOKEN"], status: "not_configured" }
  ],
  limitations,
  review_policy: "All candidates remain unverified until a reviewer checks the original source, publication timestamp, author identity and claim evidence."
};

writeFileSync(resolve(outputDir, "discovery-candidates.json"), JSON.stringify(discovery, null, 2) + "\n");
writeFileSync(resolve(outputDir, "human-review-queue.json"), JSON.stringify(enrichedQueue, null, 2) + "\n");
const csvCell = value => '"' + String(value ?? "").replace(/"/g, '""') + '"';
const rows = [
  ["candidate_id","title","source_domain","source_url","provider_seen_at","publication_at","content_category","advertising_format","brand","creator_or_program","commercial_status","review_status"],
  ...queue.candidates.map(item => [item.candidate_id,item.title,item.source_domain,item.source_url,item.provider_seen_at ?? "", "", "needs_classification", "unknown", "", "", "unverified", "unreviewed"])
];
writeFileSync(resolve(outputDir, "human-review-queue.csv"), rows.map(row => row.map(csvCell).join(",")).join("\r\n") + "\r\n");
writeFileSync(resolve(outputDir, "source-registry.json"), JSON.stringify(sourceRegistry, null, 2) + "\n");
writeFileSync(resolve(outputDir, "coverage-limitations.json"), JSON.stringify({ captured_at: capturedAt, requested_window: "rolling 24h", status: "partial_public_web_discovery", limitations, integrations: enrichedQueue.integration_requirements }, null, 2) + "\n");
console.log(JSON.stringify({
  provider: "GDELT DOC 2.0 + public source registry",
  retrieved_at: discovery.retrieved_at,
  captured_at: capturedAt,
  requested_window: "24h",
  result_count: discovery.result_count,
  review_queue_count: queue.candidate_count,
  status: "awaiting_human_review",
  social_platform_metrics: "not_connected",
  live_stream_ad_capture: "requires_licensed_provider",
  output_files: ["discovery-candidates.json","human-review-queue.json","human-review-queue.csv","source-registry.json","coverage-limitations.json"]
}, null, 2));
