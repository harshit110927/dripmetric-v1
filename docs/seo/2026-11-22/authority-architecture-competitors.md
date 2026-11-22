# Authority, architecture, comparison page and agent tasks — 22 Nov 2026

Status: **completed** (architecture, comparison page, agent task); **authority completed with
a plan**, no backlink data. Owners: `seo-authority`, `seo-architecture`,
`seo-competitor-pages`, `seo-agentic`.

## Authority (no link-index access; public search evidence only)

Observed: no third-party page describes v2 Dripmetric. The only third-party sources for the
name describe v1 (npm/pkgstats, Product Hunt "OnboardFlow"). Competitors in "revenue leak
detection" hold free directory listings (LeakGuard AI and LeakIQ on Capterra and GetApp) and
Product Hunt / Indie Hackers launches; "PostHog alternatives" is answered by roundups (Tiny
Startups, Better Stack, cut-the-saas, SourceForge) and vendor pages.

Plan (honest, no paid links, no link schemes, no fake reviews):

1. Fix the wrong sources first (npm, onboardflow, Product Hunt) — corroboration of the wrong
   description is worse than none.
2. Free directory listings with the same one-sentence definition: Capterra / GetApp (free
   listing), SaaSHub, AlternativeTo (as an alternative to PostHog and Mixpanel, described
   accurately), Indie Hackers product page. Product Hunt as a new product at public beta.
3. Ask roundup authors for inclusion with two accurate sentences and a link to `/leaks` or
   `/compare/posthog` (Tiny Startups' PostHog alternatives page is a fit).
4. Earn citations for the benchmark guide: it already cites the primary ChartMogul report;
   offer it to people who write about trial conversion.
5. Reviews only from real beta users, later; never paid, never written in-house.

## Architecture

Seven pages; every page links to every other (from the live capture: each page has 5–6
internal in-links), header nav reaches the three main guides, the footer reaches all. No
orphans, no deep pages, no facets or pagination. The Markdown maps (`/sitemap.md`, topic maps)
mirror the same seven. New guides should be added to the footer "Guides" column and linked
from the section of `/leaks` or `/buying-intent` that raises their topic.

## Comparison page (`/compare/posthog`)

Dated ("as of November 2026"), sourced to PostHog's own docs, says when PostHog is the better
choice, recommends using both, and no longer quotes Dripmetric's rules. Fair and attributable.
Re-check PostHog facts by February 2027. Next comparisons (LAUNCH.md §6): Mixpanel, Amplitude
— same format.

## Agent task: join the waitlist

An AI agent can complete the one task on the site: a single labelled email field, a submit
button, server answers in plain JSON (`waitlist_closed`, `email_invalid`, `{"ok":true}`) and a
readable page without JavaScript. The honeypot is `aria-hidden`; accessibility checks pass in
both themes and widths. No authentication or consent wall. No defect.
