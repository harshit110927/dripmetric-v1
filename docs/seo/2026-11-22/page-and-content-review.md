# Page and content review — 22 Nov 2026

Status: **completed**; one content change **implemented locally** (C1), four items need a
founder decision. Owners: `seo-page` and `seo-content`. Evidence:
[evidence/live-capture.json](evidence/live-capture.json). Constraints honoured: public pages
stay general, no prices, no exact rules, research links only where checkable, plain language.

## Search-result presentation (live, 22 Nov)

| Page                               | Title                                                         | Meta description                                                             | H1                                                 | Verdict                              |
| ---------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------ |
| `/`                                | Dripmetric — Revenue-leak detection for self-serve SaaS       | Shows where your signup funnel leaks revenue… No billing integration.        | See where your signup funnel leaks revenue.        | Unique, specific, matches the page   |
| `/leaks`                           | The nine revenue leaks in a SaaS signup funnel — Dripmetric   | The nine places a self-serve SaaS loses revenue… and the research behind it. | The nine revenue leaks in a self-serve SaaS funnel | Good                                 |
| `/buying-intent`                   | What a buying-intent (PQL) score is — Dripmetric              | …what it is, why it matters and how Dripmetric uses it.                      | What a buying-intent score is                      | Good for the current scope; see D2   |
| `/docs`                            | Install Dripmetric: quickstart, SDKs and paid events          | Install with npm in about 10–15 lines…                                       | Install Dripmetric                                 | Good                                 |
| `/guides/trial-to-paid-conversion` | Trial-to-paid conversion rate: 2026 benchmarks and formula    | Median free-to-paid conversion is 8%; card-required trials about 30%…        | …benchmarks, formula and where trials leak         | Strong: the answer is in the snippet |
| `/compare/posthog`                 | Dripmetric vs PostHog: revenue leaks or all-in-one analytics? | …A fair, dated comparison, and how to use both.                              | Dripmetric vs PostHog                              | Good                                 |
| `/privacy`                         | Privacy on dripmetric.com — Dripmetric                        | No cookies, no analytics…                                                    | Privacy on dripmetric.com                          | Good                                 |

Every page has a unique title and description that names the page and its use. Site name,
favicon and canonical are consistent. No copy change is needed for search presentation.

## Content findings

**C1 — implemented locally.** Search results use "revenue leakage" for a billing problem
(money earned but not collected: Zuora, Salesforce, Chargebee, Maxio, Orb, Lago). Dripmetric's
"revenue leak" means a likely buyer who stops. Without saying so, an answer engine can merge
the two. Added to `/leaks` FAQ: "Is a revenue leak the same as revenue leakage in billing?"
— a general, plain-language distinction with no rules or prices. **Please review the wording.**

**C2 — the pages are now short by design.** `/leaks` (≈730 words rendered) and
`/buying-intent` (≈550) answer their own questions clearly, but the long how-to guides that
currently answer "product-qualified lead" are several times longer and teach a method. Short
pages can still win brand and definition questions; they are unlikely to win the head terms.
The way to compete without revealing Dripmetric's rules is **separate, general educational
guides** that cite research — see the content program (A11) and decision D2.

**C3 — "How much does it cost?" has no answer.** It is one of the 20 prompts in the
founder's measurement list, and the only public source that answers it today is the old npm
README with v1 prices. With nothing on the site, an engine may repeat those. Decision D1.

**C4 — "Who makes Dripmetric?" has no answer.** Articles are authored by the organisation;
there is no About page and no named person. Engines and readers use named, accountable
authors as a trust signal. Decision D3 (privacy and personal-brand choice for the founder).

**C5 — research section repeats on three pages** (`/`, `/leaks`, `/buying-intent`) with the
same three findings. That is consistent and correct, and short. No change.

## Founder decisions

- **D1** — Add an FAQ "How much does Dripmetric cost?" answering only that it is free in
  private beta? / pricing comes at launch? (wording is the founder's; it would be the first
  mention of pricing since the no-pricing rule).
- **D2** — Expand `/buying-intent` into a general guide to product-qualified leads (what
  signals teams use, how to define one, how to check it against who paid — citing research,
  never Dripmetric's points), or keep it short and put that guide on its own URL later.
- **D3** — An About page with the founder's name, role and why they built it, plus a named
  author on guides — or stay organisation-only.
- **D4** — Approve topics for the content program (A11).
