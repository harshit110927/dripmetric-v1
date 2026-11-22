# Measurement: what to record, and when — 22 Nov 2026

Status: **blocked** (needs the founder's accounts and signed-in AI apps). Owners:
`seo-performance` (search data) and `ai-visibility-monitor` (AI answers). The two are kept
apart: never blend them into one score, and never read a change as caused by a fix.

## Search (Google Search Console, Bing Webmaster Tools)

Baseline: the day the new site is confirmed indexed. First comparison: 28 days later.

Record per page, per week: impressions, clicks, CTR, average position (as a trend, not a rank),
and the queries containing "dripmetric". Also record the index status of the seven URLs
(URL Inspection) and whether the old v1 snippet still shows for `site:dripmetric.com`.

Bing additionally: the AI Performance report (citations and grounding queries for Copilot),
weekly.

## AI answers (monthly, by hand)

Use the 20 prompts in `apps/site/LAUNCH.md` §7, unchanged, so months compare. For each engine
(ChatGPT with search on, Perplexity, Google AI Mode, Gemini, Microsoft Copilot, Claude with web
search on), record one row per prompt:

| Date | Engine and mode | Prompt # | Dripmetric mentioned? | Described correctly? (v2 / v1 / mixed) | URL cited | Notes |
| ---- | --------------- | -------- | --------------------- | -------------------------------------- | --------- | ----- |

Answers vary between runs; read the trend over months, not one result. The baseline run is
worth doing **before** the external fixes land (npm, onboardflow), so the change is visible.

## What would count as progress

- Brand prompts (1–4) describe v2, not v1, and cite dripmetric.com.
- Category prompts (5–20) mention Dripmetric at all; then, which page is cited.
- Search Console shows impressions for the guide and `/leaks` beyond brand queries.

None of these is guaranteed by any change on the site.
