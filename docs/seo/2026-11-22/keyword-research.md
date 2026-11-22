# Keyword research and query-to-page ownership — 22 Nov 2026

Status: **provisional** (no first-party Search Console or Bing data, and no keyword-volume
tool, so demand is inferred from result-set saturation, not measured). Owner: `seo-research`
via the `seo` router. Next destination: [action-plan.md](action-plan.md).

## Decision this supports

Which query families each dripmetric.com page should own, which high-volume families the
site must work towards even though it cannot win them yet, and which gaps need new pages —
all inside the founder's settled constraints (general public pages, no prices, no exact
rules, research links only where checkable).

## Evidence and limits

- Live capture of all seven pages: [evidence/live-capture.json](evidence/live-capture.json)
  (22 Nov 2026, 11:30 UTC).
- Result-set observations from a web search tool on 22 Nov 2026, US English, engine not
  disclosed by the tool. They show which sites and page types answer each family today; they
  are not Google rankings and not stable. Every source named below was returned by those
  searches; none was re-crawled.
- **Missing:** Search Console and Bing Webmaster Tools data (founder accounts), keyword
  volumes, device and country splits. Absence of data does not remove a family from the
  plan; it changes how progress will be measured.

## Two tracks

### Leadership track (high-demand families the site must work towards)

| ID  | Query family                                                   | Owner page                                                        | What answers it today (22 Nov)                                        | Gap                                                                | Route                                                                                                    |
| --- | -------------------------------------------------------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| H1  | trial-to-paid conversion rate, free trial conversion benchmark | `/guides/trial-to-paid-conversion`                                | ChartMogul's 2026 report, Userpilot (many posts), Baremetrics, Arcade | Authority; the page cites the same primary report the leaders cite | Earn citations and links (authority lane); keep figures dated                                            |
| H2  | product-qualified lead, PQL score, PQL scoring                 | `/buying-intent`                                                  | Long how-to guides: ProductLed, Paddle, Shopify, Hightouch, Clearbit  | Page is now deliberately short (396 words)                         | **Founder decision D2**: a general PQL guide (no Dripmetric rules) or stay short                         |
| H3  | PostHog alternatives                                           | none (listicle intent)                                            | Amplitude, PostHog, Better Stack, Mixpanel, Userpilot, Tiny Startups  | A roundup by Dripmetric would be self-serving                      | Inclusion in third-party roundups (authority lane); `/compare/posthog` owns "Dripmetric vs PostHog" only |
| H4  | revenue leakage (SaaS)                                         | `/leaks` (disambiguation only)                                    | Billing vendors: Zuora, Salesforce, Chargebee, Maxio, Orb, Lago       | Different meaning: earned-but-uncollected money                    | Do not chase billing intent; own the distinction (fixed: FAQ added)                                      |
| H5  | SaaS activation rate benchmark                                 | **none**                                                          | Userpilot report and posts, PayPro Global, Amplitude benchmarks       | Content gap                                                        | New sourced guide (content program, A11)                                                                 |
| H6  | where trial users drop off / funnel drop-off                   | `/guides/trial-to-paid-conversion#where-trials-leak` (supporting) | Sprig, Userpilot, PostHog guides, Mouseflow, Appcues                  | Section, not a page                                                | Candidate guide (A11)                                                                                    |

### Nearer-term track (winnable sooner)

| ID  | Query family                                                              | Owner page                              | Observation                                                                                                                          | Blocker / action                                              |
| --- | ------------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| N1  | dripmetric, what is Dripmetric, is Dripmetric an email tool               | `/` (FAQ answers both)                  | The search returned the **old npm package** (via pkgstats) describing a drip-email SDK with v1 prices; dripmetric.com did not appear | Fix the conflicting sources (A5, A6, A8) and get indexed (A7) |
| N2  | Dripmetric vs PostHog                                                     | `/compare/posthog`                      | Page live, dated, sourced                                                                                                            | Index and corroborate                                         |
| N3  | revenue leak detection tool for SaaS, find revenue leaks in a SaaS funnel | `/` and `/leaks`                        | Small tools: LeakGuard AI and LeakIQ (Capterra, GetApp), Reecova (Stripe), ThriveStack, Product Hunt launches                        | Directory presence (A12)                                      |
| N4  | alert when a trial user goes quiet (Slack)                                | `/leaks#high-intent-quiet` (supporting) | Recipes from Courier, Zapier, Userflow, optif.ai                                                                                     | Candidate how-to guide (A11)                                  |
| N5  | involuntary churn, failed payments share of churn                         | `/leaks#research` (supporting)          | Recurly benchmarks; billing vendors                                                                                                  | Candidate guide (A11)                                         |
| N6  | install dripmetric, dripmetric npm                                        | `/docs`                                 | npm still serves the v1 package and README                                                                                           | A6 (npm deprecate), SDK v3 before the first invite            |

## Cannibalisation check

`/` owns the brand and the category promise; `/leaks` owns the definition and the list of
nine; `/buying-intent` owns the score concept; the guide owns benchmarks; `/compare/posthog`
owns the head-to-head. No two pages target the same primary family. No change needed.

## Declined

- A "best PostHog alternatives" page written by Dripmetric: self-serving roundups are the
  kind of page the leaders already own and readers discount; inclusion in independent ones
  is the honest route.
- Chasing "revenue leakage" billing intent: the product does not do billing reconciliation.
- Keyword-density or word-count targets: not used.

## Refresh trigger

Re-run when Search Console has 28 days of data for the new site, or by 22 Feb 2027.
