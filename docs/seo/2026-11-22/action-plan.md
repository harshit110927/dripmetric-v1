# Action plan and roadmap — 22 Nov 2026

Status: **provisional action list** — no validated `seo-findings.json` / Optimization Brief
exists (engine observations are blocked), so this is not a formal `action-plan.json`.
**Approval: pending (founder).** Nothing here guarantees a ranking, mention, citation, visit or
sign-up. Owners: `seo-action-plan` and `seo-plan`. Decision record:
[decision-record.md](decision-record.md).

## A. Prepared patch — awaiting the founder's approval to merge

On branch `claude/admiring-keller-lw1ixo`. Each passed `pnpm site:check` and a rebuild locally.

| ID  | Change                                                                     | Files                                                      | Acceptance (local, passed)                            | Live verification after merge      | Rollback      |
| --- | -------------------------------------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------- | ---------------------------------- | ------------- |
| A1  | Sitemap `<lastmod>` generated from the inventory; check fails on drift     | `tools/build-markdown.mjs`, `public/sitemap.xml`           | `site:markdown --check` passes; dates match inventory | Live sitemap dates = inventory     | Revert commit |
| A2  | Home share description no longer says "readable rules"                     | `src/app/page.tsx`                                         | Built HTML shows new text                             | Live `og:` / `twitter:description` | Revert commit |
| A3  | 404 page sends `noindex` once                                              | `src/app/not-found.tsx`                                    | Built 404 has exactly one robots tag; check passes    | Live 404                           | Revert commit |
| A4  | `/leaks` FAQ: revenue leak vs billing revenue leakage (**review wording**) | `content/pages/leaks.md`, generated copies, inventory date | Check passes; FAQ in JSON-LD and Markdown             | Live `/leaks#faq`, `/leaks.md`     | Revert commit |

After merge: `pnpm site:indexnow --submit / /leaks` (founder; receipt only).

## B. Founder actions — highest impact, outside the repository

| ID  | Priority  | Action                                                                                                                                                                     | Why (evidence)                                                             | Done when                                                       |
| --- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------- |
| A5  | Critical  | Redirect `www.onboardflow.xyz` and `onboardflow.xyz` (308) to `https://dripmetric.com` in the dripmetric-site Vercel project; add the DNS record Vercel shows for the apex | Live 22 Nov: the www host serves the indexable v1 page; the apex fails TLS | Both answer 308 to dripmetric.com over valid HTTPS              |
| A6  | Critical  | `npm deprecate dripmetric@"<3.0.0" "This is the retired v1 drip-email SDK. Dripmetric v2: https://dripmetric.com/docs"` — no new release needed                            | The top search result for "dripmetric" is the npm v1 README (via pkgstats) | npm shows the deprecation banner; later, v3 replaces the README |
| A7  | Critical  | Google Search Console Domain property + sitemap + request indexing (/, /leaks, /docs first); Bing Webmaster Tools import + sitemap                                         | New pages not visible to the search tool; old Google snippet reported      | URL Inspection shows the new pages indexed                      |
| A8  | Important | Update or retire the Product Hunt "OnboardFlow" listing                                                                                                                    | Third-party source still describes v1 (LAUNCH.md §4)                       | Listing no longer describes drip email                          |
| A9  | Important | Create the profiles you will maintain (LinkedIn, X, GitHub org); send the URLs                                                                                             | Organization has no `sameAs`; no third-party identity                      | Profiles live → `sameAs` added (repo change)                    |
| A12 | Important | Free directory listings (Capterra/GetApp, SaaSHub, AlternativeTo, Indie Hackers); roundup outreach (e.g. Tiny Startups' PostHog alternatives); Product Hunt at public beta | No third-party page describes v2; competitors are listed there             | Listings live with the same one-sentence definition             |

## C. Decisions only the founder can make

D1 pricing FAQ · D2 general PQL guide · D3 About page / named author · D4 guide topics.
Details in [page-and-content-review.md](page-and-content-review.md#founder-decisions).

## D. Content program (after D4) — general, sourced, no rules or prices

| ID   | Page                                                          | Owns (query family) | Sources to use                                                      |
| ---- | ------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------- |
| A11a | SaaS activation rate benchmarks (2026)                        | H5                  | Userpilot report, Amplitude benchmarks — dated, with definitions    |
| A11b | How to get alerted when a trial user goes quiet               | N4                  | Method-level only; links `/leaks#high-intent-quiet`                 |
| A11c | Involuntary churn: how much of churn is failed payments       | N5                  | Recurly benchmarks; clear that Dripmetric detects, does not recover |
| A11d | Dripmetric vs Mixpanel; Dripmetric vs Amplitude               | comparison          | Vendors' own docs, dated                                            |
| A11e | (if D2 = yes) Product-qualified leads for self-serve: a guide | H2                  | Research only, never Dripmetric's points                            |

Each new page: a file in `content/pages`, inventory row, `pages.ts` entry, route, then
`pnpm site:markdown`, `pnpm site:check`, merge, `pnpm site:indexnow --submit /new-path`.

## Roadmap (sequence, not dates — no capacity plan was supplied)

**Nearer-term track (brand and category accuracy).** 1) Merge A1–A4; 2) A5, A6, A7, A8 in the
same week; 3) baseline AI check ([measurement-baseline.md](measurement-baseline.md)); 4) A9,
A12; 5) Search Console comparison at 28 days.

**Leadership track (head terms H1–H6).** Starts now with foundations, runs for months:

1. decisions D2, D4; 2) one guide every one to two weeks (A11a first: no owner page today);
2. earn citations for the benchmark guide and new guides (authority); 4) review query data at
   28 and 90 days and adjust which guide comes next. Difficulty changes the pace, not the target.

## Declined

AI-crawler-specific rules; FAQ or schema added only for AI; self-written roundups; paid links
or reviews; word-count or keyword-density targets; any promised ranking or citation.
