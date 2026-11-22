# Decision record — SEO, AEO and GEO audit, 22 Nov 2026

- **Decision owner:** the founder.
- **Request:** "Run the SEO, GEO and AEO check. The goal is to top ChatGPT and AI searches and
  rank well on Google."
- **Scope:** dripmetric.com, the seven canonical pages and their Markdown copies, plus the
  sources outside the site that describe Dripmetric.
- **Settled constraints:** public pages stay general (no exact rules, thresholds, intent points
  or event list); no prices; text only, no made-up scenarios; research links only where
  checkable; plain language (docs/decisions.md, 2026-11-18 and 2026-11-21).
- **Desired end state:** every source an engine can retrieve describes v2 Dripmetric the same
  way; the site is indexed and answers its questions directly; a content and authority program
  works towards the head terms.

## Authorization states

| Phase                                                | State                                                                                                                                                   |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Audit (read-only, live)                              | Done                                                                                                                                                    |
| Implementation                                       | **Pending.** A1–A4 are prepared as a patch on branch `claude/admiring-keller-lw1ixo`, presented for approval; the request was for a check, not a change |
| Release (merge, deploy)                              | Pending — founder merges                                                                                                                                |
| Provider operations (IndexNow, Search Console, Bing) | Pending — founder's accounts                                                                                                                            |

## Acceptance and rollback

Per action in [action-plan.md](action-plan.md). Every prepared change is one commit; reverting it
restores the previous state with no URL, redirect or directive change.

## Status model

`implemented-locally`: A1–A4 (patch, awaiting approval) · `delivered-and-verified`: none yet ·
`provider-outcome-pending`: indexing of the new site, the npm and onboardflow changes, all AI
answers.
