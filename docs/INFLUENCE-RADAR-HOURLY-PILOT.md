# INFLUENCE RADAR AI — Hourly discovery pilot
**Status:** scheduled news-discovery pilot; candidates are not verified influence facts.
## What runs
The GitHub Actions workflow `.github/workflows/influence-radar-hourly.yml` runs hourly at minute 17 and can also be started manually. It queries the public GDELT DOC 2.0 index for Spanish-language, Argentina-sourced news mentioning influencers, creators, streamers, YouTubers, public figures or brand ambassadors, over a rolling 24-hour window.
## Outputs
Each successful run uploads a 14-day workflow artifact containing:
- `discovery-candidates.json`: normalized GDELT results with original source URLs and provider-seen timestamps.
- `human-review-queue.json`: stable candidate IDs and six pending human-review steps.
- `human-review-queue.csv`: spreadsheet-friendly candidate list.
## Strict limits
GDELT is a news discovery index, not a social listening feed, popularity measure, reach provider or endorsement verifier. Provider-seen time is not publication time. All candidates remain unreviewed and are not imported into the Evidence Ledger. No people, sponsorships, endorsements, audience metrics, sentiment or influence scores are inferred. The workflow does not scrape publisher pages or social platforms, access private accounts, or bypass provider limits.
## Next production steps
1. Review candidates against the original publisher pages and record publication timestamps.
2. Add verified public identities to the Argentina influencer directory using official cross-links or authoritative sources.
3. Promote only manually reviewed claims into the Evidence Ledger.
4. Build a public radar interface backed by the latest reviewed snapshot.
5. Evaluate authorized platform analytics and licensed social-listening providers only when access and budget are approved.
## How to inspect a run
Open the repository's **Actions** tab, select **INFLUENCE RADAR AI — Hourly discovery**, open a completed run, then download its `influence-radar-N` artifact. The JSON is the full evidence queue; the CSV is for sorting and review.
