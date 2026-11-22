# Structured data and entity parity — 22 Nov 2026

Status: **completed**, no defects. Owner: `seo-schema`. Evidence: JSON-LD parsed from the live
capture ([evidence/live-capture.json](evidence/live-capture.json)).

## Inventory

| Page                                                   | Graph                                                                            |
| ------------------------------------------------------ | -------------------------------------------------------------------------------- |
| `/`                                                    | Organization, WebSite, WebPage, SoftwareApplication, FAQPage                     |
| `/leaks`, `/buying-intent`, `/docs`, guide, comparison | Organization, WebSite, TechArticle, BreadcrumbList, SoftwareApplication, FAQPage |
| `/privacy`                                             | none                                                                             |

All blocks parse; `@id`s are stable and connected (`#organization`, `#website`, `#software`).
`pnpm site:check` already fails if a FAQPage question is not visible on the page.

## Field-to-visible-truth check

- **Organization**: name, url, email, logo (`/icon-512.png`, 200), description, knowsAbout —
  all match visible text. No `sameAs`: correct, because Dripmetric has no profiles yet; the npm
  package still describes v1 and must not be linked until it is replaced.
- **SoftwareApplication**: BusinessApplication / Web, description matches the home page, **no
  `offers`** — correct under the no-pricing rule. It will not earn a software rich result
  (those need offers and real ratings); that is acceptable and must not be "fixed" with
  invented data.
- **TechArticle**: headline = H1, `datePublished` / `dateModified` match the visible
  "Reviewed … on" line and the inventory; author is the Organization (see decision D3).
- **FAQPage**: Google no longer shows FAQ rich results (since May 2026, recorded in
  LAUNCH.md); the markup stays because it describes visible content accurately.

## Entity parity with the Markdown copies

The `llms.txt` summary, `index.md`, the Organization/SoftwareApplication descriptions and the
home page now say the same thing: a revenue-leak detector for self-serve SaaS, nine kinds of
leak, a buying-intent score, alerts and a weekly report, no billing integration, private beta.
The one contradiction found (home share description, "Nine readable rules") is fixed locally
(technical T2).

## When to change it

Add `sameAs` once the founder creates the profiles they will maintain (LinkedIn, X, GitHub
organisation, and npm after v3 is published). Add a Person author only if decision D3 is yes.
