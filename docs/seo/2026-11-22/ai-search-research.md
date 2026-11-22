# AI-search research: source landscape, question map, source register — 22 Nov 2026

Status: **blocked for engine observations; source landscape completed.** Owner:
`ai-search-research` via the `seo` router. The formal Research Pack (`research-pack.json`) was
not produced: it requires dated, hash-pinned captures of real engine answers, and this
environment has no signed-in access to ChatGPT, Perplexity, Gemini, Copilot or Google AI
Overviews / AI Mode. Producing one without them would be invented evidence. The founder's
monthly check ([measurement-baseline.md](measurement-baseline.md)) is the route to real
observations. Downstream AEO/GEO work is therefore labelled provisional.

## Scope

Locale: English (US results from the search tool). Entities: Dripmetric (the v2
revenue-leak detector at dripmetric.com); the retired v1 Dripmetric / OnboardFlow drip-email
tool (same name, conflicting description); Drip (an unrelated email company the name
suggests). Audience: founders of small self-serve SaaS products.

## What AI answers will find today (observed sources, 22 Nov 2026)

| Question                                                                                   | Sources the search returned                                                   | What they say about Dripmetric                                                                                                                                          |
| ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "dripmetric"                                                                               | pkgstats.com mirror of the npm package `dripmetric` 2.0.0                     | "Official SDK… tracks onboarding steps and automates drip emails", a free tier of 20 emails a day, "choose Enterprise" at dripmetric.com — **all v1, all wrong for v2** |
| "dripmetric.com revenue-leak detector self-serve SaaS"                                     | Competitors only (LeakGuard AI, LeakIQ, Reecova, Zuora, Ordway)               | Nothing: the tool said it found no mention of dripmetric.com                                                                                                            |
| Category questions (revenue leak tools, trial drop-off, PQL scoring, PostHog alternatives) | Vendor blogs and directories (see [keyword-research.md](keyword-research.md)) | Dripmetric absent                                                                                                                                                       |

Interpretation (inference, not observation): an engine asked "What is Dripmetric?" today is
most likely to describe the v1 drip-email SDK, because that is the only description it can
retrieve. The site now says the opposite everywhere it can; the conflicting sources are
outside the repository.

## Question map (supported questions → answer-bearing document)

| Question                                                  | Canonical page and section                                                                 | Markdown answer                                                              |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| What is Dripmetric?                                       | [/](https://dripmetric.com/) FAQ "What is Dripmetric?"                                     | [index.md](https://dripmetric.com/index.md)                                  |
| Is Dripmetric an email or drip tool?                      | [/](https://dripmetric.com/) FAQ                                                           | [index.md](https://dripmetric.com/index.md)                                  |
| Who is Dripmetric for?                                    | [/](https://dripmetric.com/) FAQ                                                           | [index.md](https://dripmetric.com/index.md)                                  |
| What is a revenue leak in a SaaS funnel?                  | [/leaks#faq](https://dripmetric.com/leaks#faq)                                             | [leaks.md](https://dripmetric.com/leaks.md)                                  |
| Is a revenue leak the same as revenue leakage in billing? | [/leaks#faq](https://dripmetric.com/leaks#faq) (added 22 Nov, not yet released)            | [leaks.md](https://dripmetric.com/leaks.md)                                  |
| What is a product-qualified lead?                         | [/buying-intent#faq](https://dripmetric.com/buying-intent#faq)                             | [buying-intent.md](https://dripmetric.com/buying-intent.md)                  |
| Dripmetric vs PostHog                                     | [/compare/posthog](https://dripmetric.com/compare/posthog)                                 | [compare/posthog.md](https://dripmetric.com/compare/posthog.md)              |
| What is a good trial-to-paid conversion rate?             | [/guides/trial-to-paid-conversion](https://dripmetric.com/guides/trial-to-paid-conversion) | [the guide's .md](https://dripmetric.com/guides/trial-to-paid-conversion.md) |
| How do I install Dripmetric?                              | [/docs](https://dripmetric.com/docs)                                                       | [docs.md](https://dripmetric.com/docs.md)                                    |
| **How much does Dripmetric cost?**                        | **No answer on the site** (founder's no-pricing rule)                                      | none — see decision D1 in [action-plan.md](action-plan.md)                   |
| **Who makes Dripmetric?**                                 | **No answer** (no About page or named people)                                              | none — decision D3                                                           |

## Source register (figures the site relies on)

| Claim on the site                                                 | Source                                                                                                                                       | Type                | Last read at source | Re-confirmed           |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ------------------- | ---------------------- |
| Average activation rate 37.5% across 62 B2B SaaS companies        | [Userpilot, SaaS Product Metrics Benchmark Report 2025](https://userpilot.com/saas-product-metrics/)                                         | Vendor benchmark    | 4 Nov 2026          | Search summary, 22 Nov |
| Median free-to-paid conversion 8%; card-required trials about 30% | [Kyle Poyar with ChartMogul and ProductLed, The SaaS Conversion Report](https://chartmogul.com/reports/saas-conversion-report/) (4 Feb 2026) | Survey report       | 8 Nov 2026          | Search summary, 22 Nov |
| About a third of SaaS churn is failed payments                    | [Recurly, churn rate benchmarks](https://www.recurly.com/research/churn-rate-benchmarks) (July 2026 data)                                    | Vendor benchmark    | 11 Nov 2026         | Not re-read            |
| PostHog features and docs                                         | posthog.com docs pages cited on `/compare/posthog`                                                                                           | Primary vendor docs | 8 Nov 2026          | Re-check by Feb 2027   |

Declined as sources: OpenView's product-qualified-lead research (pages now serve an empty
template or 404, checked 21 Nov); unsourced statistics pages (amraandelma.com,
visionary-marketing.co.uk) that state figures without a method.

## Gaps (each needs an owner)

1. No engine answer captures for any engine/surface — founder monthly check.
2. No Bing or Google index status for the new pages — founder's Webmaster Tools / Search Console.
3. Product Hunt "OnboardFlow" listing not re-checked today (listed in LAUNCH.md §4).
4. Platform-controls registry in the suite is older than 45 days for change notification and
   protocol capabilities; no new crawler or protocol control is recommended from it.
