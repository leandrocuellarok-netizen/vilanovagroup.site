# INFLUENCE RADAR AI — Daily discovery and evidence review

**Schedule:** Daily at 08:00, America/Argentina/Buenos_Aires (11:00 UTC), via GitHub Actions.

## Scope
The discovery workflow queries GDELT DOC 2.0 for Spanish-language, Argentina-sourced entertainment and creator coverage over a rolling 24-hour window. Query coverage includes creators, influencers, streamers, Luzu TV, OLGA, Ángel de Brito/LAM, Intrusos, and the requested public search terms “Nenas del Cielo” and “Fuerza”.

A source registry points reviewers to public market intelligence resources: Seenka, Cámara Argentina de Anunciantes, HypeAuditor, Heepsy, Hafi, SocialRex, IAB Argentina/Kantar and public reporting. These references are context/benchmarks, not proof of a current campaign.

## Outputs
Each successful daily run uploads a 14-day workflow artifact containing:
- `discovery-candidates.json`: original GDELT results.
- `human-review-queue.json`: candidate queue, source registry, watchlist, integrations and limitations.
- `human-review-queue.csv`: review spreadsheet.
- `source-registry.json`: public intelligence sources and what each contributes.
- `coverage-limitations.json`: coverage caveats and integrations not configured.

## Advertising taxonomy
Reviewers should distinguish paid PNT, host-read integrations, lower-thirds, sponsor bumpers, branded segments, giveaways, affiliate codes, disclosed gifts/canjes, and organic brand mentions. A brand mention is not automatically an advertisement. Store brand, creator/host, show, product category, disclosure, exact source URL, publication time, capture time, excerpt and review status.

## Strict limits and required integrations
GDELT is a news discovery index, not a social listening feed, popularity metric, Instagram/X analytics provider, streaming player recorder or advertisement verifier. Provider-seen time is not publication time. Ephemeral live ads require a licensed monitoring provider (for example Seenka) or an authorized data feed. Instagram and X analytics require official/authorized APIs or licensed exports. The pipeline uses placeholders only and does not invent credentials or metrics.

The workflow does not scrape login-gated services, bypass provider limits, infer political affiliation, or identify minors. Political analysis records only explicit public statements and observable public interactions. Adult-creator monitoring is restricted to public adult creators whose adult status is unambiguous; never infer affiliation from adult-content work.

All discoveries remain unverified until a human checks the original source, timestamp, account identity and claim. No influence score, endorsement or sponsorship status is inferred from a news mention.

## Market intelligence references
- Seenka: https://www.seenka.com/
- CAA streaming advertising report: https://anunciantes.org.ar/seenka-tv-streaming-reporte-de-publicidad/
- CAA / HypeAuditor influencer marketing: https://anunciantes.org.ar/hypeauditor-estado-del-marketing-de-influencers/
- Heepsy: https://www.heepsy.com/es/buscar-influencers/instagram/argentina
- Hafi: https://hafi.pro/top/most-followed-instagram/argentina
- SocialRex: https://socialrex.com/es/top-instagram-in-ar/
- IAB Argentina / Kantar: https://www.iabargentina.com.ar/noticia-186.php
- Chequeado, public creator network reporting: https://chequeado.com/investigaciones/quienes-son-los-influencers-libertarios-que-dan-la-batalla-cultural-en-redes-y-milei-recibio-en-casa-rosada/comment-page-1/

## Next production steps
1. Configure licensed Seenka or equivalent credentials for live ad and social-listening coverage.
2. Configure authorized Meta/X analytics access where permitted.
3. Add a reviewed creator directory with dated counts and platform/source methodology.
4. Promote only source-checked claims into the evidence ledger.
5. Build the public radar dashboard from reviewed snapshots, showing source and confidence.
