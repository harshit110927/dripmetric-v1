# Answer readiness (AEO) and entity/citation readiness (GEO) — 22 Nov 2026

Status: **provisional.** Owners: `seo-aeo` and `seo-geo`. The formal Optimization Briefs need a
validated Research Pack with real engine observations, which is blocked (see
[ai-search-research.md](ai-search-research.md)). These findings rest on the live page capture
and dated search observations only; none claims what an engine does or will cite.

## AEO — can a question be answered from the page alone?

| Question                                       | Where answered                                         | Finding                                                                            |
| ---------------------------------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| What is Dripmetric?                            | `/` FAQ, first sentence names the product and category | Complete, self-contained                                                           |
| Is it an email / drip tool?                    | `/` FAQ                                                | Complete; directly contradicts the v1 sources, which is what it must do            |
| Who is it for?                                 | `/` FAQ                                                | Complete                                                                           |
| What is a revenue leak?                        | `/leaks` intro and FAQ                                 | Complete                                                                           |
| Is that the same as billing "revenue leakage"? | `/leaks` FAQ                                           | **Was missing** (important: the dominant search meaning differs). Added locally    |
| What is a PQL / buying-intent score?           | `/buying-intent` intro and FAQ                         | Complete as a definition; thin as a how-to (decision D2)                           |
| Dripmetric vs PostHog                          | `/compare/posthog`                                     | Complete, dated, sourced, fair                                                     |
| Good trial-to-paid rate?                       | guide, first paragraph and FAQ                         | Complete, figures named with source and date                                       |
| How much does it cost?                         | nowhere                                                | **Missing** (important for accuracy: the only public answer is v1's) — decision D1 |
| Who makes it?                                  | nowhere                                                | **Missing** (minor for AEO, important for trust) — decision D3                     |

HTML and Markdown parity: every page's `.md` copy is generated from the same reviewed body
and checked by `pnpm site:check` on every build; parity holds.

## GEO — will the sources agree about the entity?

### Entity consistency (important)

On-site, consistent. Off-site, contradicted:

| Source                                                                                               | Says                                                     | Owner action                                            |
| ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------- |
| npm `dripmetric` 2.x README (mirrored by pkgstats.com, the top search result for the name on 22 Nov) | Drip-email SDK, v1 free-tier limits, "choose Enterprise" | `npm deprecate` now; publish v3 before the first invite |
| `www.onboardflow.xyz`                                                                                | The v1 page, indexable                                   | 308 to dripmetric.com                                   |
| Product Hunt "OnboardFlow" (per LAUNCH.md §4)                                                        | "mail dripping and cold mailing"                         | Update or retire                                        |
| Google's cached snippet (founder report)                                                             | "Automate SaaS Onboarding Emails"                        | Search Console: request indexing                        |

Until these change, the inference is that an engine asked about Dripmetric will most often
describe v1, because v1 is what the retrievable sources say.

### Evidence traceability and citation suitability

Every figure on the site names its publisher, report and date and links to it; see the source
register in [ai-search-research.md](ai-search-research.md). The pages are short, plain and
server-rendered, with a Markdown copy each, so a retrieved passage carries its own meaning.
This is readiness, not proof of citation.

### Source credibility and corroboration (important)

There is no independent source that describes v2 at all: no directory listing, review,
launch post, profile or article. Engines weigh corroboration from third parties; the site
cannot supply that itself. Owner: authority lane (A12).

### Documented engine controls

No crawler is blocked and all tested crawler user-agents receive the full page. No new
control is recommended: the suite's platform-controls registry is stale for this purpose,
and the current state is already "everything may crawl".

## Declined

Guarantees of mentions or citations; FAQ markup added for AI; "AI-only" facts; blocking or
special-casing AI crawlers; any statement that publishing `llms.txt` makes an engine cite.
