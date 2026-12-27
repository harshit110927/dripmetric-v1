# Decisions

Two parts. **Part 1 is settled by the founder and closed** — do not reopen; if one looks
wrong, say so in the milestone report and keep building as written. **Part 2** is the
engineering log: every choice I make, with date, choice, reason, in 2–5 lines.

---

## Part 1 — Settled product decisions (brief §3, copied 2026-10-28)

Numbers in brackets are decision numbers in the Observe spec.

| Topic                  | Settled answer                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repo                   | `harshit110927/dripmetric-v1`, branch `v2-observe`. Held only a README on 28 Oct 2026, so build fresh unless v1 code appears.                                                                                                                                                                                                                                                                                                                                                    |
| Free and paid          | The table in brief §2 (the "latest plan": segment splits are free).                                                                                                                                                                                                                                                                                                                                                                                                              |
| Database [1]           | Supabase Free now, plain Postgres features only, so leaving is a dump and a restore. **Backups: two more Supabase Free projects, each on its own account, written in turn by the worker at a fixed interval** (changed by the founder on 2026-12-11; replaces the M13 shadow copy). Switch triggers: storage > 400 MB of 500 MB, p95 dashboard query > 1 s, or a copy too big for a free backup project. **Gate: no real founder data until both backups hold a complete copy.** |
| Event table [3]        | The compact design (brief §4): dictionary-encoded event names, integer user keys, context stored once per session, ~215 bytes per event.                                                                                                                                                                                                                                                                                                                                         |
| Retention [4]          | Free keeps 90 days of raw events, paid keeps 13 months, daily summaries kept forever.                                                                                                                                                                                                                                                                                                                                                                                            |
| Alert channels [5]     | Instant masked alerts to Slack **or** Discord (founder's choice) plus an always-on in-app feed. Founders with neither get one email digest a day, only on days with alerts.                                                                                                                                                                                                                                                                                                      |
| Masking [6]            | A 6-character tag from an HMAC of the user id under a per-project secret; coarse times.                                                                                                                                                                                                                                                                                                                                                                                          |
| Intent score [7]       | Defaults in brief §8.2. The "didn't pay" window is a **manual per-project setting, default 14 days**. Leave `TODO(decision-7)` where the window is read. Do not build trial-aware logic.                                                                                                                                                                                                                                                                                         |
| Leaks [8]              | Defaults in brief §8.3: 24-hour stalls (adaptive per step once data exists), a 2-hour checkout window, 7 days quiet.                                                                                                                                                                                                                                                                                                                                                             |
| Paid event [9]         | **Required to finish setup**: `Subscription Started`, or a Stripe connection later. The dashboard works before it arrives; "intent but didn't pay" and potential revenue stay off, with a plain note, until it does.                                                                                                                                                                                                                                                             |
| Event matching [10]    | Built from day one: an event dictionary, an Inbox for unmapped events, AI-suggested mappings the founder confirms. Founders map to ~a dozen fixed meanings only.                                                                                                                                                                                                                                                                                                                 |
| Libraries [11]         | We build the **browser and Node libraries only**. We accept Segment's message format, so Segment's own open-source libraries (Python, Ruby, PHP, Go) work pointed at our host. Any other language uses plain HTTP.                                                                                                                                                                                                                                                               |
| No-code feeds [12]     | Adapters for Segment, RudderStack and PostHog.                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Consent [13]           | Where consent is required, the browser SDK stores nothing on the device and sends nothing — not even a config fetch — until `consent(true)`. Events wait in memory and go out only if consent arrives. Server events are unaffected.                                                                                                                                                                                                                                             |
| Potential revenue [14] | Always shown, with its formula on screen.                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Event catalog [16]     | Settled. Brief Appendix A is the list.                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Deferred               | Database choice at relaunch [2] and the tier-plan update [15]. Ignored.                                                                                                                                                                                                                                                                                                                                                                                                          |

### Settled stack (technical design D1–D6)

- Next.js on Vercel for the founder app. The public API starts as Next.js route handlers,
  but ingest code must be framework-agnostic so it can move to its own service later.
- Supabase Postgres, plain-SQL migrations. Postgres only: no ClickHouse. A per-user
  step-state table. Partition events by month later (pg_partman), not now.
- One always-on Node worker running pg-boss on the same Postgres. Keep pg-boss behind a
  thin queue adapter so it can be swapped.
- Server-only database access. Every query scoped by project through one helper, RLS on as
  a backstop. The browser never holds a database key.
- App-level envelope encryption (AES-256-GCM) for stored secrets and end-user emails, with
  a key id stored beside each ciphertext. Not Supabase Vault, not pgsodium.
- Our own system email (login links, alert digests, reports) through Resend.
- A small, cheap Anthropic model for event-mapping suggestions. Model id in config.
- Sentry plus structured JSON logs.
- TypeScript everywhere, strict mode. Ingest hot path: plain parameterised SQL, batched
  inserts, no ORM.

### Assumptions carried from the brief (§12), flagged for the founder

Working hours Mon–Fri 09:00–18:00 local · quiet hours 22:00–08:00 · a median needs 20
activations · the `optedOut` trait · timestamps more than 24 h in the future are rejected ·
the `type` property on `Checkout Started` · the two "didn't pay" counts (past the window,
still inside it) · the weekly subject counts users who reached high intent last week and
have not paid yet.

---

## Part 2 — Engineering decisions

### 2026-10-28 · Repo state: build fresh

`harshit110927/dripmetric-v1` on `main` is a single `README.md` (45 bytes, commit
`38c6ded`). No v1 SDK, no Next.js app, no cron. Brief Step 0 says: if still empty, build
fresh. Building fresh. Nothing from v1 was reused because there is nothing there.

### 2026-10-28 · Background pages: all reachable

All six claude.ai pages in brief Appendix C resolve and are readable through the Claude
Docs connector (they are Claude Docs documents, not plain artifacts). The Observe spec
`12g68usntWGs9pvMmS2QA2` has two tabs: the spec and the Event catalog. There is **no
Projects tool** in this session, so the project-document copies (`claude/*.md`) and the
PDF prints are not reachable — but every one of them has a live page that is, so nothing
is lost. I read them on demand, not up front.

### 2026-10-28 · Toolchain versions (verified against the npm registry today)

Node 22.22.0 · pnpm 10.28.0 · Docker 29.9.2 / Compose 5.6.1 · Postgres 16.15 client.
Checked today: `pg-boss` 12.38.0 (MIT, needs Node ≥ 22.12 — we have it) · `next` 16.4.3
(MIT) · `zod` 4.6.7 (MIT) · `vitest` 5.0.5 (MIT) · `pg` 8.23.1 (MIT) · `pino` 10.4.0 (MIT)
· `eslint` 10.13.0 (MIT) · `prettier` 3.9.10 (MIT) · `@playwright/test` 1.64.1 (Apache-2.0).

### 2026-10-28 · TypeScript pinned to 6.0.3, not 7.x

`typescript@latest` is 7.0.2 (the native compiler), but `typescript-eslint@8.72.1` still
peer-requires `typescript >=4.8.4 <6.1.0`. Linting a TS 7 codebase would be unsupported.
6.0.3 is the newest version inside that range, so we get current language features and a
working lint toolchain. Revisit when typescript-eslint ships TS 7 support.

### 2026-10-28 · No `ua-parser-js`: a 120-line parser of our own

`ua-parser-js@2.0.10` is **AGPL-3.0-or-later** — confirmed against the registry, exactly as
the brief warned. It cannot ship in the web app. We need only three facts (device type,
OS, browser + major version) and we prefer the low-entropy client hints when the browser
sends them, so the user-agent string is a fallback. A small parser of our own in
`packages/ingest/src/enrich/user-agent.ts` is MIT-clean, has no supply chain, and is
testable against fixtures. `bowser` (MIT) is the fallback if ours proves too weak.

### 2026-10-28 · Postgres driver: `pg` (node-postgres), not `postgres` (porsager)

`pg` is MIT; `postgres` is Unlicense (fine, but less common in audits). More important:
pg-boss is built on `pg`, so one driver and one pool serve both. `pg` only uses prepared
statements when a query is given a `name`, and we never name one — so the same code works
through Supabase's transaction pooler (port 6543), which does not support them. No ORM
anywhere; plain parameterised SQL through the scoped helper.

### 2026-10-28 · Test runner: vitest; lint: eslint flat config + prettier

Vitest 5 runs the same TypeScript the app does with no build step, has first-class
`vi.useFakeTimers` for the time-travel tests the engines need, and one config covers unit
and integration. ESLint 10 flat config with `typescript-eslint`. Prettier for formatting,
checked in CI so no diff is ever about whitespace.

### 2026-10-28 · Migrations: plain SQL files + a 60-line runner, no migration library

Settled decision D2 says plain-SQL migrations. A library would add a dependency and its own
table format for something that is `ls`, `sort`, `BEGIN`, run, record. `packages/db/migrations/NNNN_name.sql`
run in filename order inside one transaction each, recorded in `schema_migrations`.
Migrations are forward-only; a mistake is corrected by a new migration.

### 2026-10-28 · The app connects as a non-owner role, so RLS is real

Row-level security does not apply to a table's owner, so a "deny by default" policy is
decoration if the app connects as the owner. Migration 0001 creates `dripmetric_app`
(not superuser, no BYPASSRLS), grants it DML, and every tenant table is
`ENABLE` + `FORCE ROW LEVEL SECURITY` with a policy keyed on
`current_setting('app.project_id')`. `.env` therefore carries two URLs: `DATABASE_URL`
(the app role, runtime) and `ADMIN_DATABASE_URL` (the owner, used only by
`pnpm db:migrate`). A test asserts the role is neither superuser nor BYPASSRLS, and
another asserts a raw connection with no scope set sees zero rows.

### 2026-10-28 · `withProject` opens a transaction; `withoutProject` is the only way out

`SET LOCAL` lasts only for a transaction, and the ingest pipeline has to write the
event, the session and the step state together anyway (brief section 5, step 8), so a
transaction per scope costs nothing we were not already paying. `@dripmetric/db`
exports no bare `query` and no pool, so the only way to reach tenant data is inside a
`withProject()` callback. Genuinely cross-project work (creating a project, founder
login, resolving an API key, worker sweeps) goes through `withoutProject(reason, …)`
with a reason from a fixed list — a named, reviewable escape hatch rather than an
accident.

### 2026-10-28 · Dev-only password for the app role, set by the migrate CLI

A password in a committed migration would be a credential in git. Instead migration
0001 creates the role `NOLOGIN`, and the migrate CLI grants it a login password
**only when `NODE_ENV !== 'production'`**, so a fresh clone works with the committed
`.env.example` and production sets its own password out of band (to go in
`docs/runbook.md` at M13).

### 2026-10-28 · Tests clean up with DELETE, not TRUNCATE

`TRUNCATE` takes an ACCESS EXCLUSIVE lock on every listed table at once and deadlocked
against the connection pools other test files still held. The tables hold a handful of
rows during a test, so ordered `DELETE`s cost nothing and take far weaker locks.
Vitest also runs test files sequentially (`fileParallelism: false`): they share one
local Postgres and one between-test cleanup, so two files at once delete each other's
fixtures.

### 2026-10-28 · Two catalog gaps the count test caught

Writing the Appendix A count test found two real problems, both now fixed.
(1) Eight events had a one-word job ("Risk."), which is not enough for the coverage
checklist to explain itself to a founder; each now says what the signal is for.
(2) `Checkout Abandoned` was not marked server-only. A publishable key must never be
able to inject a leak-bearing event, and Stripe's `checkout.session.expired` is its
fallback source, so it is server-only like the other 20. That makes 21 billing events,
which reconciles brief section 2 ("billing adds 21") with Appendix A section H
("Revenue: 18 events"): 18 in section H plus `Checkout Payment Declined`,
`Payment Method Added` and `Checkout Abandoned` in section G.

### 2026-10-28 · The queue's own schema, created by a migration, not by pg-boss

pg-boss keeps its tables in a schema of its own, so a dump and restore of `public`
stays clean. But creating a schema needs `CREATE` on the **database**, and that is the
one privilege the application role must not have: it would let the role build itself a
table outside every RLS policy we wrote. So migration `0003_queue_schema.sql` creates
`pgboss` as the owner, grants the app role `CREATE` on that schema alone, and the
worker starts pg-boss with `createSchema: false`.

### 2026-10-28 · pg-boss's default policy does NOT deduplicate on `singletonKey`

Verified against pg-boss 12.38.0. A `singletonKey` only collapses jobs when the queue
was **declared** with a policy that says so, and the default `standard` is not one.
`recompute-intent` and `recompute` are declared `short` (at most one job queued per
key, unlimited active), which is what ingest follow-ups want: a busy person yields one
recompute per batch instead of a pile of them, without holding back one already
running. A test asserts it, which is what caught the wrong assumption.

### 2026-10-28 · `@dripmetric/db/admin` keeps migrations out of the request path

Migrations, the schema reset and the `.env` loader all touch the filesystem and the
schema itself. Exporting them from the package's main entry point meant the Next.js
build pulled `migrate.js` into the web bundle and warned about it. They now live
behind a subpath export that only the migrate CLI, the worker and the tests import. A
route handler cannot reach a migration runner at all, which is the better arrangement
regardless of the warning.

### 2026-10-28 · Magic-link verification is a route handler, not a page

Next.js only allows a cookie to be set from a route handler or a server action, so
`/login/verify` as a page threw at runtime. It is now `route.ts`, and a failed link
redirects to `/login?problem=expired|used|unknown`, where the founder reads one plain
sentence instead of an error page.

### 2026-10-28 · Creating a project returns its keys instead of redirecting

A secret key is stored hashed and is readable exactly once (brief section 5), so it
only exists in memory during the response that creates it. Redirecting would throw it
away, and stashing it somewhere to survive the redirect would mean storing a secret
key in the clear — the thing the hashing avoids. So `createProjectAction` returns the
four keys and the form renders them, with the warning that this is the only time the
two secret keys can be shown.

### 2026-10-28 · Measured storage: 245 bytes per event, inside the ±20% band

200,000 events on a clean table: **245.0 B/event** total — heap 124.3, indexes 120.7
(`events_pkey` 50.3, user-and-time 39.3, name-and-time 30.8, the BRIN 0.1). Target 215
±20% = 172–258.

Two things had to be got right for the number to mean anything:

1. **Dead tuples.** The first measurement said 398 B/event partly because earlier
   tests had deleted rows from the same table and `pg_table_size` counts the dead
   space. The test now runs `VACUUM FULL` before it measures.
2. **Arrival order.** Index size on random keys depends almost entirely on btree page
   fill, which depends on insert order. Interleaving all 2,000 users in strict
   rotation measures **398 B/event**; generating sessions — one person firing a burst
   of events, sessions following each other in time, which is how traffic actually
   arrives — measures **245**. The realistic order is the one the test asserts, and
   the adversarial figure is recorded here so the sensitivity is on the record rather
   than hidden inside a passing test.

The design choices that buy it: dictionary-encoded event names (4 bytes, not a
string), 4-byte integer user keys, context stored once per session, `message_hash` as
a `uuid` (16 bytes, no varlena header) rather than the client's text id, and a BRIN
index for the retention job's range deletes, which costs 0.1 B/event where a btree
would cost ~30.

### 2026-10-28 · Throughput: batched inserts took 1,000 events from 202 to 803/second

The first pipeline ran about a dozen serial queries per event — identity, session,
name, path, daily cap, event, four queries of step matching, tracked-user row — and a
1,000-event batch took 4.9 seconds, which would time out a serverless function.

Brief section 3 says the hot path uses batched inserts, so the pipeline is now two
phases. **Prepare**, per message, resolves everything through per-batch caches, so
1,000 events from 100 people cost 100 user lookups rather than 1,000, and step
matching became a pure in-memory function over a funnel loaded once. **Flush**, once
per batch, does one multi-row insert each for the events, the step state, the
tracked-user rows and the daily counters; the insert's `RETURNING` clause says which
rows actually landed, so a duplicate is a fact rather than a guess.

Result: **803 events/second**, 1,000 events in 1.25 s. The next lever, if it is ever
needed, is batching the identity resolution itself (one query for all the distinct
user ids in a batch instead of one each).

### 2026-10-28 · Three bugs the exit-check tests caught

Worth recording because each was a silent wrong answer, not a crash.

1. **The daily cap stored one row too many.** `stored_count <= cap` is true on the
   first overflow row too, because `stored_count` has already stopped climbing by
   then. The table now keeps a `total_count` of everything that arrived and derives
   the other two from it, so "was this row stored?" is one exact comparison.
2. **The daily counters undercounted the overflow.** They were built from the rows
   that got written, so the events the cap rejected were never counted — the cap would
   have reopened on the next batch and tracking health would never have seen the
   overflow. They are now built from what arrived.
3. **An empty batch returned 200 before authenticating.** The shortcut sat above the
   key check, so an unauthenticated request could learn that its body was well formed.
   Authentication now comes first, whatever the batch holds.

### 2026-10-28 · Dev conveniences, gated on there being no email provider

`/dev/mailbox`, `/dev/login` and `/dev/project` exist so the whole flow — email to
keys to first event to dashboard — can be walked by a script without driving a
browser, which is how the M0 exit checks are shown to be true. All three are gated on
`RESEND_API_KEY` being unset, so they cannot exist in production, where it is set.

### 2026-10-28 · `pnpm licenses` and `pnpm ci` were shadowed by pnpm built-ins

CI failed on the licence step with `ERR_PNPM_LICENCES_NO_SUBCOMMAND`. The cause: `pnpm
licenses` is a **pnpm built-in command**, and a built-in always wins over a package
script of the same name, silently. So that CI step ran pnpm's own `licenses` command,
which needs a subcommand, and the licence check never ran at all. `pnpm ci` was
shadowed too (`ERR_PNPM_CI_NOT_IMPLEMENTED`), so the command documented in CLAUDE.md
and the README had never worked either.

Renamed to `check:licenses` and `verify`. A colon cannot appear in a pnpm command, so
colon-prefixed script names can never collide — that is now the convention.

`scripts/check-script-names.mjs` makes it impossible to repeat: it parses the command
list out of `pnpm help -a` and fails if any script name collides with one, allowing
only `test` and `start`, which pnpm implements by running the script of that name. It
runs as the first step of `pnpm verify` and as its own CI step. Proven in both
directions: re-adding a `licenses` script makes it exit 1 and name the offender.

**The process lesson, now rule 4 in CLAUDE.md:** I had reported "CI green" after
running the moving parts by hand (`node scripts/check-licenses.mjs`, `npx vitest`,
`npx eslint`) without ever running `pnpm verify` or `pnpm licenses` themselves. Those
are the commands CI runs and the ones a founder would type, so they are the ones that
have to be run. `pnpm verify` and every individual CI step are now confirmed green.

---

## M2 — Simulator

### 2026-10-28 · The simulator records truth as it generates, not afterwards

`packages/sim` plays synthetic people through three dummy products and writes down
what will happen to each one **at the moment the decision is made**, not by inferring
it from the events later. That is the whole difference between a simulator you can
score an engine against and a pile of plausible-looking data: "what share of stalled
users did leak detection catch?" is only answerable because something independent
recorded that the stall was deliberate.

Deterministic by seed (mulberry32, no `Math.random` anywhere) and on a virtual clock,
so a 30-day journey generates in milliseconds and a 49-hour stall is a number rather
than a wait. A person's stream is seeded from the run seed **and their index**, so
adding users does not reshuffle the ones already there — otherwise growing a run would
invalidate every number measured from a smaller one.

Seven personas: the brief's four (converter, staller, intent-then-leaves,
payer-gone-quiet) plus a tourist on a disposable address, a crawler and the founder's
own team. The last three exist to prove the filters work rather than to be measured.

### 2026-10-28 · The products send the founder's OWN event names

Ledgerly sends `Invoice Sent`, Loomwork sends `Board Created`, Hookrelay sends
`Webhook Delivered` — never `Core Action`. A test asserts the canonical name is
_absent_. A product whose names were already canonical would never exercise the event
dictionary or the Inbox, which is the thing most likely to be subtly wrong
(brief section 7).

### 2026-10-28 · Four real bugs the simulator found in M1's pipeline

This is the return on building it, so each is recorded with what it would have cost.

1. **Within-batch duplicates reported `ok` twice for one stored row.** Postgres's
   `ON CONFLICT DO NOTHING` inserts the first of two identical keys in a statement
   and skips the second silently, so `RETURNING` listed the hash once while both
   pending rows matched it. The stored count was right; the per-message result lied,
   and a client retrying inside one batch would never learn its retry was collapsed.
   M1's exit check missed it because it replayed a batch as a _second request_.

2. **The request user-agent beat the per-message one, so no crawler was ever
   dropped.** `isBot(project.userAgent ?? message.context?.userAgent)` — and Node's
   fetch sends `user-agent: node`, which is non-null, so the message's own context
   was never consulted. This was not a simulator artefact: every server-side batch,
   and every Segment, RudderStack or PostHog feed, carries one HTTP user-agent (the
   forwarding server's) and a per-message context describing the real visitor. In a
   300-person run, not one of the 12 crawlers was filtered. The precedence is now
   stated once, in `visitorUserAgent`, and both call sites use it.

3. **Internal users kept events that arrived before their `identify`.** A step event
   and the identify shared a millisecond and the messageId tiebreak put the event
   first, so it was stored before we knew the address was the founder's own.
   `markInternal` now deletes what is already stored — events, step state, daily
   counters, tracked-user rows — and drops rows queued earlier in the same batch.
   "The founder's own team is out of every number" is now true rather than nearly
   true, instead of relying on every future query remembering to filter on
   `internal`.

4. **Only the dozen mappable meanings were recognised as canonical.** So
   `Onboarding Step Viewed`, `Email Verified` and `Trial Started` all landed in the
   Inbox as unmapped, and step **entry** was lost for every step without a URL rule.
   The score showed 67 of 126 known stalls. The dozen meanings are what a founder may
   map their _own_ names onto; they were never meant to limit what we recognise when
   a catalog name is sent verbatim ("named right at the source", brief section 7).
   Checking the whole catalog took it to 126 of 126.

A fifth was a crash rather than a silent wrong answer: `applyStepUpdates` sent one
multi-row `INSERT … ON CONFLICT DO UPDATE` whose own rows collided, which Postgres
refuses outright ("cannot affect row a second time"). A batch routinely carries two
updates for one person and step, because entering a step and completing it are two
events — 1,065 of 6,458 messages failed with a 500 the moment a funnel existed to
match against. `mergeStepUpdates` now collapses a batch to one row per (person, step)
with the same semantics the SQL had.

### 2026-10-28 · The simulator configures the funnel, because otherwise nothing is visible

`configureProject` applies the funnel, URL rules and the core-action mapping a founder
confirms at setup. Step state only exists for steps that are declared, so a run
against an unconfigured project records no stall at all — the score read 0 of 126
until this existed. The real setup flow is M5; this is the same data applied directly,
so M6 to M8 can be verified before that flow exists.

### 2026-10-28 · Scoring runs in CI, not just in the CLI

All three products score 100% on filtered / tracked / paid / stalls-visible /
intent-signals-present, and still do with duplicates, late events and clock skew
injected together — a fault is a tracking problem, not a user problem, so it must not
cost a single known person. The per-engine shares the brief asks for ("what share of
stalled users did leak detection catch") need the engines themselves and arrive with
M7 and M8; what is scored now is whether ingest put the right people and events in
the database at all, which is the floor those later scores stand on.

### 2026-10-28 · `visits` counts distinct sessions within a batch only

Counting a step's visits across batches needs the session recorded per
(person, step), which is M6's job. Until then the merge counts distinct sessions in
the batch, so a visitor returning in a later batch is **under**counted rather than
over-counted. Noted because an undercount is the safer direction but still wrong.

---

## M3 — Browser SDK

### 2026-10-28 · The SDK does not import the catalog; a test keeps it honest

The catalog carries Zod schemas and 76 event definitions. Importing it into a bundle
with a 5 KB gzipped budget is not possible, so the twelve names the SDK sends are
string literals in `packages/sdk/src/shared/types.ts`. That trade needs a guard: a
typo in one of those literals would reach a founder's dashboard as an event that can
never be mapped, sitting in their Inbox forever looking like one of their own. So the
catalog is a **devDependency** of the SDK, used by one test that reads those literals
out of the source and asserts each is a real catalog name. `files: ["dist"]` keeps it
out of the tarball; `npm pack --dry-run` confirms 25 files, all `dist`, README,
LICENSE and package.json.

### 2026-10-28 · `PAGE_LEFT` is its own constant, because objects do not tree-shake

esbuild cannot tree-shake an object's properties, so importing `AUTO_EVENTS` for the
one name the core sends pulled all twelve strings into the bundle. The core now
imports `PAGE_LEFT` on its own and the object stays for the lazy chunk. Worth ~90
bytes gzipped, which mattered.

### 2026-10-28 · The lazy chunk is its own entry point, not an esbuild split chunk

`splitting: true` hoisted the shared constants into a chunk that `index.js` imports
**statically**, so the core actually cost `index.js` plus that chunk — 5,422 B against
a 5,120 B budget — while the size report measured only `index.js` at 5,009 and passed.
The budget was being enforced against a number that was not the download size.

The lazy module is now marked external in the core build and built as its own
self-contained entry. It duplicates a few hundred bytes of constants and makes the
core exactly what a browser downloads for `import 'dripmetric/browser'`. The build
also refuses to measure a core that contains any static import, so this cannot come
back quietly.

Final: **core 5,018 B gzipped** (budget 5,120), lazy chunk 1,556 B, script-tag build
6,488 B, server 1,091 B.

### 2026-10-28 · Slow Page moved to the lazy chunk, where the brief had it all along

Reporting load speed from the core was wrong twice over: brief Appendix A makes
Slow Page a **key-pages-only** event alongside forms and clicks, and putting the
Performance API in the core is what pushed the bundle 33 bytes over budget. The
budget check is what surfaced the misreading.

### 2026-10-28 · A stale `.tsbuildinfo` silently skipped the declaration emit

`tsc -p tsconfig.build.json` printed nothing, emitted nothing and exited 0. The
incremental build info outlived `rm -rf dist`, so tsc believed its output was current
— and the package would have shipped with `exports.types` pointing at files that did
not exist. A declaration-only emit takes under a second, so `incremental` is off.

### 2026-10-28 · Interaction capture retries when settings arrive

Playwright found this one. Settings (which pages are key pages) are fetched
asynchronously, and `init()` sends the first page view immediately, so `isKeyPage()`
was always false the first time it was asked. On the landing page — often the only
page in a session — forms, clicks and speed capture never started at all. The settings
response now re-attempts the load.

### 2026-10-28 · The transport will not start a second send while one is in flight

A retry loop runs for seconds, and the 2-second flush timer fired inside it and queued
another attempt behind the first. Wasted work, and the cause of a flaky test. There is
now a `sending` guard, and `schedule()` does not set a timer while a send is running.

### 2026-10-28 · The retry tests use fake timers

Even with that guard the retry test stayed flaky: it counts attempts, and the backoff
is real time (500 ms then 1 s, both jittered) racing a real 2-second timer. It saw
three requests alone and four in the suite. `vi.useFakeTimers()` plus
`runAllTimersAsync()` removes the race and takes seconds off the suite. Transports made
by a test are also disposed in `afterEach`, because `fetch` is resolved at call time:
a stale transport's retry loop lands on the _current_ test's mock.

### 2026-10-28 · The id fallback does not build a real UUID

`crypto.randomUUID` needs a secure context, so a founder testing on plain http does
not get it. The fallback only has to be unique — the server dedupes on the id and
never parses it — so hand-building a v4 UUID from `getRandomValues` was ~200 bytes of
a 5 KB budget spent on a shape nothing reads.

---

## M4 — Server SDK

### 2026-10-28 · One `flushAfterResponse` helper serves Vercel and Next

Verified today rather than recalled, because the brief flags these names as moving:
`@vercel/functions` 3.10.4 exports `waitUntil: (promise: Promise<unknown>) => void`,
and Next.js 16.4.3 exports `after<T>(task: Promise<T> | (() => T | Promise<T>))` from
`next/server`. **Both accept a promise**, so one helper works for either:
`flushAfterResponse(dm, waitUntil)` or `flushAfterResponse(dm, after)`.

Neither package is a dependency. The founder already has whichever they use, and a
zero-dependency library should not reach for either — a dynamic import of an optional
peer is exactly the kind of thing that breaks in someone else's bundler. With no
scheduler the flush is left running, which is correct on a long-running server, and a
scheduler that throws (both platforms reject a call outside a request scope) is
caught, because the flush is already in flight and nothing is lost.

### 2026-10-28 · `deleteUser` awaits, unlike every other call

Every other method returns immediately — that is the point of the queue. A deletion
request is different: the caller needs an answer they can act on, usually because
someone asked them to erase a person. It returns `{ deleted }`, treats an unknown user
as already gone (404 → `deleted: false`) so a retry is safe, and throws on anything
else.

The endpoint was built here rather than waiting for M11, because an SDK method that
404s is worse than no method. It deletes events, step state, counters, tracked-user
rows, anonymous links, account memberships, sessions and the person, children before
parents, and writes an audit row. **Daily summaries are deliberately untouched**: they
hold counts, not personal data, and deleting them would silently rewrite the founder's
own history. M11 adds the audit-log view and the retention job around it.

### 2026-10-28 · A publishable key is refused by the constructor

`new Dripmetric({ secretKey: 'pk_…' })` throws immediately. With a publishable key
every server-only trait and billing event would be refused one at a time,
server-side, with no obvious cause — a slow mystery instead of a fast error.
`signUserId` refuses one too, for a sharper reason: a publishable key is public, so
anyone could forge the signature and identity verification would be theatre.

### 2026-10-28 · Fake timers do not mix with a real HTTP server

The browser transport's retry test uses fake timers and is deterministic. The
server's equivalent could not: `vi.runAllTimersAsync()` decides there are no timers
left while a real round trip is still in flight, so the next backoff is never queued
and the loop ends an attempt early — two requests where three were due. That test
uses real time (250 ms then 500 ms, about a second total) and is honest about it.

### 2026-10-28 · The example app is the exit check, not a demo

`examples/next-app` sends `Signed Up`, `Activated` and `Checkout Started` from server
routes with `flushAfterResponse(dm, after)`, and identifies from the browser. Run
against a live local API with a real secret key, all three arrive with
`source = server`, their canonical names mapped, and the email stored encrypted with
type `work`. It also shows the two things easiest to get wrong: one module-level
client (a per-request instance would hold a queue discarded before it ever flushes),
and `init` inside an effect so it only ever runs in the browser.

### 2026-10-28 · CI needed a Playwright browser; the dev container had one for free

The e2e tests passed locally and failed on every GitHub runner with "Executable
doesn't exist at ~/.cache/ms-playwright/…". The dev container ships Chromium and
points Playwright at it with `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers` and
`PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1`. A CI runner has neither, so Playwright looks in
its default cache and finds nothing.

CI now caches `~/.cache/ms-playwright` and runs
`playwright install --with-deps chromium` before the e2e step. Chromium only — it is
all `playwright.config.ts` launches. The cache key is the lockfile hash, so bumping
Playwright invalidates it on its own rather than silently reusing a browser the new
version cannot drive.

**The lesson, which is not about Playwright:** I had written the config around a
convenience of _this_ container and never asked whether the runner shared it. Anything
the dev environment provides for free — a pre-installed browser, a running Docker
daemon, a populated `.env` — is a thing CI has to be told about explicitly. I cannot
verify this particular fix locally either, because installing a second browser here
would not be found by the pinned Playwright, so the CI run is the proof.

---

## M5 — Product model and event matching

### 2026-10-28 · The scrubber checks patterns before length, and keys before both

Three rules, in this order, each catching what the others cannot:

1. **The property KEY.** `"name": "Pat"` matches no pattern — three letters, no digits,
   no `@` — and is still somebody's name. Only the key gives it away.
2. **The VALUE's shape.** A founder who puts an email in a `plan` property gets no
   help from the key, so the patterns have to catch it.
3. **Length and cardinality.** A sample is only useful when it is short and the
   property has few distinct values: a plan name, a step label, a method. Anything
   else is free text or an id.

The patterns run _before_ the length limit, which does not change whether a value is
dropped but does change the reason reported — and "looks like email" is a far better
line in a log than "longer than 24 characters". It also keeps the patterns
load-bearing if the length cap is ever raised. They are ordered most-specific first
for the same reason: the loose `phone` shape otherwise claims card numbers and IP
addresses, both of which it technically matches.

`prefixed-id` takes an optional second segment (`[a-z]{2,8}(?:_[a-z]{2,8})?_…`),
because `sk_live_…` and `pk_test_…` are the shapes most worth catching and a
single-underscore pattern misses them — `\b` fails before `live_…` since the
preceding `_` is a word character, so only the generic token rule caught them.

There is deliberately no path that _transforms_ a value into a safe version. A
partially redacted email is still an email leaving the building.

### 2026-10-28 · The model is reached through an injected function, not an SDK

`suggestMappings(input, ask)` takes a one-call `ask` function. Tests mock it without
touching the network (CLAUDE.md rule 3), `packages/engine` stays pure and
dependency-free, and changing model is config rather than code. The reply is
schema-validated with one retry, and the retry says _what was wrong_ with the first
answer — a model given the specific problem usually fixes it, while one given the same
prompt usually repeats itself.

Three things the validator refuses outright, because each would silently move a
founder's numbers with no way for them to tell: a meaning that is not on the closed
list, a `raw_name` we never sent, and a second name claiming a meaning already taken.
`canonical: null` is accepted as a real answer — a wrong mapping is worse than none.

A failure is recorded, never thrown: brief §7 says the Inbox still works by hand.

### 2026-10-28 · Two serious bugs, found by one failing test

A test asserting that unmapping a name removes its step state failed, and tracing it
turned up two separate faults.

**1. A recompute run was never marked done, so later mapping changes silently did
nothing.** The run only reached `done` when a chunk came back with _zero_ events, so a
rebuild that fitted in one chunk left it `running` for ever. And because
`queueRecompute` joins an existing run rather than starting a second, every later
mapping change was swallowed: the founder changes a mapping, sees no change, and has
no way to find out why. A short chunk is now the last chunk and finishes the run.

This is the worst class of bug this product can have — a number that quietly stops
updating — and it would not have shown up in any single-change test.

**2. `event_count` counted batches, not events.** It was incremented inside
`resolveNameId`, which caches per batch, so six events with one name counted once. The
founder reads that number in the Inbox ("sent 1 time" for something sent 10,000
times), and the AI prompt uses it to pick the top 60 names by volume — so an
undercount is a wrong screen _and_ a wrong prompt. Counting now happens per
occurrence and flushes in one statement per batch, like the daily counters.

### 2026-10-28 · Recompute clears derived state on its first chunk

The step-state merge is order-insensitive, so replaying events over existing rows
would be safe — but it can only add and update, never remove. A step whose event name
changed, or one deleted from the funnel, would otherwise keep its old state for ever
and the founder would see a stage that no longer exists. So the first chunk deletes,
then rebuilds.

### 2026-10-28 · Recompute and ingest share the same `matchSteps`

Recompute reads the same pure function, over the same funnel, as the live pipeline.
Two implementations of "which step does this event touch" would eventually disagree,
and the disagreement would look like a data bug rather than a code bug. The
equivalence test is what holds it: recomputing after a mapping change gives
byte-identical step state to ingesting the same events with the final mapping from the
start.

### 2026-10-28 · A test fixture must not have a real key's shape

GitHub's push protection blocked a push: `sk_live_` followed by 24 alphanumerics in a
scrubber test — exactly Stripe's shape. The string was invented, and that is beside
the point. Neither a secret scanner nor the next person reading the file can tell an
invented key from a leaked one, so it does not belong in the repo at all.

Fixed by using a non-vendor prefix (`key_live_EXAMPLEONLYNOTREAL`), which exercises
the identical regex branch and could not be mistaken for anything live. The
`sk_test_abcdefghijklmnop` fixtures in the SDK tests stay: they have to carry a real
prefix, because what they check is that the constructor REJECTS a publishable key,
and a 16-character body is nowhere near a real key's length.

`scripts/check-fixtures.mjs` now runs in `pnpm verify` and in CI. Push protection
already catches this, but only at push time, after a commit has been made and has to
be amended. This catches it seconds after it is written. The rule is about shape, not
liveness, and the thresholds are deliberately above placeholder length so the
legitimate fixtures pass.

### 2026-10-29 · Dictionary facts are a job, not part of the ingest hot path

The property keys, shape-only samples and sequence positions the AI prompt needs are
built by `refreshDictionaryFacts`, which scans a bounded sample on demand, rather than
being accumulated on every event.

Three reasons, in order of weight. The scrubber runs once per property, where it can
be tested, instead of once per event on the hot path. Sequence position needs a
person's whole history, which a single event cannot know. And it is re-runnable: when
the scrubber improves, the stored samples can be rebuilt — impossible if values had
been scrubbed on the way in and the originals thrown away.

The sampling is bounded per name by a lateral join (200 events each, on
`events_project_name_time_idx`), not by a global `LIMIT`. A global limit would have
sampled only the busiest names and left the rare ones — the ones most likely to be
sitting unmapped in the Inbox — with no properties at all. The reach
(`distinct_users`) is counted exactly over every event, because the founder reads that
number; only the median position is taken from a sample of whole sequences.

### 2026-10-29 · The withheld-data audit record comes from the first scrub gate

There are two scrub gates: one when the facts are stored, one when the prompt is
built. A test found that `runSuggestions` was recording the SECOND one's `dropped`
list in the audit row — which is empty by construction, because the first gate had
already replaced every unsafe sample with null.

So the one thing we most want logged — what personal data we refused to send to a
model — would have logged an empty list for every real project. The row now records
both: `withheld` from the first gate, and `droppedAtPrompt` from the second, which
should always be empty. If it ever is not, a sample that was stored as safe was not,
and that is worth finding in the log rather than inferring later.

### 2026-10-29 · No "failed payments" on the coverage checklist

A coverage requirement named `Payment Failed`, which carries no checklist priority
because Appendix A says it arrives "after at least one payment" — it is churn, not a
leak between a first visit and a first payment. The metric could therefore never have
turned on, whatever the founder sent, and the screen would have told them to send an
event that would not have helped.

The requirement was wrong, not the catalog: recovery is a later layer. The test now
asserts that every required event is ON the checklist, not merely in the catalog,
which is what caught it.

### 2026-10-29 · `packages/ingest` is where db and engine meet

`runSuggestions` composes three things: the facts (db), the rules and the prompt
(engine), and the model (an injected function). Something has to know all three.

It is not `packages/db` (the data layer must not depend on the engine), not
`packages/engine` (pure, no I/O), and not `apps/web` (then the worker could not call
it, and it could not be tested with the existing integration helpers). So it lives in
`packages/ingest`, next to `recompute.ts` and `dictionary-facts.ts`: the dictionary
and derived-state jobs, in the one package allowed to use both. A fourth package for
three files was not worth it. `CLAUDE.md`'s repo map now says so.

### 2026-10-29 · The web app queues a recompute by writing a row

`queueRecompute` inserts into `recompute_runs`; a worker sweep every minute finds
pending runs and fans them out onto the `recompute` queue. The request path therefore
has no queue client at all.

That keeps pg-boss out of the Next.js bundle, and — the real reason — off Supabase's
transaction pooler, which supports neither advisory locks nor `LISTEN`/`NOTIFY`. One
job drains at most 20 chunks (100,000 events) and then re-queues, so a project with
13 months of history cannot hold the queue while another founder's mapping change
waits. A run is resumable, so stopping early costs nothing.

### 2026-10-29 · The model call: SDK, no temperature, no thinking parameter

`@anthropic-ai/sdk` 1.3.0 (Apache-2.0, passes `check:licenses`), in exactly one file,
behind the engine's injected `ask`. Three things verified against that version rather
than remembered, each of which would have been a 400 or a silent wrong result:

- `temperature`, `top_p` and `top_k` are rejected on every model from API version
  2026-10-21, so none is sent.
- Haiku 5.5 has adaptive thinking on by default and rejects a thinking budget, so the
  `thinking` parameter is not sent either; depth is `output_config.effort`, set to
  `low` because mapping is a classification over short facts.
- A reply can stop with `stop_reason: "refusal"` at HTTP 200. Reading `content`
  without checking first would parse an empty reply and report it as a model that
  answered badly.

The model id stays in config (`ANTHROPIC_MODEL`, default `claude-haiku-5-5`:
$0.10/$0.50 per million tokens, so a 4,000-in/1,000-out run costs about $0.0009).
Without `ANTHROPIC_API_KEY` the button is not shown and the Inbox works by hand,
which it has to anyway. Tests use an injected mock and never reach the network.

### 2026-10-29 · Setup completion is one condition, not two rules

Settled decision 9 requires the paid event to finish setup. Rather than a separate
check, the paid event is simply one of the five facts, and setup completes when all
five are confirmed — a single SQL condition. Two rules that meant the same thing
would eventually stop meaning the same thing.

`confirmFact` refuses a fact that is not ready and says why in the founder's words.
Confirming "which event means someone has paid" when no such event exists would
record a decision about nothing, and every screen would then claim a fact it does not
have.

### 2026-10-29 · `visits` is recounted from a set, not accumulated

Every other column in `user_step_state` accumulates, which is what makes a replay safe
for them: the sum of the same events, the earliest of the same times. A count of
distinct sessions cannot work that way — adding this batch's count to the stored one
counts a returning visitor's session twice the moment two batches mention it, and the
old code could only ever see one batch, so it undercounted every returning user.

`user_step_sessions` holds one row per (person, step, session) and `visits` is set
from a count of it. A set is idempotent, so the same property is reached from the
other direction. The table earns its keep twice: the segment splits now attribute a
step to the session the person was actually in, so someone who starts a step on a
phone and finishes on a laptop is counted where they were — which is the exact case
the splits exist to find.

A step touched only by server events records no sessions and reports `visits` 0. That
is honest: we know the person did something and not which visit it belonged to.
Inventing a visit would put one on a timeline that never happened, and the browser and
server share is what tracking health reports (M11).

### 2026-10-29 · "Reached a step" is not "entered at a known time"

A step defined by a canonical event — `Signed Up`, `Activated` — has no entry event of
its own. The only thing that arrives is the completion, so `first_entered_at` is null
while `first_completed_at` is set.

Filtering a step's population on `first_entered_at` therefore read 0 people entered
against 166 completions, and the drop-off came out negative. `StepTiming.reached` is
now the population test and `enteredAt` stays what it says it is.

The consequence is deliberate and visible: such a step shows a drop-off and no
duration. `elapsedSeconds` is null, so no median, and the screen says why. Setting the
entry time to the completion time would have produced a median of zero seconds for
every server-tracked step — a number that looks like data and is not. Telling the
founder to send `Signup Started` is the coverage checklist's job, and it is on the
checklist for exactly this reason.

### 2026-10-29 · A clock read in SQL is still a hidden clock read

The 8-week trend filtered on `current_date`. Everything around it took `now` as a
parameter, and the query quietly did not.

It made the trend impossible to test over simulated data, which happens months in the
past, and it would have answered a question about last August with the last eight
weeks of this month. Both reads now take `now`, and an ESLint rule over the funnel
jobs and reads rejects `current_date`, `current_timestamp` and `now()` inside a query
there. The rule was verified by adding a `current_date` and watching lint fail.

### 2026-10-29 · The no-clock rule bans reading the clock, not the Date type

The engine lint rule started as a blanket ban on the `Date` global. That only looked
right while no engine constructed a date: `new Date(iso)` and `Date.UTC(y, m, d)` are
pure functions of their arguments, and the cohort rules need both to work out which
week a signup falls in.

The three ways to actually read a clock — `Date.now()`, `new Date()` with no
arguments, and `performance` — are banned by name instead. A rule that forbids
deterministic arithmetic pushes correct code into epoch-millisecond contortions and
teaches people to reach for the escape hatch, which is worse than the rule is good.

### 2026-10-29 · Thresholds freeze on the change, and freeze for every step

Brief §8.1: "thresholds freeze when the founder marks a change, so a before-and-after
comparison is not measured against a moving bar."

Two choices inside that. The frozen copy lives on the `changes` row rather than on the
step, because the step's live thresholds have to go on moving — the copy is the record
of what the bar was. And marking a change freezes EVERY step, not just the changed
one: a founder who shortens step 2 wants to know what it did to the whole funnel, and
the steps after it are where the answer shows up. Freezing one step would leave every
other step's "after" measured against a bar that moved underneath it.

`applyFreeze` replaces a step's thresholds outright rather than merging. A half-frozen
set — this percentile from before the change, that one from after — would answer "did
my change help?" with a number that means neither.

### 2026-10-29 · One highlighted step, not several

Brief §8.1 ends "say which, in plain words". That only works if there is one answer: a
funnel with four highlighted steps tells a founder to look everywhere, which is the
same as telling them nothing. The report picks one — hardest first, then the clearest
"they are not seeing the value", then slowest — and the rest keep their evidence
without the highlight.

The comparison behind "slow users drop three times as often" needs ten people on each
side before it is drawn at all. Below that the ratio swings on one person, and "this
step is three times harder for slow users" would be noise with a sentence attached.

### 2026-10-29 · The funnel report is computed live; the history is stored

"Users stuck now" is a present tense. A stored count would be as old as the last job
ran, and a founder refreshing the page would see a number that does not move.

So `currentFunnelReport` computes from current state on every read, bounded by the
plan's tracked-user limit and cached for 60 seconds by the dashboard (brief §9). What
IS stored is what is genuinely historical: the hourly and daily aggregates, the
segment splits, the cohorts, and the daily summary — which is the row that outlives
the raw events, since free keeps 90 days and the summaries are kept forever.

The daily summary is one JSONB payload merged with `||` rather than replaced, so M7
and M8 add their own sections to the same row without a migration each.

### 2026-10-29 · The percentile definition is shared with Postgres on purpose

The engine's `percentile()` interpolates linearly, which is exactly what
`percentile_cont` does, and the daily aggregate computes the same numbers in SQL. Two
definitions — nearest-rank in one place, interpolated in the other — would disagree by
a few seconds on the same data, and the disagreement would look like a data bug rather
than like two definitions.

The 20-completion bar is passed into that SQL as a parameter from the engine's
`MIN_COMPLETIONS_FOR_PERCENTILES`, so a stored row can never hand a screen a median
the engine would have refused to show.

### 2026-10-29 · A test timestamp in the future is not a timestamp

The M5 sequence-position test set fixed ISO timestamps an hour ahead of when the test
actually ran. The skew correction clamped all three to the arrival time — correct
behaviour, it is what stops a device with a wrong clock scattering a person's events
across the calendar — so every event shared one `occurred_at` and the sequence order
fell to the random `message_hash`. The test passed or failed depending on the hash,
and it had been passing.

It was found by M6's funnel work, which cares about ordering. Fixtures that need an
order now derive their timestamps from the real clock going backwards, and the comment
says why. A fixed timestamp in a test is only safe if it is in the past of every future
run, which a date typed today is not.

### 2026-10-29 · Signals stored as evidence with no points yet

Brief §8.2: "Signals in Appendix A that have no value in this table … are stored as
evidence and add 0 points until calibration. Do not invent points; list them in
`docs/decisions.md`." The list, as required:

`Plan Selected`, `Evaluation Page Viewed`, `Trial Extension Requested`,
`Upgrade Prompt Clicked`, `Plan Limit Approached`, `Trial Started`, `Signed In`,
`Data Exported`, and the computed signals the catalog itself marks as not needed yet
(`day1Return`, `breadth`, `depthAgainstPayers`, `devicesUsed`, `channelQuality`,
`ownerQuietTeamActive`).

They are stored and visible on a timeline, and they carry zero points. The same list
is in `ZERO_POINT_EVIDENCE` in `packages/engine/src/intent/points.ts`, so a reader of
the code can see the omission is deliberate rather than an oversight.

One of them is used without being scored: `Plan Selected` is read as the "plan click"
input to the pricing-deliberation rule. That is not points of its own — the +10 is the
`pricingDeliberation` row of the table — it is evidence feeding a rule the brief
already defines.

### 2026-10-29 · Brand search is an approximation, and here is exactly which one

Brief §8.2 asks for this to be said in the docs, so: we cannot see that someone
searched for the product by name. Search engines send a referrer without the query,
and that is not going to change.

Two observable things stand in for it, both in the `reviewOrBrandSearch` fit point:

- the founder's own `brandTerms` matched against `utm_term`, which works only for
  traffic the founder tagged themselves;
- the referrer's registrable domain matched against a list of review and comparison
  sites (`REVIEW_SITE_DOMAINS` in `packages/catalog`: G2, Capterra, GetApp,
  TrustRadius, AlternativeTo and similar), which is the same intent arriving by a
  different road.

It is +5, capped with the other fit points at +10 in total, so an approximation can
never carry a score on its own.

### 2026-10-29 · A `page` message's name was ignored, since M1

The browser SDK sends a page LEAVE as `{type: 'page', name: 'Page Left'}` with the
running totals attached (brief §6). Ingest read `message.event` for a track and used
the literal `'Page Viewed'` for everything else, so the name was dropped.

Three consequences, all shipped from M1 until M7 found them:

- No `Page Left` was ever stored from the SDK. Step timing's active seconds and the
  pricing attention time were therefore unreachable, and M6's `updatePageLeftTotals`
  was dead code in practice — a page leave's `messageId` is deterministic
  (`pl-<pageViewId>`) precisely so a re-send can raise the totals, and instead it was
  dropped as a duplicate.
- Every page view was counted twice: once for the view, once for the leave.
- The intent engine's pricing signals could not fire at all, which is how it surfaced:
  `pricingDeliberation` was true for 0 of 281 simulated users, in a run where a third
  of them deliberate on pricing for 40 to 200 seconds.

Fixed by treating a page message's `name` as an event name when it is one of ours.
Segment's `page` call uses `name` for the PAGE's name ("Pricing"), not an event name,
so only a name in our own catalog is read that way — a Segment page named "Pricing"
stays a `Page Viewed` (settled decision 11). Three regression tests cover it, and two
of them were confirmed to fail against the old line.

### 2026-10-29 · The pricing +10 is a test on the time, not on the pattern

`pricingViewed` was computed as "the view was not a quick exit and not a slow page",
which quietly gave the +10 to a `re-checking` view — and brief §8.2 defines that as "a
view under 10 seconds by someone who has seen pricing before". A two-second glance by
a returning visitor scored the same as someone who read the page.

It is now the rule as written: active time at or above the attention bar, which is ten
seconds until the product has 50 pricing views and its own 25th percentile after that.

### 2026-10-29 · The peak is replayed from events, not accumulated

The brief says the peak is "updated whenever an event is ingested". It is instead
replayed from when each signal first became true, and the incremental `updatePeak`
that existed for an afternoon was deleted rather than kept beside it.

Two reasons. A stored peak that could only be maintained forward would be lost the
first time a mapping changed, and derived state has to be rebuildable (CLAUDE.md rule
10). And `first_high_at` has to be a fact about the past: it is the clock "intent but
didn't pay" counts from, and the calibration asks whether someone crossed 60 _before_
they paid — a timestamp stamped whenever a refresh happened to run cannot answer
that, and on a first run over months of history it would stamp everyone with today.

`activeThreeOfSeven` is deliberately left out of the replay. It is a statement about
the present, so including it would make the date someone crossed 60 last March depend
on whether they logged in this week.

Keeping both implementations would have been the drift risk this codebase has already
been bitten by twice (ingest against recompute, the engine against SQL percentiles).

### 2026-10-29 · The peak is written, not raised with GREATEST

`GREATEST(stored, new)` looks safer and is worse. If a mapping changes and a signal
turns out never to have applied, the peak has to come DOWN, and a monotonic column
would keep the old number for ever with nothing to explain it. The replay is the
single source of the number, so the refresh simply writes what it computed.

### 2026-10-29 · 89.2% on "shows intent, then leaves", and why not 90

The brief asks for at least 90% on the simulator "and explain any shortfall". The
measured figure is 89.2% — 58 of 65 — and the explanation is precise: the other 7 peak
at exactly 55, from activating (25), reading pricing (10), deliberating over the plans
(10) and doing the core action three times in their first fortnight (10). They have no
fit points, did not activate faster than the median, and were not active on three of
the last seven days. They are five points below the band.

That is the points table doing what it says. Brief §8.2 is explicit — "Do not invent
points" — and raising a weight to clear a bar on simulated data would be fitting the
rules to the simulator rather than to users. The calibration job exists for exactly
this question: on this run it already suggests raising `fastActivation` and
`fitPoints`, for a founder to approve.

The test asserts 85% so a real regression fails it — the same check read 49.2% before
the two bugs above were fixed — without encoding a number only reachable by inventing
points.

### 2026-10-29 · Intent is refreshed per project, not per person

The ingest pipeline already collects a `recompute-intent` follow-up per person per
batch, and the worker's handler ignores the person and refreshes the project.

The facts for every user come from one query over the project's events, so a thousand
per-person passes would be a thousand copies of the same work. The per-person path
stays unconnected until a score has to be fresh within seconds rather than within the
hour, which is a dashboard question (M9), not an ingest one.

### 2026-10-29 · The deliberation interactions the settled catalog can see

Brief §8.2 lists "the annual toggle, a plan click or the FAQ opened" as pricing
deliberation. Of the three, only the plan click has an event in the settled catalog:
`Plan Selected`. The annual toggle and the FAQ have none, and the catalog is closed
(settled decision 16), so they are not observable unless a founder sends and maps
their own event.

Deliberation therefore rests on the plan click, on active time above the product's own
median for pricing, and on a second proper visit within a week — all three of which
real data carries. `classifyPricingView` keeps the toggle and FAQ as inputs so a
founder who does map such an event gets them without a code change.

### 2026-10-29 · The episode key is text derived from the facts

Brief §4 describes `leak_instances` as holding an "episode number", and brief §8.3
says the unique key on that table is what guarantees one alert per person per leak.

A number cannot do that job. It would have to be derived from a count of existing
rows, and two sweeps running at once would both count the same rows and both insert
episode 2. So the uniqueness is on an episode KEY: text the engine derives from the
facts — the checkout's timestamp, the step entry they went quiet on, the trial's end
date. The same episode produces the same key however often a sweep runs, and a
genuinely new episode produces a different one.

The number is kept beside it for display ("the third time this has happened"), and it
is only ever display.

The practical consequence is that the rules are free to be simple. They return the
same finding on every sweep, as a pure function of the facts should, and nothing in
them has to remember what was already sent.

### 2026-10-29 · Which leaks survive having paid

"Never alert about someone who already paid, was deleted or opted out" (brief §8.3)
cannot be applied uniformly, because two of the nine leaks are ABOUT paying
customers: cancelled-or-payment-failed, and payer-going-quiet.

So the guard takes an `ignorePaid` flag, which those two pass and no other does. The
other two guards — deleted and opted out — have no exception at all: nobody who asked
to be deleted appears in any number anywhere.

The test drives the guard over every per-person leak from a list that is asserted
against the definitions table, so a tenth leak cannot be added without being guarded.

### 2026-10-29 · The quick-exit leak read its own output

`pricingQuickExitAt` was loaded from `leak_instances` — the table the quick-exit leak
writes to. The leak could therefore never fire a first time, and the simulator
reported 0 quick exits out of 406 first-ever pricing views.

It now comes from the pricing classifier, shared with the intent engine, which needs
the same readings for its own two signals. One definition of "quick exit", used by the
leak, the rate and the score.

### 2026-10-29 · Sessions never recorded their end, page count or active seconds

Brief §4 describes a session row as "start, end, active seconds, page count". Ingest
wrote the start. Across a 250-person simulator run: 909 sessions, 0 with `ended_at`,
0 page views counted, 0 active seconds.

The pricing quick-exit rule needs "the session ends within 2 minutes", so with no end
time it could not fire — which is how this was found, a milestone after the SDK that
sends the numbers landed.

Now accumulated per batch and flushed in one statement, like the daily counters:
`ended_at` is GREATEST so a late event cannot shorten a session, and page views and
active seconds are summed from what ARRIVED rather than from what was stored, for the
same reason the daily counters are — a session that went over the volume cap still
had those page views.

`ended_at` is "the last event we have seen in this session". That is the honest
definition: a session has no end event, only a last one. The sweeps run after the
fact, so by the time a rule reads it the session really is over.

### 2026-10-29 · One pricing view, not one row per event describing it

A single visit to the pricing page usually arrives twice: as a page view of a path a
URL rule maps to `Pricing Viewed`, and as a `Pricing Viewed` event the founder sends
by hand. Both were counted.

That did two things. It doubled the denominator of the quick-exit rate — 406 views
where there were 203 — and, worse, it made every visitor's first visit look like their
second, so nothing could ever be a "first-ever pricing view" and the rate read 0.0% on
data where one visitor in seven glances and leaves.

A pricing view is now one row: the page view where there is one, because it carries
the path and can be matched to the `Page Left` that knows how long they stayed, and
the hand-sent event only in a session that has no pricing page view. A project that
sends only the event keeps its views with no active time, which is honest — without a
`Page Left` on the page, nobody told us how long they stayed.

With all three fixed the rate reads 13.8%, 28 of 203, split four ways.

**It also moved an M7 number.** The calibration's precision at threshold 60 was
recorded as 61.0% when M7 landed; it is 46.3% now. Nothing about the score changed —
the pricing +10 simply reaches the people who genuinely read the page, so more
non-payers sit above 60. The lower figure is the true one, and `docs/progress.md` has
been corrected rather than left reading well.

### 2026-10-29 · A Poisson test, not a percentage drop

Brief §8.3 asks for "a one-sided Poisson test" on the step-completion collapse, and
the reason is worth recording because a percentage would have been so much easier.

A step that normally gets 12 completions a day and got 6 is a quiet Tuesday. The same
halving on a step that gets 1,200 a day is an outage. A percentage cannot tell those
apart; a probability can, and the test says so in the fixture.

The CDF is computed with a multiplicative recurrence rather than `λ^i / i!`, which
overflows to Infinity for a λ in the hundreds — exactly the busy step whose collapse
matters most. The minimum-expected check comes first and is not negotiable: without
it a step that usually gets two a day and got none would fire at p = 0.13 on a quiet
Sunday, and the founder would learn to ignore the alert that matters.

### 2026-10-29 · Resolving a leak, and never deleting it

A leak that stops being true is marked `resolved` with the time, and the row stays.
The episode happened, the dashboard's change-against-last-week needs it, and deleting
it would make the product look better than it was.

What resolves what is explicit rather than general: paying answers the four unpaid
leaks, coming back answers the stall and the two quiet leaks, and a deletion or an
opt-out resolves everything about that person. A blanket "any later activity resolves
any leak" would have quietly closed a cancellation because the person logged in again.

### 2026-10-29 · The masked row carries no identifier at all, so the tag is the handle

The obvious way to build a reveal button is to put the person's key in a hidden field.
That would have put a stable per-person identifier on a page whose entire promise is
that it has none — and the exit-check scan would then have had to be taught to ignore
it, which is how a gate stops being a gate.

So the masked shape has no key, the reveal form posts the TAG, and the server finds
the person by recomputing each tag until one matches. That is O(people) per reveal
rather than O(1), bounded by the free plan's tracked-user limit, and it is the right
trade: the scan can stay a blunt search for any identifier, which is what makes it
worth anything.

### 2026-10-29 · The scan looks for the strings, not at the fields

`packages/db/src/__tests__/masking.test.ts` seeds a person with distinctive values and
then searches the serialized JSON for them, rather than asserting that `email` is null
and `name` is a bar.

The difference matters when someone adds a field. A test that checks the known fields
passes forever; a test that searches the output fails the moment a new field carries
something it should not. The same reasoning put the second scan in `pnpm screens`
against rendered HTML: a gate that holds in the serializer and leaks in a template has
still leaked, and only a browser can see the template.

### 2026-10-29 · Twelve dashboard reads, one after another

The dashboard loader ran its twelve reads in a `Promise.all`. A `ScopedDb` is a single
client inside a single transaction, and pg deprecates a query issued while another is
running on that client: it queues them today and throws in pg 9. The "parallel"
version was sequential with a warning attached.

Real parallelism would need a connection each, and a transaction cannot span two
connections — so the reads are now plainly sequential, and `serializeContext` with
them. The warning was how this was noticed, in a test that was otherwise passing.

### 2026-10-29 · A name bar is a fixed width

The masked shape shows a bar where the name is. It is seven blocks whatever the name,
because a bar that matched the real length would answer "is this my one customer
called Jo?" straight from the screen.

### 2026-10-29 · The dashboard cache is keyed on the project, not the URL

Brief §9 asks for dashboard reads to be cached for 60 seconds. The cache holds the
promise rather than the result, so two simultaneous requests do the work once, and a
failed load is evicted rather than cached.

It is keyed on the project id and lives in process, deliberately rather than using the
framework's own caching: these reads depend on the project's PLAN, and a cache keyed
on the URL would serve a paid project's names to a free one after a downgrade.

### 2026-10-29 · Another clock inside SQL

`eventSourceShare` filtered on `received_at > now() - 7 days`. Same bug as the funnel
trend in M6, in a file the lint rule did not cover. The rule now covers the intent and
leak jobs and the dashboard reads as well — and widening it flagged nothing else,
which is the answer that makes widening it worth doing.

### 2026-10-29 · The intent list says "0 now, 100 at their peak", and why

The first screenshots showed "0 high · 0 warm · 207 low" above a list of people at
peak 100, which reads as broken. It is not: the simulated run ends months in the past,
scores halve every quiet week, and the list is everyone who EVER reached 60 while the
counts are where people stand today.

Both numbers are right and the pair is confusing, so the module now says so in one
line rather than leaving a founder to work it out. The list also gained the band
column brief §9 asks for — "a masked list with tag, band, leak and a coarse time" —
which had simply been missed until the screenshot made it visible.

### 2026-10-29 · `pnpm build` never built the apps

CI failed on `pnpm screens` with "apps/web has no build" while the same command
passed locally. The screens script was not at fault: the root `build` script was
`pnpm -r --filter "./packages/**" build`, so `next build` had never run in CI. The web
app's pages and route handlers were the one part of the codebase CI never compiled,
and `pnpm screens` passed here only because a stale `.next` from M9 was lying around.

`build` is now `pnpm -r build`. That also compiles `examples/next-app` against the
published SDK types, which the publishing step will depend on. `next-env.d.ts` is now
ignored for the examples app as it already was for the web app: `next build` and
`next dev` write different contents into it, so a tracked copy flips with whichever
ran last.

The CI ordering is why this hid for four milestones — Formatting runs before Build, so
the churn in that generated file never failed a step that would have pointed at it.

### 2026-10-29 · Quiet hours are a wrapping window, and the day is the founder's

22:00–08:00 is not a range in the arithmetic sense, so `inQuietHours` handles the wrap
rather than comparing two hours. `startHour === endHour` means "always quiet", which
is a legitimate way to say "feed only, never ping me", and `nextMorning` returns the
instant unchanged for it so nothing is held forever.

`nextMorning` steps hour by hour instead of adding ten hours, because the night a zone
leaves daylight saving is 25 hours long: adding a fixed offset releases that night's
held alerts at 07:00 local. There is a test for exactly that night in Berlin.

The 10-a-day cap counts against the founder's LOCAL day. A UTC day would reset a
founder in Auckland's cap in the middle of their afternoon, giving them ten alerts
before it and ten after. `startOfLocalDay` reads the zone's offset back out of `Intl`
and resolves it twice, so it is right for half-hour zones and for the night an offset
changes.

### 2026-10-29 · The alert guards are re-checked at send time, not trusted

Every per-person leak already applies the three guards when it is recorded. The alert
policy applies them AGAIN, against freshly loaded facts. A last-moment drop found on
Monday for someone who paid on Tuesday must not be sent on Wednesday, and the only way
to know that is to look again now.

Which leaks skip the paid guard is now a field on the leak definition
(`aboutPayers`) rather than a list inside the dispatcher. Two places that must agree
is one place too many (rule 11).

### 2026-10-29 · A held alert spends a slot in the daily cap

The cap could have counted only what was sent. Then a quiet night would hold thirty
alerts and deliver all of them at 08:00, which is the exact thing the cap exists to
prevent. A held alert is going to arrive, so it spends its slot when it is decided.

### 2026-10-29 · The Discord embed carries no timestamp

Discord renders `timestamp` to the minute in the viewer's own zone. A masked alert
with a minute on it can be matched against the founder's server log or Stripe, which
is the attack the coarse times exist to stop (brief §9). The `When` field carries
"today" or "this week" instead, and a test asserts no ISO timestamp appears anywhere
in the payload.

### 2026-10-29 · One neutral alert, rendered twice

`alertContent` builds a channel-agnostic shape and `toSlack`/`toDiscord` render it.
Neither renderer ever sees a name: by the time a payload is built, `who` is already a
tag or already a name and the decision was taken once, in the data-access layer. A
renderer that could mask would be a second place to get masking wrong.

Both shapes were verified against the live docs rather than from memory (brief §12),
on 2026-10-29. Slack's advanced sample sets `text` alongside `blocks`, which is what a
phone notification shows — without it a push reads "This content can't be displayed".
Discord's documented maxima are enforced in code, including the 6,000 characters
across the whole message; the description is what gets shortened, because it is the
only field whose length the founder's own step labels control.

### 2026-10-29 · The payback line is USD only, and 24.99 is one constant

Brief §9 part 8 asks for the line only when the project's currency is USD. Converting
would need a rate, a rate has a date, and a sentence about what our own plan costs is
the last place to show a number we cannot show the working for. `STARTER_PRICE_MINOR`
is 2499 in minor units, matching the `starter` row seeded in migration 0001, so the
two move together or the report lies.

### 2026-10-29 · "Too early to tell" is a number, not a shrug

The Changes comparison needs 100 users entering the step in EACH window, not 100
across both: 180 before and 20 after is still too early. Rather than saying only "too
early", it says how many more are needed on the thinner side, which turns an
indefinite wait into one with an end.

The windows are equal by construction and widen day by day until the plan's cap. A
7-day "after" against a 45-day "before" compares a week of one product against six
weeks of another, and whichever way the number moved the founder would have learnt
nothing.

### 2026-10-29 · The simulator's tiny batches are deliberate, and I broke them once

CI timed out after 10 minutes in `intent.test.ts`'s loader hook, on a hook that passes
here in 61 seconds. A 300-user run is 6,218 messages but goes out as ~1,782 batches
averaging 3.5 messages, because the batch closes every time the stream switches
between a browser-sent and a server-sent message and the simulator interleaves them
one at a time.

I read that as a 50x defect and packed the batches 200 at a time. Three tests in
`ingest.test.ts` failed, and they were right to:

`receivedAt` is the batch's arrival time, derived from the messages in it. A simulated
run spans WEEKS, so a batch of 200 consecutive messages spans days of simulated time
and its arrival time is the latest of them — which makes the other 199 arrive long
after their own timestamps, and an event older than the request carrying it is the
definition of a late event. Packing flagged almost everything late and moved the
filtered and duplicate counts with it.

So the small batches are the point: they keep `received_at` close to each event's own
time, which is what a real client does when it holds events briefly and posts them
promptly. Reverted.

What the slowness actually is, measured rather than guessed. With statement logging
on, 400 messages produced 5,436 statements and 707 transactions across 141 batches —
38.6 statements and 5 transactions per batch, so a heavy hook makes ~69,000 round
trips and ~8,900 commits. The timing agrees: 54s of wall clock against 11.4s user and
3.2s sys, so the process is idle 72% of the time, waiting. `synchronous_commit = off`
bought only 13%, which confirms round trips rather than fsync.

That is why a slower runner costs minutes and not seconds, and the fix is headroom
plus the cheap wins, because the work is real:

- the CI job's own limit went 20 → 35 minutes. It was the binding constraint: tests
  alone took 14.4 minutes, so the job would have been killed before any hook timeout
  mattered.
- `synchronous_commit = off` on the throwaway CI database. Durability buys nothing
  there and costs a WAL flush per commit. Set by SQL because a service container
  takes docker options, not Postgres ones, and `fsync` needs a restart.
- the three heavy loader hooks now allow 20 minutes, with the round-trip count
  written next to the number so nobody reads it as a flake.

`--tmpfs` over Postgres's data directory is the bigger win and is not here: it cannot
be verified against a real GitHub service container from this machine, and breaking CI
outright is worse than a slow CI.

Not fixed, deliberately: 5 transactions per batch is worth questioning, and cutting
the round trips means moving ingest's transaction boundaries. That belongs in M13's
load test, where ingest performance is the subject, not in a drive-by change to the
hot path.

### 2026-10-29 · One `sendRun`, four copies gone

The same thirty-line loader was pasted into four sim tests. It is now
`packages/sim/src/__tests__/send.ts`, with the original flip-based batching preserved
exactly — the consolidation had to be behaviour-preserving, which is the whole reason
the packing experiment above was reverted rather than kept.

One difference was load-bearing and nearly lost: the ingest test sent NO user-agent
header while the other three sent a browser one, and that test asserts how many
messages are filtered, which depends on bot detection reading the agent. Those calls
pass `{ userAgent: null }` rather than inheriting whichever default looked tidier.

### 2026-10-29 · Deciding an alert and delivering it are two passes

`decideProjectAlerts` writes the feed row and the delivery row; `deliverDueAlerts`
posts what is due and is the only part that touches the network.

Splitting them is what makes the retry safe. A post that fails has already been
recorded in the feed, so retrying is a retry of one HTTP request and never a second
alert. It is also what makes the quiet-hours hold trivial: a held alert is a row with
a later `due_at`, and the deliver pass picks it up when the morning comes. No timer,
no in-memory queue, nothing that a restart loses.

The channel payload is rebuilt from the STORED alert rather than from the leak. A
retry an hour later has to send what the first attempt would have sent: thresholds
move, people change, and an alert whose text drifted between attempts would leave the
founder's Slack history disagreeing with their own feed.

### 2026-10-29 · A dropped alert is not in the feed; a capped one is

Over the cap, in quiet hours, no app connected — all of those are still news, so they
go in the feed with the reason attached. Someone who has paid, been deleted or opted
out is not news, so nothing is written at all.

The feed is a list of things to act on. Putting "we deliberately did not tell you
about someone you can no longer contact" in it would be noise that trains a founder
to stop reading it.

### 2026-10-29 · The webhook URL is decrypted once per sweep, not once per alert

`deliverDueAlerts` resolves each integration once and caches it for the pass. The URL
is an AES-GCM decryption, and ten alerts in a sweep would otherwise be ten
decryptions of the same credential.

A 404 or 410 ends the retries rather than spending the remaining four: the channel or
the app is gone, so the useful thing is to tell the founder their integration is
broken, which is what `integrations.last_error` and the settings screen are for.

### 2026-10-29 · `pnpm -r` does not order the examples app after the SDK it imports

Widening `build` to `pnpm -r build` made CI fail where it had passed: the examples
app could not resolve `dripmetric/browser` or `dripmetric/server`. It passed here only
because `packages/sdk/dist` was already on disk; a clean checkout has nothing.

pnpm's recursive order in this workspace is, verifiably,
`pnpm -r --workspace-concurrency=1 exec pwd`:

    examples/next-app, catalog, db, engine, sdk, ingest, web, worker, sim

Everything after the first entry is topological. `examples/next-app` is placed FIRST,
ahead of the `dripmetric` package it depends on, even though the dependency is a
correct `workspace:*` and the symlink into `packages/sdk` exists. Concurrency 1
changes nothing, so it is the ordering and not a race.

So the root build no longer relies on that ordering: libraries, then apps, then
examples, as three explicit steps. It also reads as what it is. Verified from a tree
with every `dist`, `.tsbuildinfo` and `.next` deleted, which is the only way this
class of bug shows up at all.

Worth remembering for the publishing step: the examples app is the one consumer that
resolves the SDK through its `exports` map the way a customer will, so "does the SDK
build before the thing that imports it" is a question with a real answer.

### 2026-10-29 · The report sweep is hourly and asks each project "is it Monday there?"

"Monday morning in the founder's timezone" cannot be one cron expression: a single
schedule is Monday 08:00 in exactly one zone. So the fan-out runs hourly for every
live project and the per-project job decides, from `now` and the project's own zone,
whether it is Monday and past 08:00 there.

`report_runs` carries the founder's own LOCAL date as the period key, and its unique
index is what stops a founder in Auckland getting two. The same shape gives the daily
digest its once-a-day guarantee for free.

The sweeps use `activeProjects()` rather than `projectsWithFunnels()`. The funnel and
leak sweeps are right to need a confirmed funnel — without one there is no step state
to aggregate — but the report's own headline is "N users with buying intent didn't
pay", which needs no funnel, and a founder who has wired events but not yet confirmed
their steps is the founder most worth emailing. Test-mode projects are excluded: a
sandbox must never send mail.

### 2026-10-29 · A week with nothing in it gets no email, and an empty project is not "broken"

`weeklyReport()` returns `empty` and the job records the skip rather than sending.
A Monday email that says "nothing happened" every week is how a founder learns to
filter us.

Part 5 (tracking health) is "only when something is broken", and the first version
made that false forever: a project that had never sent an event has every metric
switched off, so `empty` was never true and a brand-new project would have been
emailed weekly about its own setup. Switched-off metrics are now reported only once
the project has activity, and capped at three — the section exists to prompt one
action, not to duplicate the setup screen.

### 2026-10-29 · Installing a chat app also selects it

The OAuth callback sets `alertChannel` as well as storing the webhook. A founder who
has just connected Slack means "send my alerts there"; leaving the setting on `none`
would make the install appear to work and change nothing.

The state nonce is spent BEFORE the code is exchanged, in an UPDATE whose own WHERE
clause requires it unused — so a replayed callback fails before a credential is ever
requested. Errors come back as a message on the settings page, because the founder is
in a browser mid-flow and "Slack refused the install" is something they can act on.

### 2026-10-29 · The dev OAuth mock returns a `.test` webhook on purpose

`https://hooks.slack.test/...` can never resolve: `.test` is reserved by RFC 6761. A
dev install therefore cannot reach a real workspace, and what dev exercises is the
dispatcher's FAILURE path — the half most likely to be wrong. The mock is refused in
production, where it would otherwise hand anyone a working "install" that posts
nowhere.

### 2026-10-29 · The unread badge polls, and stops when the tab is hidden

Server-sent events would hold a connection per founder for a number that changes when
a five-minute sweep finds something — on a serverless host, a function instance held
open for nothing. The badge renders from the server's count, so it is right before any
JavaScript runs, and the 30-second poll only keeps it right. It pauses while the tab
is hidden, because a background tab polling forever is how a dashboard becomes the
reason a laptop fan is on.

### 2026-10-29 · `deleteUser` was missing two tables, and the list was the bug

It deleted from a hand-written list written in M4. `leak_instances` (M8) and `alerts`
(M10) identify their subject with a plain `subject_key` — the subject can be a user,
an account or a step — so neither has a foreign key to `end_users` and nothing
cascaded when a person was erased. On a paid project an alert's stored sentence can
name them, so the name stayed in the feed after the deletion.

Fixed, and then the test was rewritten to make the class of bug impossible: it asks
`information_schema` for every table with a `user_key` column, plus every table that
has both `subject_key` and `subject_kind`, and asserts no row survives for the deleted
key. It also asserts the table COUNT is above a floor, because a catalogue query that
matched nothing would otherwise pass vacuously.

This is the second time a hand-maintained list of tables has been wrong in this
project — `resetData` had drifted across five copies — so the rule is now: if a list
tracks the schema, derive it from the schema.

### 2026-10-29 · The missing-event baseline excludes the window it judges

If the 14-day baseline included the last 24 hours, an outage would drag its own
baseline down: the longer `Signed Up` stayed broken, the lower "normal" would look,
until the check quietly stopped firing. The baseline window ends where the recent
window begins.

The threshold is per event and taken from the founder's own history, so a product with
five signups a day and one with five hundred both get a useful answer, and nothing
under three a day has a baseline at all — a quiet Sunday is not an outage.

### 2026-10-29 · A tracking finding needs its own idempotency key

`alerts`' unique key is (project_id, leak_instance_id), and a tracking alert has no
leak instance. Two NULLs are DISTINCT in Postgres, so every sweep would have inserted
another copy. Migration 0010 adds `dedupe_key` with a PARTIAL unique index covering
only the rows that set it.

Postgres then needs the index's predicate repeated in the statement:
`ON CONFLICT (project_id, dedupe_key) WHERE dedupe_key IS NOT NULL`. Without the
`WHERE` it reports "no unique or exclusion constraint matching the ON CONFLICT
specification", which reads like a missing index and is really a missing clause.

### 2026-10-29 · Retention deletes by time range, not by id or LIMIT

Brief §10 asks for batches "so the table can be partitioned by month later". A delete
bounded by `occurred_at` becomes a partition drop once `events` is partitioned; one
bounded by anything else stays a full scan. Each batch takes the oldest remaining day,
so the ranges are contiguous and the loop ends naturally.

Summaries are written FIRST, inside the same job rather than as a separate scheduled
pass — a summary is derived from raw events, so deleting first would destroy the only
source it could come from. `retention_runs` records both halves, because after the
events are gone that row is the only evidence the order was respected.

### 2026-10-29 · Unclaimed projects are stopped by revoking their keys

Brief §9: unclaimed projects stop ingesting at 14 days and are deleted at 30. The stop
is a key revocation rather than a new flag, because ingest already refuses a revoked
key — so the hot path gains no branch, and a founder who later claims the project gets
a clear "rotate your key" instead of silently working again.

### 2026-10-29 · The audit log shows full timestamps on purpose

Everywhere else a time is coarse, so a masked alert cannot be matched against the
founder's own logs. The audit log is the opposite job: it is the record of what was
done to the project, and "this week" would make it useless for answering when the list
price changed. It also shows the actor's email — a founder's teammate, not an end
user; the masking gate is about the people a founder tracks, not about the founder.

### 2026-10-29 · The legal pages say they are placeholders

Unreviewed text that reads like a privacy policy is worse than a stated gap: a founder
could believe it covers them, and it would be the one page making a promise nobody
checked. What they do state is what the code actually does — encryption at rest,
`DELETE /v1/users/:userId`, the retention windows, and that the AI scrubber strips
personal data before a prompt — because that part is true today and is what someone
evaluating us needs.

### 2026-10-29 · A backtick in a SQL template literal, for the fourth time

Writing a SQL comment inside a `` ` ``-quoted string and using backticks for emphasis
inside it ends the literal and produces a cascade of "',' expected" errors pointing at
prose. It has now happened in M6, twice in M8, and again in M11's dictionary upsert.
Rule for future comments inside SQL strings: no backticks, ever — name columns in
plain words.

### 2026-10-29 · Segment signs the first event of a batch, not the batch

Verified against the live docs on 2026-10-29: the shared secret produces a hex
HMAC-SHA1 in `X-Signature` over the request body — AND, with batching enabled, over
the FIRST EVENT of the batch rather than the whole thing.

A verifier that only hashes the body therefore rejects every batched delivery, which
to a founder looks exactly like a wrong secret. Both shapes are accepted, whole body
first because the unbatched case is commoner and should not pay for a JSON parse.

The one part that cannot be made exact from our side: Segment hashes the bytes it
serialised, and `JSON.stringify` of a parsed object need not reproduce them. It works
for Segment's own output and is the documented approach, but if a founder's batched
deliveries ever fail verification, that is the line to suspect.

RudderStack and PostHog do not sign at all — they forward to a URL with static headers
you choose — so for those the shared secret IS a header value, compared in constant
time. Weaker, and the reason the secret is stored encrypted like any other credential.

### 2026-10-29 · A no-code feed cannot re-authenticate, and should not

The adapter was going to post through `/v1/batch` with the project's secret key. It
cannot: a secret key's token is never stored, only its hash — the
`api_keys_secret_is_hashed` constraint enforces it — so there is nothing to read back.

That is the right design and worth keeping: a leak of the sources table cannot be
replayed as a valid API key. So `handleBatch` gained a `resolvedKey` option instead.
The verified webhook signature is the authentication, and the key's ID is what rate
limiting and the audit log attach to. It skips token auth and nothing else: validation,
dedupe, identity, sessions and the dictionary all still run, which is the whole reason
the adapters go through that function rather than around it.

### 2026-10-29 · The adapter stamps its own source, or the warning cannot fire

Events were being recorded with the source derived from the key kind, so a Segment
feed and a founder's own server SDK both stored `server`. The double-path check looks
for one action arriving from two sources in the same second, so it could never fire —
the two paths were indistinguishable in the data.

`IngestRequest` already had a `source` field; the adapter now sets it. Knowing where
an event came from is most of the point of wiring a feed.

Found while building the test for it, along with a related fact: dedupe by `messageId`
works ACROSS source paths, so reusing ids made the test fail because the second copy
was correctly ignored. Right for a retry; wrong as a model of two independent
integrations, which each generate their own ids.

### 2026-10-29 · The PostHog allow-list is deny-by-default

PostHog's autocapture sends an event per click and input. A drop-list would silently
start accepting whatever new `$`-prefixed event PostHog ships next, so nothing is
accepted unless it is named: `$pageview`, `$pageleave`, `$identify`, `$set`,
`$groupidentify`, plus any event whose name does not begin with `$` (a founder's own).

Its single `distinct_id` is read as anonymous when it looks like a UUID and as a user
id otherwise. Treating a UUID as anonymous is the safe mistake — an anonymous visitor
who later identifies is linked by the pipeline anyway, whereas reading many anonymous
ids as user ids would invent people.

### 2026-10-29 · The generated curl was missing `messageId`

`messageId` is required, and the first version of the plain-HTTP snippet left it out,
so a founder pasting it would have got `invalid_message` three times and no events.
The exit check "generated samples run against local ingest" caught it because the
sample is actually executed rather than eyeballed — which is the only reason to write
the check that way.

It is also the dedupe key, so the snippet now says to generate a fresh one per event
and explains that sending the same id twice is what makes a retry safe.

### 2026-10-29 · The free audit creates an unclaimed project

`createProject` marks a project claimed whenever it has an owner, which is right for a
founder who is already signed in and wrong for the email-only flow: brief §9 wants
unclaimed projects stopped at 14 days and deleted at 30, and a project claimed at
creation would never be swept. `claimed: false` is now explicit, so an abandoned audit
cleans itself up.

The project is usable immediately regardless. "Claimed" means they proved the email by
clicking the magic link, and the goal is a real number in under ten minutes — which
rules out making them go to their inbox before they can paste the snippet.

### 2026-10-29 · The signup guard keeps a hash and a domain, nothing else

The per-IP limit only ever COUNTS, so the IP is stored as a sha256 and never in the
clear — it is personal data in the EU and the plain value buys nothing. Only the email
DOMAIN is kept, not the address: enough to see a hundred attempts from one place, and
not a list of everyone who tried the product and changed their mind. Those people did
not become customers and we should not be holding their addresses.

No IP is not a refusal. Behind some proxies there is nothing to read, and refusing
everyone in that situation would make the product unusable for them.

### 2026-10-29 · The reconciliation reported "clean" against an empty shadow

`reconcile()` counted the primary through `pool()` — the request pool, which connects
as the non-owner role under FORCE ROW LEVEL SECURITY with no project set. It counted
zero every time. So the comparison was 0 against 0, and it reported CLEAN against any
shadow, including a totally empty one.

A check that cannot fail is worse than no check: this one would have invited a restore
that lost everything while looking like it had verified the copy. It now counts through
`withoutProject(..., { worker: true })`, which is the sanctioned escape hatch and the
thing that sets `app_rls_bypassed()`.

It was invisible until a test ran it against a database with rows in it. An empty
primary and an empty shadow genuinely do match, so the first version passed its own
command-line run and looked right.

### 2026-10-29 · The shadow pool was memoized without its URL

`shadowDbPool()` cached the pool and ignored a changed `SHADOW_DATABASE_URL`. Harmless
in production, where it never changes, and wrong everywhere else: a test that repointed
the shadow at a dead host kept talking to the live one, so "the shadow is unreachable"
could not be tested at all. Keyed on the URL now, and the old pool is closed in the
background because nothing should wait on a pool being replaced.

### 2026-10-29 · Ingest queues the shadow copy and never writes it

The exit check is "killing the shadow does not slow ingest", and the only way to keep
that true under every failure — including a hanging TCP connect, which no
statement_timeout can help with — is for the request path never to touch the shadow.

So `handleBatch` takes an `enqueueShadowCopy` callback, hands over the message hashes
of what was actually STORED, and returns. The worker does the copy. `shadowStats()`
reporting zero attempts from the request path is what the test asserts, because timing
alone could pass by luck.

The hashes are of stored rows, so a deduped or rejected message is never queued and the
reconciliation does not report a gap for it. And `shadow-copy` is the one queue with a
`standard` policy rather than `short`: every other queue recomputes something, so
collapsing two jobs is free, while a shadow-copy job carries a specific list and
collapsing it would lose a batch.

### 2026-10-29 · The load test must say what stopped it

The first version printed "200 events/second at concurrency 32" when 2,156 of 2,168
requests had been rejected by the rate limiter. The arithmetic was right and the
headline was nonsense: it was describing how fast we can say no.

A level where 429s exceed 20% of requests is now not a measurement, and the report
names which of three things ended the ramp — a rate limit (a policy you can raise), a
latency budget (a tuning question), or neither (the test was too small to find the
edge). The honest answer for one project is 391 events/second, rate-limit bound.

### 2026-10-29 · Error reporting is a seam, not the Sentry SDK

`@sentry/node` is MIT and would be fine to add. `reportError` / `setErrorReporter` is
deliberately the layer underneath it: one function everything reports through, so
attaching Sentry is three lines at startup rather than an import in forty files.

The default writes the same structured JSON as every other log line, which means a
deployment with no error service still has a searchable error record. Nothing in
`reportError` enriches a report from a request or a row — that is how an end user's
email ends up in an error tracker — so the caller passes what it wants recorded.

### 2026-10-29 · HSTS is production-only, and the API gets no page CSP

A `Strict-Transport-Security` header on localhost teaches the browser to refuse
`http://localhost:3000` for two years, and `includeSubDomains` does it to every other
local project too. It is set only when `NODE_ENV=production`.

`/v1/*` gets `nosniff` but no CSP and no `X-Frame-Options`. It is a machine API called
cross-origin by design: a CSP written for an HTML document means nothing there, and
frame options on a JSON response imply a protection they are not providing. `nosniff`
is the one that matters on an API, because a JSON error body a browser decides to read
as HTML is how content-type confusion becomes XSS.

### 2026-10-29 · The backups gate accepts exactly "true"

`BACKUPS_CONFIRMED` is a statement that backups exist; it cannot create or verify them.
So it accepts the literal string `true` and nothing else — not "yes", "1" or "TRUE",
which are the kinds of thing someone sets in a hurry, and a gate that accepts them is a
gate that was never really closed. There is a test for each.

### 2026-10-30 · `pnpm typecheck` had never checked the web app

M12's CI failed at Build on a real type error in the snippet page: two interfaces are
named `StepDefinition`, one in `packages/engine` (position, importance, expected
seconds) and one in `packages/ingest` (stepId, label, eventName, urlPattern). The page
used the engine's and expected the other's `eventName`.

The reason it reached CI is the finding worth keeping: `apps/web` was not in the root
`tsconfig.json` references, so `tsc -b` had never compiled it. Only `next build`
type-checks the app — and `next build` only began running in CI earlier that day, when
the root `build` script was widened past `./packages/**`. So the dashboard, every
`/v1` route handler and these pages had been type-checked by a step that did not exist
until a few hours before.

`apps/web` is now a project reference, and adding it immediately found two more errors
in work written that same evening: a second `step.eventName` the first fix missed, and
a test assigning to `process.env.NODE_ENV`, which is typed read-only (`vi.stubEnv`
does the job). That is three errors from one line of configuration, which is a fair
measure of what the gap was costing.

The snippet page now reads `label`, `position` and `event_name` from `funnel_steps`
directly, and skips steps with no canonical event: a step matched by a URL rule has
nothing a server snippet can call, and printing an empty `track('')` would be worse
than printing nothing.

### 2026-10-30 · The CSP broke the dashboard, and the screenshot check caught it

M13's security headers set `script-src 'self'` with no nonce. Next streams server
components and bootstraps them with INLINE scripts (`self.__next_f.push(...)`), so the
browser blocked them: hydration never ran, the streamed content never reached the DOM,
and five of the eight dashboard modules were invisible. The shell rendered and nothing
was interactive — for every user, not only in a test.

`pnpm screens` found it, which is the whole reason that check exists: the modules were
present in the RSC flight payload and absent from the live DOM, and nothing else in
the suite looks at a real browser. The first diagnosis was wrong — it looked like a
Suspense reveal race in the scan, and the scan did also need a wait — but the missing
reveal was a blocked script, not a slow one.

The fix is a per-request nonce, not `'unsafe-inline'`, which would have removed the
policy's only teeth. Next reads the nonce from the `content-security-policy` REQUEST
header and stamps it on its own script tags, which is why the header is set on both
the request and the response. `'strict-dynamic'` lets those nonced scripts load their
own chunks without listing every chunk URL.

Two tests now pin it: the script policy must contain a nonce and must NOT contain
`'unsafe-inline'`, and two requests must get different nonces — a reused nonce is
barely better than no policy, since anything that can read one page can inject a
script that passes on the next.

### 2026-10-30 · The screenshot scan was racing React's reveal

Separately, and really: the scan counted `section` elements after `networkidle`, but
Next's streamed content arrives inside a `<template>` and React swaps it in with its
own reveal script, up to ~2.3 seconds later. `page.content()` includes templates, so
the masking scan was never affected; `locator('section')` only sees the live DOM, so
the module checks were.

It had always been a race and had simply been winning it. Waiting for the LAST
module's heading is the fix: if that is visible, everything above it has been revealed.

### 2026-11-08 · The landing page takes over a domain that already has a product on it

dripmetric.com serves v1 — a different product, a drip-email tool — from another Vercel
project, with `/docs`, `/pricing`, `/login`, `/privacy` and `/terms` indexed under it and a
307 from the apex to `www`. Deploying `apps/site` there is a site migration, not a launch,
so three things are decided in code rather than left to the day:

- **The apex is canonical.** Every v2 URL — canonicals, sitemap, JSON-LD, llms.txt — is
  `https://dripmetric.com/…`. Flipping v1's `www` primary (and making it a 308) is a
  dashboard setting listed in `apps/site/LAUNCH.md`; changing every artefact to `www`
  would have been the larger and less reversible change.
- **v1 URLs keep working.** `/docs` and `/pricing` are real v2 pages at the same URLs, so
  their history carries over. `/login`, `/signup` and `/dashboard` go to the founder app's
  sign-in and `/terms` to its terms, as 308s from `next.config.ts`, read from
  `apps/site/content/redirects.json` so the static export (meta-refresh stubs) and the
  checks use the same list.
- **The guide pages are written once.** Each is a Markdown file in `apps/site/content/pages`
  that is both the prerendered HTML and the Markdown copy for AI clients; `site:check`
  compares the leak rules, intent points and event names they quote with the engine and
  catalog source, so a changed threshold fails the build instead of leaving a page that
  quotes the old one.

FAQPage JSON-LD is now emitted where questions are visible, built from the same text as
the HTML. Google stopped showing FAQ rich results on 7 May 2026, so this earns nothing
there; it is kept because it is accurate and costs nothing. The IndexNow key is committed
in `apps/site/public/`: the protocol requires it to be public, and it only proves who may
submit URLs for the host. Submissions are an owner action (`pnpm site:indexnow --submit`),
never a CI step.

### 2026-11-11 · The landing page is rebuilt around one job, and measured against its peers

The page had grown to 14 sections and ~2,570 visible words — 16 screens on a 1440×900
laptop, 26 on a 390 px phone. It explained the whole product: the problem, nine leak
rules in full, the 14-signal intent table, a revenue calculator, an 8-module dashboard
tour, a 4-row category comparison, a privacy-and-performance list, three plans with
add-ons, 12 FAQs. Everything on it was true and most of it was interesting, which is how
a page gets that way.

Before changing it I measured 43 landing pages — product analytics (PostHog, Mixpanel,
Amplitude, Plausible, Fathom, Pirsch, Simple Analytics), revenue and churn (Baremetrics,
ChartMogul, Churnkey, Churn Buster, Paddle Retain, RevenueCat), PQL/intent (Pocus, Common
Room, Warmly, RB2B, Default), onboarding, lifecycle email, and fourteen pages kept as
craft references (Linear, Stripe, Vercel, Resend, Attio, Clerk, Supabase, Polar, Dub,
Raycast, Mercury, Tinybird, Cal, Sentry). Rendered, scrolled and measured, not eyeballed.
The 25 direct comparables: **median 10.0 screens desktop, 13.4 phone, 959 words**; only
8 of 39 show pricing on the home page and 10 show an FAQ. So the old page was 1.6× the
median length and 2.7× the words — not merely "long", an outlier.

**What the rebuild is.** Seven sections, 924 words, 6.2 screens desktop and 9.3 on a
phone: hero with the form, four measured facts, the nine leaks by stage, how it works,
pricing, FAQ, closing form. Everything cut has a page that owns it — `/leaks`,
`/buying-intent`, `/docs`, `/pricing` — and is linked from the section that raises it.
`pnpm site:check` now enforces a budget of 8 sections and 1,400 words of rendered HTML,
because a length problem returns one reasonable addition at a time.

**One action, one wording.** The page asks for a work email and nothing else. "Get early
access", "Claim a founding seat" and a founding-seat checkbox were three asks competing in
one view; the founding seat now lives on `/pricing`, and its button carries `?seat=founding`
to the same waitlist form, which says it recorded the request. Every call to action on the
site reads "Join the waitlist" (`CTA_LABEL`), and the form shows what happens next instead
of emptying itself.

### 2026-11-11 · The palette: teal is the brand and the action, coral is only ever the leak

The old palette was a warm paper-and-ink scheme (`#f6f3ec`, `#1a1714`) with a red accent
used for the mark, the kicker numerals, link underlines, the hero's accent word, section
borders and alert dots alike. When an accent is on decoration and on meaning at once it
stops carrying either (`01-first-principles.md` P2: salience is relative).

Three colours, three jobs:

- **Ink** (`#0b1820` / `#eef2f5`) carries text.
- **One water-teal** is the brand _and_ the primary action (`#0b6e7c` light, `#5bd2e3`
  dark), and the same teal draws the funnel's flow — so "what you can press" and "where
  your users got to" read as one system.
- **Coral** (`#f0553a`) is reserved for the leak: the drop in the mark, the hatched part
  of the funnel bar, the money at stake. Nothing else on the page is coral, so the leak is
  the first thing the eye lands on.

Checked with the design skill's `contrast_check.py`: 38 light pairs and 41 dark pairs, every
text pair ≥ 4.5:1 (body text 18.0:1 light, 17.4:1 dark) and the two sub-4.5 pairs are the
field border and the leak graphic, which need 3:1 as non-text UI (WCAG 1.4.11) and get 3.38
and 3.46. Dark mode is its own theme, not an inversion: its own surfaces and a brighter teal
that can carry text on near-black. The hatched "lost" segment means a colour-blind reader
sees the leak as texture, not hue (WCAG 1.4.1).

**Type: two faces, 52 KB.** Newsreader (serif display), Schibsted Grotesk and JetBrains Mono
— 145 KB across three families — are replaced by Geist and Geist Mono (SIL OFL 1.1, 29 KB +
23 KB). The serif was doing editorial work on a product page; a grotesk at 600 weight with
−0.04em tracking reads as built rather than published, and one family means the headline,
the UI and the numbers share a voice. Mono stays for code and for figures inside the
product samples, where it is the product's own typography.

### 2026-11-11 · What the AI-answer research changed, and what it did not

Checked on 11 November 2026, with the dates each claim carries:

- **Google's own guidance** (Search Central, "AI features and your website", and the AI
  optimization guide published 15 May 2026): a page needs to be indexed and snippet-eligible
  and nothing else — "There are no additional requirements to appear in AI Overviews or AI
  Mode". It states plainly that `llms.txt`, content chunking and AI-specific rewrites are not
  needed, and that Google Search ignores `llms.txt`. SE Ranking's study of ~300,000 domains
  found no citation effect from `llms.txt`, and Ahrefs found 97% of domains with a valid one
  received no requests to it in a month.
- **What this did not change:** we keep `llms.txt`, `sitemap.md` and the `.md` copies. They
  are an owner convention this repo already committed to, they cost one generator run, and
  OpenAI's and Anthropic's crawler docs (OAI-SearchBot, Claude-SearchBot) describe search
  crawling that robots.txt controls — which we allow. We do not claim they cause citations.
- **What it did change:** the home page is now written so a machine reading it finds the
  answer where it looks. Kevin Indig's analysis of 18,012 verified ChatGPT citations
  (Feb 2026) found 44.2% come from the first 30% of a page and that cited passages use
  definitive language and question headings; Microsoft's own AEO guidance (Oct 2025) asks
  for self-contained sentences, question headings and real HTML, and warns against answers
  hidden in tabs or expandable menus. So: the first sentence of the page is the definition
  ("Dripmetric is a revenue-leak detector for self-serve SaaS"), the same sentence opens
  the Markdown copy, the footer and the JSON-LD; the FAQ answers each name the product and
  stand alone; and the `<details>` answers are in the HTML whether open or closed.
- **The FAQ is chosen, not accumulated.** Seven questions, each one a question an answer
  engine is actually asked about a product in this category — including "Is Dripmetric an
  email or drip-campaign tool?", because npm still describes v1 as a drip-email SDK and
  that is the wrong answer we most need on the record. Questions a guide page owns (what a
  revenue leak is, how the score is computed) are answered there, not duplicated here.
- **What nobody can promise.** SparkToro and Gumshoe ran 12 prompts about 2,961 times
  (Jan 2026) and found a <1-in-100 chance of two identical brand lists, ~1 in 1,000 for
  identical order. Ahrefs' 75,000-brand study found branded web mentions correlate with AI
  Overview presence (Spearman 0.664) three times more strongly than backlinks (0.218), and
  a Paradigm analysis of 370K citations found brand homepages are 3.2% of citations for
  recommendation answers while "best/top" listicles appear in 48.1%. Which is to say: the
  home page is not the lever. `apps/site/LAUNCH.md` §5 already holds the lever — be in the
  listicles, the threads and the directories — and nothing on this page can substitute.

### 2026-11-11 · The samples are the product's own output, not an illustration

The hero shows a funnel and the alert Dripmetric would send about it. The alert's title and
field labels are built by `packages/engine/src/alerts/payload.ts`, its sentence is the one
`packages/engine/src/leaks/rules.ts` writes, and the rule printed under it is the engine's
own `LEAK_DEFINITIONS` text — now also checked by `pnpm site:check`, which fails if
`src/content/site.ts` stops quoting a rule verbatim.

Both carry a visible "simulated data" label, which is the standing rule for this site. The
funnel's leak step is drawn as a hatched segment with the count of people who stopped
("587 people stopped here"), rather than a percentage, because a count is the thing a
founder reacts to and the percentage is derivable from the numbers already on screen.

### 2026-11-12 · Starter is $24.99, and the site follows the product

The site said $39 a month (list $49), $390 a year (list $490), and a $390 founding seat
locked for life — from the Ground Truth "Pricing & packaging" decision of 28 Oct 2026.
The product says $24.99: `STARTER_PRICE_MINOR = 2_499` in
`packages/engine/src/reports/weekly.ts`, which the Monday report's payback line is
computed from ("Starter is $24.99; at your $9.00 price, saving 3 users covers it"), and
the `starter` row seeded in `packages/db/migrations/0001_foundations.sql`, both from
brief §9. `apps/site/LAUNCH.md` had been carrying the disagreement as a launch task.

The founder settled it on 12 Nov 2026: **$24.99, and the site is what changes.** That
reverses the 28 Oct pricing decision, knowingly.

**The yearly price and the founding seat are off the site, not re-priced.** Every other
number on the old pricing page was derived from the monthly one — the $390 year is ten
months of $39, the struck-through $49 and $490 are its list prices, and the founding seat
is defined as "Starter's yearly launch price, locked for life". With the monthly price
changed, none of them follows, and a price nobody has decided is not a price to publish.
So Starter is monthly-only at $24.99 until a year is priced, and the pricing page answers
"Is there a yearly plan?" with "Not yet".

What that removed, and what has to come back with it: the founding-seat column and
section on `/pricing`, its FAQ answer, the "launch price held for 12 months for anyone who
starts by 30 June 2027" line, the second button on the pricing page's call to action, the
`?seat=founding` path through the waitlist form and the `founding_seat` field it posted,
and `NEXT_PUBLIC_FOUNDING_SEAT_URL`. The form is one field again. Keeping an unreachable
code path against a future price would have been worse than deleting four small pieces and
adding them back when there is something true to put in them.

Unchanged: the add-ons ($299 teardown, $499 concierge setup) do not depend on the Starter
price, and the `$49.00 at your list price` in every sample alert is the _simulated
founder's own_ price, not Dripmetric's — a distinction worth keeping in mind before a
find-and-replace on "$49".

### 2026-11-18 · The landing page says only what is true today, in text, with no prices

The founder's brief for this pass, against the waitlist playbook dated
19 Nov 2026 that came with it: the first screen shows something true that Dripmetric claims, in as few words
as possible, with no made-up graphics; then the problem, how Dripmetric solves it, how it
helps once something is detected, a sample setup, and a FAQ that carries what Dripmetric
never touches. Not a single mention of pricing, anywhere on the site.

**The graphics went.** The hero's simulated funnel and Slack alert were labelled
"simulated data", which was honest but beside the point: on the first screen they read as
a product shot of something the visitor has not seen. The first screen is now the claim,
one sentence of what Dripmetric is, the form and three facts that are true of the shipping
code. The share image is text only for the same reason. The only non-prose element left on
the page is the install code, because that is literally what a founder pastes.

**The claim uses "see", not "fix" or "solve".** Dripmetric finds, measures and reports
leaks; it does not act on them. The founder described email nudges to a user who leaves
mid-way as something offered. They are not built: `docs/publishing.md` lists "Nudges and
recovery" under _What is not built_, CLAUDE.md calls them a later layer, the `suggested_actions`
entitlement has no UI, and the only email the system sends goes to the founder (login
links, the digest and the weekly report, `apps/worker/src/mailer.ts`). So the page does not
claim them, and the wording about the founder's users changed from "never contacts" to
"does not message" — true today, and not a promise the roadmap would have to break.

**The page, top to bottom** (the playbook's page anatomy, adjusted to the founder's order):
the claim and the form; the problem, in four sentences and three examples, with two
third-party figures labelled as such; how Dripmetric finds leaks (the nine rules by stage);
what you get when something leaks (six built features, each naming its module in
`src/content/site.ts`); a setup walk-through with the real install code; eight questions,
including "What does Dripmetric never touch?", "Who is it for?" and "What happens after I
join?"; and the form again. The closing headline went from "Find your first leak this
week" to "Join the private beta": invitations go out in weekly cohorts, and a visitor who
joins today is not promised a leak this week (playbook B1).

**No prices, site-wide.** `/pricing` is a 308 to the home page (it was indexed under v1 and
v2, so the URL keeps working). Plan names and prices came out of the leaks, buying-intent
and PostHog guides; masking is now described as what it is by default ("an alert shows a
person as a masked tag"), which is true without saying what unmasks it. The JSON-LD has no
Offer nodes, because structured data only says what the page says. The PostHog comparison
lost its pricing row and its "which is cheaper" question: a comparison that priced one
side and not the other would have been worse than none. The product still prices Starter
at $24.99 (`STARTER_PRICE_MINOR`); only the site is silent.

**What did not change:** the colours, the type, the nine rules, the guide pages' substance,
`llms.txt` and the Markdown copies. The playbook lists Markdown copies under "what not to
spend time on" for Google; they stay because they are maintained by one command and serve
non-Google clients, not because they are expected to move rankings.

### 2026-11-20 · The waitlist lives in the product's database, behind a role that can only add

The founder is launching the landing page before the product, with the waitlist stored in
the database the product will use, because "the same page will become the main landing
page with signup". So the list is a table beside `founder_users` (migration 0013), not a
form service: when signup opens, an invite is a join on the email address.

**Where the endpoint lives.** In `apps/site`, as `POST /api/waitlist`, not in the founder
app. The founder app is not deployed, and a same-origin endpoint needs no CORS and fits the
site's existing CSP (`connect-src 'self'`). Its logic is a plain Request → Response function
(`src/lib/waitlist-handler.ts`) with the database, clock and hand-off injected, so it is
tested without Next.js; the database code is `@dripmetric/db/waitlist`, a separate entry
point that loads no tenant scope, no `dbEnv()` and needs no encryption keys.

**Least privilege.** A public website's credential is the one most likely to leak, so the
site connects as `dripmetric_site`, which can execute two `SECURITY DEFINER` functions and
nothing else: `waitlist_join` (insert, `ON CONFLICT` on `lower(email)` does nothing) and
`waitlist_mark_forwarded` (only rows from the last 15 minutes, so a leaked credential
cannot mark the backlog as sent). It cannot select, so it cannot read the list, not even
the row it just wrote. RLS is on with no policy, so every non-owner sees nothing. The
founder app's role is revoked too, despite 0001's default privileges, until the invite
flow asks for access in its own migration. On Supabase the API roles (`anon`,
`authenticated`, `service_role`) get default grants on new objects; 0013 revokes them,
and the go-live steps switch the Data API off.

**Off until told.** The founder asked that the endpoint take nothing "unless told so", and
that the welcome-mail automation be a placeholder. Two switches, each on only for an exact
value: `WAITLIST_INTAKE=open` (checked before the body is read) and
`WAITLIST_AUTOMATION=on` (plus an https URL and a 32+ character secret, or it stays off and
logs why). The hand-off is a signed webhook (Stripe's `t=…,v1=HMAC-SHA256("t.body")`
scheme, so any receiver can verify it) sent with `after()`, never in the visitor's path.
`forwarded_at` is an outbox column: addresses that arrive while the automation is off or
down wait there, and `pnpm waitlist:forward --send` delivers them.

**No IP is written down.** Rate limiting is in memory, five tries per IP per ten minutes
per instance, because the privacy page says the IP is not stored with the address.
Vercel's firewall is the layer for real floods. A repeat address answers exactly like a
new one, so the form cannot be used to test who has signed up. Log lines never contain the
address.

**TLS, checked against the installed `pg` rather than recalled.** A connection string with
no `sslmode` connects in plaintext, and any `sslmode` overrides an `ssl` option given
beside it, with `require` meaning verify-full against the system CAs, which Supabase's
own CA is not among. `packages/db/src/tls.ts` therefore verifies against
`DATABASE_CA_CERT` when it is set, removing the string's TLS parameters so they cannot
override it, and the site, the migrate CLI and the waitlist CLI refuse a remote host that
would be reached in plaintext. The founder app's pools use the certificate when it is set
and are otherwise unchanged.

**A bug found on the way.** The migrate CLI set the published development passwords on
`dripmetric_app` whenever `NODE_ENV` was not `production`. `docs/publishing.md` ran it
against Supabase without that, with the dev `.env` loaded, so following the doc would have
left the production app role with a password anyone can read in this repository. Now the
passwords are only ever set on a local database, whatever `NODE_ENV` says.

**The static export.** GitHub Pages cannot run a POST handler and `next build` with
`output: 'export'` fails on one. Server-only files end in `.server.ts`, and `pageExtensions`
includes that extension only in the server build; the export's form falls back to
`NEXT_PUBLIC_WAITLIST_ENDPOINT` or email, as before. `apps/site/vercel.json` builds
`@dripmetric/db` before the site (`pnpm --filter @dripmetric/site... run build`), checked
in a clean checkout with no `dist/`.

**Privacy page.** Updated to what now happens: the address, the form and the time are
stored in Dripmetric's own database, the IP is not, and the only other companies that
handle the address are the site and database hosts and, once there is one, the email
sender. Not lawyer-reviewed, like the rest of the page.

### 2026-11-21 · The public site is general; the exact rules are for invited founders

The founder's review: buying intent was over-explained, the home page read like the whole
product spelled out, the problem section used made-up scenarios, and the three ticks under
the first form and the rule text and tags under each leak stage were bulk. Asked where the
exact detail should live, the founder chose **invited founders only**: every public page
stays general, `/docs` keeps only the install steps, and the precise rules, thresholds,
intent points and the full event list are for people with an invite.

**What changed.** The hero lost its three ticks. "Revenue rarely leaks loudly" is now
general statements plus three linked, third-party findings (Userpilot on activation,
ChartMogul's 2026 report on trial conversion, Recurly on failed payments), held once in
`RESEARCH` in `src/content/site.ts`. The leak stages are three lines with one link to
`/leaks`. The features, setup steps and FAQ lost their specifics ("76 canonical events",
"at most 10 a day", "5,018 bytes"). `/leaks` names the nine with one plain sentence each
and no thresholds; `/buying-intent` says what the score is, why it matters, what it is for
and three principles, with no points table, bands, decay rate or calibration numbers;
`/docs` dropped the 76-event catalog; the PostHog comparison and the benchmark guide lost
the two rules they quoted. Home went from 1,326 to 1,122 words, `/leaks` from 2,188 to
583, `/buying-intent` from 1,234 to 396, `/docs` from 3,148 to 1,391.

**Research only where it can be checked.** OpenView's product-qualified-lead research was
the obvious source for buying intent, but its pages now serve an empty template or a 404,
so nothing is cited from it. Every figure on the site is one that was read at its source.

**The check now guards the opposite direction.** `pnpm site:check` used to fail unless
every rule, point and event appeared on the guide pages. Now it fails if `/leaks` stops
naming a leak the engine has, if any engine rule sentence (leaks or intent) appears in
`content/`, `src/content` or `src/components`, or if the install guide uses an event name
that is not in the catalog. Planting a rule sentence on a page was tried and fails the
check.

**What this does not do.** Both GitHub repositories (`harshit110927/dripmetric-v1` and
`dripmetric/dripmetric-v1`) are public, and the rules live in `packages/engine`, the
events in `packages/catalog` and every threshold in this file. Keeping the detail to
invited founders needs the repositories made private; that is the founder's call and is
flagged to them. The in-app reference for invited founders is to be built with the
founder app.

### 2026-11-25 · Eight founder calls on the public site, and the audit fixes that follow

An SEO and AI-search audit of dripmetric.com (22–23 Nov) found eight problems on the live
site. The founder made eight calls on 25 Nov, and the site now follows them.

**The calls.** (1) Say very little about how the buying-intent score works: it is neither
universal nor final. (2) Say only that the beta is free. (3) Name no person anywhere: the
site is about the product. (4) Drop the earlier identity completely: no history line, no
mention of the old product. (5) No terms until launch. (6) No reference to npm: the
founder is removing the old package from the registry. (7) No analytics: there is no
budget for it. (8) Allow every crawler, AI training crawlers included, for visibility in
AI answers.

**What changed.**

- `/login`, `/signup` and `/dashboard` redirected to `app.dripmetric.com`, which does not
  answer; they now go to the home page and its waitlist. `/terms` is a 404, not a redirect
  to a page that does not exist.
- `/docs` is "Set up Dripmetric": no install command, no package path, no script tag on
  `cdn.dripmetric.com` and no `curl` to `api.dripmetric.com` (neither host is live). The
  install steps and keys come with an invite. The home setup section keeps its sample calls
  without the import line. `site:check` fails on any npm or package-path reference in
  `content/`, `src/content` or `src/components`, until that is lifted at launch.
- `sitemap.xml` is generated by `site:markdown` from `updated_at`, so `site:markdown --check`
  fails if a lastmod disagrees with the inventory; it had said 18 Nov and 8 Nov for pages
  changed on 21 Nov.
- The PostHog comparison no longer says the score is "published": since 21 Nov it is not.
  It says "a ready-made 0–100 score; each person's score shows the behaviour behind it",
  which is what `/buying-intent` already promised.
- The `/buying-intent` H1 matches its title: "What a buying-intent (PQL) score is".
- New pages: `/about` (what Dripmetric is and is not, who it is for, private beta and free
  during it, contact; AboutPage), and the hubs `/guides` and `/compare` (CollectionPage
  with an ItemList of what the page lists). The header is now The nine leaks, Guides,
  Compare, Docs; pages under a hub carry it as the middle breadcrumb. `site:check` fails
  if a hub misses a page under its path or an ItemList entry is not linked on the page.
- The byline reads "By Dripmetric · Updated <date>", not "Written by the Dripmetric team";
  `site:check` fails if any JSON-LD node is a Person.
- The home FAQ answers "How much does Dripmetric cost?" with "Dripmetric is free during the
  private beta." No Offer markup: a free beta is not a price list.
- `robots.txt` records that every crawler is allowed on purpose.

**Left as it was.** The FAQ "Is Dripmetric an email or drip-campaign tool?" stays: it says
what the product does today, mentions no earlier product, and is the clearest answer to a
confusion the name invites. `/buying-intent` keeps its three short principles, with no
points, bands or decay rate. www → apex was already a 308 when checked on 23 Nov.

## M14–M19 — The done-for-you service

### 2026-12-06 · The milestones run as one loop, on stated defaults

The founder asked for M14–M19 to be built as a loop — build, test in containers,
compare with real-world use, harden — rather than stopping after each milestone for
"continue" (CLAUDE.md rule 1). That instruction is the founder's and it is followed. The
eight product decisions in `docs/build-plan.md` were not answered; each runs on a
default listed in `docs/founder-actions.md` §1, where the founder can overrule it. Part 1
of this file is unchanged.

### 2026-12-06 · The worker image installs pnpm with npm, not corepack

The first build of `docker/worker.Dockerfile` failed at `corepack enable`: the corepack
bundled with Node 22.12 carries npm's old registry signing keys and refuses to verify
pnpm ("Cannot find matching keyid"). This is not a sandbox quirk; any host building the
image would have hit it. The image now runs `npm install -g pnpm@10.28.0`, the exact
version in `packageManager`, and then `--frozen-lockfile`, so the image is built from
the lockfile CI tested or not at all. It runs as the non-root `node` user.

### 2026-12-06 · `check:prod-env --file`, because `--env-file` belongs to Node

`tsx` forwards `--env-file` to Node, which loads the file relative to `packages/db`
before the script runs; a relative path failed with "node: .env: not found" and an
absolute one was silently loaded into the environment being checked. The option is
`--file`, and a relative path is resolved against the caller's directory (`INIT_CWD`).
The check never prints a value, so its report can be pasted anywhere.

### 2026-12-06 · M15: Stripe is read with a restricted key, by polling, in two shapes

- **Only restricted keys (`rk_`).** A full secret key could refund, delete and move
  money; we need eight read permissions (`STRIPE_READ_PERMISSIONS`), so `sk_` and `pk_`
  keys are refused before anything is stored. The key is encrypted like every other
  credential; the screen shows only its last four characters (`stripe_sync.key_hint`).
- **Polling, not webhooks.** Reading `/v1/events` every five minutes needs only read
  permission, so the client configures nothing in Stripe, and a missed poll heals
  itself because Stripe keeps events for about 30 days. A webhook endpoint would need
  write permission to create.
- **Our own client, GET only, one host.** `createStripeHttp` refuses any host but
  `https://api.stripe.com` outside development, any path that is not `/v1/<segments>`,
  and never puts the key or Stripe's body in an error. Not Stripe's SDK: we need four
  GETs, and owning them is what makes those promises checkable.
- **Pinned version, two shapes.** Requests ask for `2026-09-30.endive` (read from
  Stripe's published spec on 6 Dec). Events are rendered in the version current when
  they happened, and Stripe's 2025 versions moved `invoice.subscription` under
  `parent.subscription_details` and removed `invoice.charge`/`payment_intent`, so the
  mapper reads both shapes. The contract test checks the current shape against
  `stripe/stripe-mock`.
- **History: 90 days, never guessed.** The newest 29 days come from Events (every
  fact, failures included); older days from the invoice and subscription lists, which
  prove payments, trials and cancellations with exact times but never a failure date —
  so that stretch has no failures in it, by design.
- **One payment, one row.** When Stripe is connected it owns billing events
  (`stripe_sync.owns_billing_since`). The import skips billing names the founder
  already sent before that moment; afterwards the pipeline filters the founder's copies
  as `billing_owned_by_stripe`. Nothing is deleted.
- **First payment vs renewal.** A paid invoice is `Subscription Started` only the first
  time a customer pays more than zero. The project's own events say who has paid; for a
  customer whose first payment in a run is not a subscription's first invoice, the sync
  asks Stripe for one earlier paid invoice. Without it, a customer who first paid a year
  ago had their renewal counted as a new subscription (the fixture `cus_e`).
- **Connect is rate-limited.** The connect form checks a pasted key against Stripe, which
  makes it an oracle for testing stolen keys; five attempts per project per hour, each
  refusal in the audit log with a reason code, never the key.

### 2026-12-06 · Billing events are not activity

The payer-going-quiet leak counted every event as an "active day", payments included.
The M15 comparison (the same 80 simulated journeys, payments once from the founder's
events and once from a simulated Stripe account) found three payers flagged only on the
Stripe side: Stripe-fed trial ends sat in their baseline weeks and inflated it. The flaw
was older than Stripe — an automatic renewal counted as the customer being active, which
hides the very payer the leak exists for. Active days now exclude the catalog's billing
events (`NOT_ACTIVITY_EVENTS` in `packages/ingest/src/leaks/facts.ts`). After the
change the comparison is exact, and the existing leak suites (271 tests) are unchanged.

### 2026-12-06 · M16: the audit is aggregate, and silence is not good news

- **Aggregate by construction.** The audit holds counts and money keyed by internal
  person keys, never an identity, so it is the same on a free project and a paid one
  and cannot leak a name; the loader test serializes it and finds no user or Stripe id.
- **Windows count back from now — except on simulated data.** The first render of the
  simulated Ledgerly said "nothing lost" next to a dashboard full of leaks: its data
  ended on 30 July and the windows counted back from 6 December. A simulated project
  (new `simulatedData` setting, set by `pnpm sim` and `pnpm screens`) is audited as of
  its last event and says so.
- **The same render showed the real-project version of that bug.** A live project whose
  tracking stopped would also have read "nothing lost". A readiness check now says "No
  events for N days — 'nothing lost' may only mean the tracking stopped" after 3 days.
- **Formula words follow the money.** An abandoned checkout was described as "charged";
  each line now says what its amount is (due, attempted, in the checkout, last payment,
  refunded, disputed), with a test that pins the checkout wording.

### 2026-12-06 · M17: an invitation is an email waiting to be proven

- **No invite token.** A magic link already proves the person controls the address, so
  an invitation is a row for that address, accepted the next time it signs in. One
  proof, nothing extra to leak, and an invite outlives a 15-minute link: the email says
  to sign in again if the link has expired.
- **An owner invite hands the project over.** On acceptance every other owner becomes a
  member. That is the operator's last setup step, and it is what makes "the client owns
  their data and can remove us" true in the database rather than in a promise.
- **Roles are enforced in `members.ts`, not on pages.** `withOwnedProject` still admits
  any member (the work needs it); deciding who is in the room checks `owner` below the
  page, so a forged form cannot get round it. Before M17 any member could do anything.
- **Plan changes are a command, not a button.** Nothing takes payment yet; a client is
  moved onto `managed` with `pnpm project:plan` after their invoice, as the owner
  connection, over verified TLS, audited.
- **The hours cap warns and never blocks** (180 minutes a month, founder decision 5).

### 2026-12-06 · M18: a recommendation is judged by the metric that found it

- **Each cause has its own before-and-after.** Declined buyers who went on to pay,
  failed renewals recovered, checkout starters who paid within two hours, trials ending
  in a payment, quiet high-intent people who paid, customers who did not cancel,
  payments not refunded or disputed. Counted per person (one buyer declined three times
  is one declined buyer), from raw events, over `signalDays` either side of going live.
  M10's funnel comparison measures one step, and most causes are not in a step.
- **The verdict is a two-proportion test at 95%, and "too few" is a verdict.** Under 20
  people on either side it says "Too few to tell" with the counts, rather than a
  percentage that means nothing. A change can also make things worse, and says so.
- **Judged once both windows and the follow-up are over, then frozen.** Before that the
  answer is "too early, from <date>". The nightly job and the button give the same
  answer; a measured recommendation is never measured again.
- **The owner approves; anyone on the project ships, measures or drops.** Approval is
  consent to change the client's product, so it is the owner's.
- **Evidence is built on the server from the 30-day audit**, never taken from the form,
  so it is aggregate by construction and cannot be made up.
- **Outcomes return as fixed codes**, never text from a request or an error, so a link
  cannot make the page say something we did not write.

### 2026-12-06 · M19: the monthly report is frozen, reviewed, and sent once

- **Drafted by the worker, sent by a person.** The job never emails a client; the
  operator reads the draft, adds a note and sends it. A report is frozen when drafted
  and can be rebuilt only while it is a draft, so the client reads what was reviewed.
- **Paid in counts invoices and one-time checkouts.** A subscription's checkout and its
  first invoice are the same money; counting both would double it.
- **The ledger is joined on the person, never on time.** A payment is listed only
  after a leak flagged for that same person, within 30 days (the audit's window), one
  payment per person, under "Money that arrived after we flagged it" and a caveat that
  it shows timing, not cause. Leaks about a funnel step never enter it.
- **Sent to the owners.** The client owns the project; the operator is a member who
  already read it.
- **The share link** is a 256-bit token, stored as a SHA-256 hash, scoped to the
  project in the URL, opening only a sent report, for 90 days, turnable off. It leaves
  the operator's note off (written to the client, not to whoever they forward it to),
  is not indexed, sends no referrer, and every failure is the same 404.
- **Gated on data, not age.** A client connected this week with Stripe history gets
  last month's report; a project with nothing from that month gets none.
- **A plan feature, `monthly_report`, on `managed` only**, like every other gate.

### 2026-12-06 · After M19: security review and real-world check

- **An invitation counts only while its sender is still an owner**, checked at
  acceptance in the same transaction. Accepting an owner invitation cancels every other
  open invitation on the project, and no invitation lowers an owner. Found by the
  security review: otherwise an operator could invite a second address of their own
  during setup and take the project back after handing it over.
- **Signing in still accepts an invitation, without a separate click.** The client
  should not need two steps to own their own project. The email names the sender and
  says to ignore it if they are unknown; the owner can remove anyone. Revisit on the
  first report of an unwanted invitation.
- **Sign-in links are limited per address (5 an hour) and per network (20 an hour),
  never across everyone.** The first version capped everyone at 300 an hour, which let
  one person lock all founders out. Links sent on someone's behalf (invitations, new
  clients) are not held to the operator's network; they have per-project and
  per-person limits instead. Over any limit the login form answers exactly as it does
  otherwise.
- **Sign-in records are deleted after 7 days.** The limits need an hour; older rows are
  only a list of addresses, some typed by strangers.
- **RLS on the founder account tables, too.** Not tenant data, but a scoped query that
  forgets a filter must still see only its own project's founders.
- **A too-small window waits and widens before "too few to tell" is frozen**: the cause's
  `signalDays`, then twice, then four times, never past 90 days each side. Found by the
  real-world check: at $10k a month, a 21-day window holds 9–18 failed renewals, so the
  most valuable fixes would never have been judged.
- **An unpaid trial is money at risk only if the person used the product** (Activated or
  the Core Action before the trial ended). The rest are counted in the formula, not
  added as money. A project that sends neither event keeps the old count, with its
  formula, rather than lose the line. Found by the real-world check: 75–95% of no-card
  trials end unpaid, mostly unused, and valuing them all would make the audit's largest
  number one a founder would not believe.

### 2026-12-08 · The landing page sells the done-for-you audit, and opens on a sourced pain

The founder's landing-page guide (8 Dec 2026) and the service plan (M14–M19, merged to
`main` in PR #13) change what the site sells: a done-for-you
revenue-leak audit for self-serve SaaS on Stripe, not a self-serve detector. The founder
also asked for a page built like an indie maker's landing page: the most expensive pain,
backed by a source, as the headline; then the answer, step by step; then the waitlist;
few labels and short, strong copy. The 25 Nov site calls (`claude/sharp-dijkstra-c32crt`)
were merged first, so this builds on them.

**Defaults picked (engineering, not product calls).**

- **The headline is a published figure, with its source under it.** "22% of SaaS churn
  isn’t customers leaving. It’s cards failing." — Churnkey's involuntary-churn benchmarks,
  from Stripe's data, opened on 8 Dec. Not the "20–40%" range (a vendor's recovery claim)
  and not Recurly (its benchmarks state no share of churn); `/leaks` now cites Churnkey too.
- **Two problem figures are complements**, and the page prints the published figure beside
  each so the subtraction is visible: 62.5% (Userpilot's 37.5% average activation) and 92%
  (ChartMogul's 8% median free-to-paid).
- **One ask.** Every "Get your free money audit" goes to the waitlist form at the end of
  the story; the hero button scrolls there rather than asking before the story is told.
  The form's note says plainly that it is a waitlist and the audit is set up on invite.
- **No section labels or reassurance ticks**, per the founder's request and the 21 Nov call.
- **A simulated audit**, in the money audit's own labels and formula shapes (M16), marked
  simulated in the card and in its caption. The numbers add up.
- **`/security`** is written from `docs/security.md` §3–4 and the guide's trust table only.
  The poll interval and the connect rate limit are described ("every few minutes", "a few
  keys an hour"), not stated. Deleting a whole project is not promised: it is not built.
- **Structured data**: a Service node for the audit on `/`, the SoftwareApplication kept
  for the free level, no Offer until prices go live, no Person.
- **Palette "ledger"**: paper and ink, red for money lost, green for money kept and the
  action. Every text pair re-checked for WCAG AA in both themes; icons and `og.png`
  redrawn. The SEO, AEO and GEO structure is in `docs/seo/2026-12-08/`.
- **Wrong claims removed** from every public page: "never connects to Stripe" / "no
  billing integration" (Stripe is now read with a read-only key), Slack and Discord alerts
  to the founder (the operator gets alerts; the founder gets the report), "free during the
  private beta" (the audit and the free level are free; prices at launch).

**Still the founder's to decide** (product calls, not made here): that the money audit is
free and is the single ask; a waitlist rather than a booking link; the service's name,
prices and any guarantee; when to publish an anonymised real audit.

**Checked against the code after merging `main`.** The page was first written from the
service docs; once M14–M19 were on `main`, each claim was checked against the code: the
audit's labels and formula wording (`packages/engine/src/audit/money.ts`), the report's
parts (`packages/engine/src/reports/monthly.ts`), the eight permissions
(`STRIPE_READ_PERMISSIONS`), the connect limit (`STRIPE_CONNECT_ATTEMPTS_PER_HOUR`), the
90-day history (`STRIPE_BACKFILL_DAYS`, with the service plan's 13-month retention), the
90-day share link (`SHARE_LINK_DAYS`) and owner-only member removal. All held; only the
report part's wording changed, to match the report's own heading.

**Restored in the merge.** PR #13's merge of `main` had dropped the whole 2026-11-25 entry
from this file; it is back, above the M14–M19 section, word for word from PR #12.

---

## 2026-12-10 · The journey, with no person in the loop (M20 onwards)

### 2026-12-10 · No person in the loop: the operator layer is removed

**Product call, made by the founder:** "keep it all analytical only". The done-for-you
service (M17's hours log and portfolio, M18's recommendations, M19's monthly report and
share link) assumed an operator serving clients, so it is gone: code, tests, screens and,
through migration 0020, its tables. Managed projects move to `starter`. Kept: members,
invitations and handover (a founder still adds a cofounder or hands a project over), the
Stripe connector (M15) and the money audit (M16), whose facts feed the journey's money.

The "why" layer (exit questions, voice notes, interviews) is deferred by the founder
until real products have been analysed and there is a research-backed hypothesis.

### 2026-12-10 · The journey engine is a separate Rust program

The founder asked for the engine to be separate, in Rust or another fast language, with
the rest modular. `engine/` is a Cargo workspace: `core` (pure), `store` (Postgres),
`engine` (the binary). Its contract is the database: it reads the tables ingest already
keeps and writes only `journey_*` tables (migration 0021). The worker runs it per project
as a child process and reads one JSON line, so nothing in TypeScript depends on how it
works inside.

**Ingest stays TypeScript.** The per-event hot path (validate, dedupe, store, step state)
is bound by database round trips, not CPU, and is already proven by M1–M13's checks. The
engine takes the work that is CPU-bound and grows with people: every person's place in
the journey, thresholds, branches, money. Rewriting ingest would re-prove all of M1 for
no measured gain.

**What it reads.** Compact tables (`user_step_state`, `end_users`, sessions per person)
every run; raw `events` only for billing, folded per person into `journey_billing`.
**Incremental** refolds only people with billing events received since the last run's
watermark, less a 15-minute overlap (a transaction that began before the watermark can
commit after it; refolding twice is harmless). **Full** rebuilds every fold: nightly, and
after every recompute, because a remapped event name can turn old events into payments.
Runs for one project are serialised by a transaction-scoped advisory lock.

**Proven:** the Rust per-step counts equal the TypeScript engine's on the simulator
(reached, finished, dropped, stuck now, timed completions, the stuck bar, the median),
and two incremental runs over a product loaded in halves give the same digest as a full
rebuild. Clippy's `disallowed-methods` fails the build on a clock read in `core`.

### 2026-12-10 · The engine's database connection

- **Worker URL.** rust-postgres prepares statements, which Supabase's transaction pooler
  does not support, so the engine uses `WORKER_DATABASE_URL` (direct or session pooler),
  like pg-boss.
- **Refuses to skip RLS.** It checks `rolsuper OR rolbypassrls` for its role and stops,
  so a connection string pasted with the owner's credentials cannot step round the wall.
- **TLS like tls.ts.** With `DATABASE_CA_CERT` the server is verified against that CA
  only, hostname included; a remote database without it is refused rather than reached
  in plaintext or unverified.
- **The engine's TLS uses ring**, not aws-lc-rs: no C toolchain in the build and an
  Apache-2.0/ISC licence. rustls marks ring's provider deprecated for lacking
  post-quantum key exchange; classical TLS 1.3, which the TypeScript side uses too, is
  the bar here.
- **Errors** print the server's message and SQLSTATE, never its DETAIL line (which can
  quote row values) and never the connection string.

### 2026-12-10 · The licence check covers the engine's crates

`pnpm check:licenses` also reads `cargo metadata` for `engine/` and fails on a GPL/AGPL
crate or one with no licence declared. The engine never ships to a customer, but one
rule is easier to keep than two. CI's checks job installs Rust for it; a new `Engine` job
runs rustfmt, clippy with warnings as errors, and cargo test against Postgres.

### 2026-12-10 · The journey map (M21)

**One place per person.** The map answers "where is everyone now", so a person is in
exactly one place. Before paying it is the furthest required step they are on, and they
are moving, stuck (idle past that step's stuck bar) or gone (quiet 7+ days, the same
`QUIET_DAYS` as a comeback). After paying it is the single worst thing true of them, in
this order: refunded or disputed after their last payment, cancelled, card failed,
cancelling, quiet payer (14+ days), upgraded, renewed, first period. Worst first because
the map exists to point at money at risk.

**Who is on it.** First seen in the last 90 days, billed in them, or paying now. A payer
from a year ago who still pays is on the map; a visitor from a year ago who left is not.

**Judging a step.** Its own history first: the last 30 days against the 60 before, when
both have 20+ people who either got through or stopped. Without that, the product's
other steps, pooled. Bad needs both a significant difference (z ≤ −1.96) and a gap of
5+ points, so a big product does not turn red over a hair. Severity 1–3 by the gap
(under 10, under 20, 20+ points). Under 20 people: grey, "too few to tell", with the
count. **Paid is only compared with its own history**: comparing paying with an
onboarding step said "41% against 82%" on the simulator, which is true and means
nothing.

**Money on a branch.** Real amounts for payers, per currency, never converted. For stuck
and gone people an estimate, labelled as one, and only when 5+ people who reached that
step have paid: people × the share who went on to pay × the median first payment.

**Sources.** The top 6 by people, then Other, then None. A source's branch is judged on
how many visitors sign up (grey when visitors are not tracked), its node on how many go
on to pay. Both against the other sources, not a benchmark from outside the product.

### 2026-12-10 · Moments: what needs the founder (M22)

**Grouped, not per person.** "3 paying customers' cards failed" is one moment that
points at the card-failed outcome, where the map lists the three. A moment per person
would turn a bad week into a wall; the person is one click away either way.

**Ranked by rules a founder can check, not a score.** Tracking first, because every
other number depends on it. Then how soon (today: tracking, failed cards, disputes, a
step much worse; this week: stuck people, cancellations booked; when you can: quiet
payers, weaker sources, recent cancellations and refunds), how sure (a billing event
is a fact, a pattern is likely), money in the main currency, and people. A weighted
product of money × urgency × certainty was considered and dropped: nobody can say why
one moment beat another.

**Tracking gaps come from the health check.** The engine reads open `missing-event`
findings from `tracking_findings` rather than re-deriving them, so the dashboard's
tracking page and the messages cannot disagree.

**No money, dates or identity in a headline.** Money stays data (real or estimate,
with how it was worked out) and the screen or message formats it in the founder's
currency and time zone. A headline is the same sentence on a free and a paid project.

### 2026-12-10 · The map on screen (M23)

**Server-rendered SVG, no chart library.** The engine already decides columns and rows;
the page only draws boxes and right-angled lines. No client JavaScript, nothing to
licence, and the same markup can later go into an email image.

**Scroll, not shrink.** A product with eight steps is about 1,600 pixels wide. Scaling
it to fit a laptop makes the numbers unreadable, so the map sits in a full-width panel
that scrolls sideways, and the "step by step" table below says the same in rows.

**A place lists 100 people at most**, most money first, then longest there. The count on
the map is the full number.

**Estimates per person are labelled with "~" and "(estimate)"**: on the map they add up
to the branch's estimate; one person's share is never shown as if they pay it.

**The person page uses the internal user key in its URL.** The reveal form already
carries it; it is a number with no meaning outside this database, not an identity.

### 2026-12-10 · Messages from the map (M24)

**The daily message is news, not a digest.** It goes only when a moment of "this week"
or "today" is new since the last message (a key it did not carry, or a later `latest`).
A long-running problem is listed under "still open" when there is news, never on its
own. Settled decision [5] holds: one email a day, only on days with something to say,
for founders without Slack or Discord.

**A check with nothing new is not recorded.** The digest runs on every sweep from 18:00
to 22:59 local. Recording an empty check would end the evening at 18:00, and a card
that fails at 19:00 would wait a day. Only a sent message is recorded, with the moment
keys it carried (migration 0024).

**The weekly message always goes once a map exists.** "Nothing needs you this week"
is information, and a weekly email that sometimes does not come reads as broken. Before
the first map there is nothing to summarise, so nothing is sent and nothing recorded.

**Messages carry no identity on any plan.** Headlines are the engine's (no names,
emails, dates or money); people are counts. Names are behind the founder's sign-in,
where the plan decides whether they show.

**The landing page sells what is built, with no person in it** (founder's direction,
10 December 2026). This replaces "The landing page sells the done-for-you audit"
(2026-12-08) for everything about the service: the definition is now "a revenue-leak
map for self-serve SaaS"; the steps are connect, see your journey, hear about it in
time; "Remove us in one click" became "Masked by default", because no one from
Dripmetric is a member of a project. The sourced hero, the research figures, the
money-audit sample and the waitlist are unchanged.

### 2026-12-10 · They collect, we connect (M25)

**DataFast is asked, not copied.** We store only what DataFast says about a visitor we
already know (source, campaign, country, first visit), once per visitor id, as a raw
fact like a Stripe event. Nothing is sent to DataFast. A website key only: an account
token (`dft_`) can be given write access to every website on the account.

**DataFast's source comes first.** It runs on the marketing site, where the first visit
happens; our SDK often starts at signup inside the app, where the referrer is the
founder's own site. When DataFast saw the visit as direct, our own source stays.

**The answer's shape is read defensively.** DataFast documents `identity` loosely on the
single-visitor endpoint and names `acquisition.referrer` and `acquisition.utm_*` on the
list endpoint; both places are read, and an unknown shape gives "no source", never an
error. First real key: check one person's source on the map against DataFast's
dashboard (docs/founder-actions.md).

**PostHog is a link, not an integration.** PostHog does not document its person-page
address, so the founder pastes one person's address with `{id}` in it. The same field
works for any tool that knows people by the founder's user id. The link carries the
id, so it is built only where identity is revealed.

**Stripe's cancellation reason, not the comment.** `cancellation_details.feedback` is one
of eight fixed values and is kept; `comment` is free text that can name a person and is
never read.

### 2026-12-11 · Backups: two Supabase Free projects, written in turn

**The founder changed settled decision [1].** The M13 shadow copy (dual writes, daily
reconciliation, drills) is removed: code, queues, Compose service, scripts and the
drill log's commands. In its place, two Supabase Free projects on separate accounts
are backup databases A and B, and the worker copies everything every
`BACKUP_INTERVAL_HOURS` (default 6) into the one attempted longest ago.

**A copy is whole or absent.** The primary is read in one REPEATABLE READ, READ ONLY
transaction. On the backup database the rows go into a staging schema, and the same
transaction drops the old `dripmetric_backup` schema and renames the new one, so a run
that dies leaves the previous copy as it was. Strict turns mean a failing database
never stops the other from being refreshed; regular writes also keep a free project
from pausing after a week of no activity.

**Plain tables, read back as JSON.** Columns only, no constraints or indexes (half the
size, and nothing to go wrong on restore). Rows travel as `row_to_json` text through
`json_populate_recordset`, which carries bytea, jsonb, numeric and timestamps exactly.
Six tables are left out, each with a reason in `BACKUP_SKIPPED_TABLES`; a test fails on
any table in neither list.

**200 MB is the ceiling.** Supabase Free allows a 500 MB database, and during the swap
the old and new copies both exist. A bigger copy is refused before anything is written,
with a message to move the backups to a paid plan.

**Restore is one command into an empty database.** `pnpm backup:restore --from a --yes`
migrates the new database to the copy's version, copies every row in one transaction
with the foreign keys set aside and put back, moves the id counters on, checks every
count, then runs newer migrations. Secrets stay encrypted in the copy, so the same
ENCRYPTION_KEYS are needed: the setup guide says to keep them outside the backups.

### 2026-12-11 · One chat callback address per provider

Discord accepts an OAuth redirect only if it matches one registered with the app
exactly, and the install sent a different address for every project
(`/projects/<id>/integrations/discord/callback`), so a Discord install could never have
worked in production. Now each provider has one address, `/integrations/<kind>/callback`,
and the project travels in the `state` beside the one-time nonce. The project in the
state is routing only: the nonce must be one that project issued and the signed-in
founder must own it, exactly as before. Found while writing the setup guide.
The callback sends the founder back to `APP_URL`, never to the request's own host,
which comes from a header the client controls. `pnpm screens` now runs an install end
to end on the mock, which is how both were caught.

### 2026-12-11 · An empty line in `.env` means "not set"

`.env.example` ships `SLACK_OAUTH_BASE=` empty, and an empty string skipped the
default, so a fresh copy built the install link from "" and every chat install threw.
The web app now drops blank values before validating, the same rule
`pnpm check:prod-env` already used. A test pins it.

### 2026-12-11 · One setup guide

`docs/setup.md` replaces `docs/publishing.md` and `docs/founder-actions.md`, which had
drifted: both described the shadow copy, and the second the operator service. The
build plan for that service (`docs/build-plan.md`) is removed with it; its history is
in this file and in `docs/progress.md`. Old migrations still name those files in their
comments, and stay as they are: a migration is never edited after it has run.

### 2026-12-11 · The founder app builds its packages first on Vercel

The shared packages are consumed from their built `dist`, which a fresh clone does not
have, so the old instruction (build command `pnpm build` in `apps/web`) ran a bare
`next build` that could not resolve them. `apps/web/vercel.json` now sets
`pnpm --filter @dripmetric/web... run build`, the same shape as the landing page's, and
the clean build was run from an empty `dist` to prove it. Found while auditing the
setup guide.

### 2026-12-11 · The landing page, in the founder's order, light only

The founder set the home page's order: the pain founders feel most, backed by research
listed under it; problem and solution side by side, each problem tied to money lost or
hours spent, with the tools it works with; a short process that answers the doubts
(speed first); the waitlist as its own column; the FAQ; the footer. And a light theme.

- **The pain:** "Most signups never pay. Can you see where yours stop?" A general fact,
  then a question about the reader's own product, so the headline claims nothing about
  numbers we cannot know. Under it, four findings checked at source on 11 Dec 2026:
  ChartMogul's 8% median free-to-paid (so 92% do not, within six months), Userpilot's
  37.5% activation, Churnkey's 22% of SaaS churn from failed cards (Stripe's data), and
  Intuit Mailchimp's 10 hours a week on manual data analysis (500 US businesses), the
  effort half. Baremetrics' "9% of MRR" was left out: no dated method.
- **Integrations are names, not logos:** Stripe and DataFast (read), Segment,
  RudderStack and PostHog (events in), PostHog or any tool with a page per user (person
  link, paid level), email, Slack and Discord, Lovable, Bolt and Cursor, and Paddle,
  Lemon Squeezy and Razorpay as events. Each is built; none implies a partnership.
- **The doubts are what the code enforces:** the browser core under 5 KB with a build
  that fails past it, batched sending that never throws, read-only Stripe, masked
  identity on the free level, nothing sent to a founder's users. The SDK sets a
  first-party cookie, so the page does not say "cookieless".
- **Light only.** The dark bands and the dark theme are gone from the whole site, so
  every page matches; guide code blocks are light too.
- Removed with it: the simulated money-audit card (the simulated journey map shows the
  product instead), the "who it is for" section (now an FAQ answer), and the share
  card's "done-for-you" line, left over from the service removed on 10 Dec 2026.

### 2026-12-11 · The landing page, shorter and quieter; the guides follow the map

The founder's review of the page built earlier the same day: too much volume, too much
explaining, and a design that looked dated (bold everywhere, cards, chips, a weak
header). They gave the headline in their own words, "Too many dashboards and tools, yet
you fail to know where your signups drop", and asked for two lines under it, the
research without cards, the problem and answer as five lines that open with a "+", the
tools as a small part with one or two names, the steps top to bottom, the doubts moved
out of their own block, no money audit, "FAQ" as the heading, and the guides arranged
for where the product is now rather than "revenue leaks".

**What changed.**

- **Hero.** The headline runs full width in two clauses, the first in a lighter grey,
  weight 560 instead of 720: emphasis by position and grey, not bold. Under it, two lines
  and the email form on the left; the simulated map on the right, with the one line the
  daily message would send about it. Phones: headline, lines, form, map.
- **Research.** Four figures on a hairline rule, each with its published basis and a
  link: no cards, no colour. The label says "Industry research, not our data".
- **Five lines.** Today on the left, with Dripmetric on the right, the detail of both
  behind a "+" (native `<details>`, so the text is in the HTML and works without
  JavaScript). The fifth line is likely buyers going quiet (the buying-intent score and
  its alert), which were on the page before only inside a longer paragraph.
- **Tools.** One line: "Works with Stripe and PostHog, beside the tools you already use."
  The full list stays on `/docs` and `/security`.
- **How it works.** Three steps on a vertical trace; only the first is filled, because
  only the first needs the founder. Under them three doubts in a few words each (under
  5 KB, read-only Stripe key, never contacts your users). The full answers moved into
  the FAQ, which absorbed "Before you ask" and dropped two questions ("How soon",
  "What happens after I join") to stay short.
- **The ask.** "Join the waitlist" everywhere. The money audit is gone from every page,
  the share card, the JSON-LD and the joined message (founder's call). The waitlist
  section is a heading, one line and the form.
- **Header.** Brand left, three links centred (How it works, Security, FAQ), the button
  right and visible on phones too, so the sticky phone bar was removed.
- **Design system.** The action is ink, not green; red and green now mean only what they
  mean on the product's map (a drop, a fine step). Small labels are Geist Mono in
  capitals. A faint dot grid sits behind the hero and the waitlist panel, the board the
  map is drawn on. All text pairs re-checked: AA everywhere.
- **Definition.** "Dripmetric shows founders of self-serve SaaS where their signups drop
  before they pay", replacing "a revenue-leak map", in the FAQ, footer, JSON-LD,
  llms.txt, `/about`, `/compare` and the PostHog comparison.

**The guides (defaults, not product calls).**

- **Kept published, moved to the footer.** The founder was unsure whether to show them
  now. They stay live because they carry the site's search and AI-answer visibility (the
  25 Nov call to allow every crawler), but they left the header, so the bar is about the
  product. Hiding or removing them is a one-line change if the founder decides so.
- **The 21 Nov review still holds.** Every public page stays general: no rule text,
  thresholds, intent points or event catalog (`pnpm site:check` fails on an engine rule
  sentence), no package registry, no person named.
- **Arranged around where signups drop.** `/leaks` keeps its URL and its nine anchors
  (other pages and the check rely on them) but is now "Where SaaS signups drop before they
  pay", and leads the guides hub; the trial guide says "where trials stall". Stale lines
  fixed: `/buying-intent` no longer says the Monday message lists likely buyers (it lists
  the week's moments), and `/compare` no longer says Dripmetric "works on it with you".

**The sample map, redrawn (same day).** The founder found the map cheap: a coloured
pill, a legend, a pink message box and a red badge all competing. It is now drawn the way
the founder briefed the product's own map, as a circuit: one trace left to right that
narrows as people drop, a pad at each step, a short exit under each, and the one step
that is worse than usual routed out in red to a single line of what it costs. No legend,
no message box, no "too few to tell" step on the sample; "Sample data" in the corner
labels it (CLAUDE.md rule 7). Words are HTML rather than SVG text so they stay readable;
on a narrow screen the same steps run top to bottom. It stays in the hero because the
product is the map and it shows "where your signups drop" faster than words; removing it
is one line in `hero.tsx` if the founder prefers a text-only first screen.

**Then off the card, and quieter (same day).** The founder wanted it part of the page,
not an add-on, with grey lines and calmer colour only on the steps. The white panel,
border and shadow are gone; the map sits on the page's own paper. Every line is warm
grey (`--trace`, `--trace-2`; decorative, the numbers carry the meaning). Only the pads
carry colour: sage `--sage` #5f8a72 for a step that is fine, clay `--clay` #bb6249 for the
one worse than usual, both 3:1 and up as UI colours; clay text `--clay-text` #a24e37 (5.5:1)
for that step's words. The note is plain text, no box. `--ok` moves from #0f7a55 to a
deeper sage #4f7a63 (4.7:1) so the checks and arrows elsewhere match the map.

**The header, links only (same day).** The founder moved the three links (How it works,
Security, FAQ) to the far right and took "Join the waitlist" out of the bar. The hero
form and the waitlist section carry the action. The links now show on phones too, smaller,
so the bar is never just a logo; below 380px Security gives way, since the footer links it
and all three no longer fit on one line. The last link's text ends on the page edge.

## 2026-12-27 · M27 — the shell around the product

The engine, the numbers and the words were finished. What a founder met was not: every
page printed its own row of links in a sentence of prose, and three finished screens
were in nobody's row. These are engineering defaults, recorded rather than asked
(CLAUDE.md rule 6); nothing here changes what the product promises or what it costs.

**One design system, not two.** The founder app now uses the landing page's tokens,
components and fonts (`apps/site/src/app/globals.css` → `apps/web/src/app/globals.css`):
warm paper `--bg` #fbfaf7, ink `--text` #121417, one ink action, red `--leak` #d92d20
only ever for a drop, sage `--ok` for fine. Plain CSS with custom properties, no UI kit
and no build step, because the site proved it is enough and a kit would be the first
dependency a founder's page load pays for. Geist and Geist Mono (SIL OFL 1.1) are
self-hosted through `next/font/local`, so the CSP keeps `font-src 'self'`.

**Light only.** The site is light only (founder's call, 11 Dec); the app had a
`prefers-color-scheme: dark` block that nobody had looked at. Two themes is two sets of
contrast to prove for colours that carry meaning — red is a leak, green is fine — so the
dark block is gone and `color-scheme: light` is declared.

**A tab row, not prose links.** Seven tabs: Journey, Dashboard, Money audit, Inbox,
Alerts, Setup, Settings. They scroll sideways on a phone rather than wrapping, so the
row stays one line and the current tab keeps its place. Inbox and Alerts carry a count,
read in the layout so the badge is right from wherever you are standing. This is what
made the tracking-code page, the alert feed and the audit log reachable at all.

**The keys and the snippet stay on Setup.** They used to be on `/projects/<id>`, which
starts redirecting to the map as soon as the engine draws one — so the one thing a
founder needs to plug the product in vanished the moment it half-worked. Setup is now
three numbered steps and the keys are step one, for ever.

**Colour is never the only signal.** Every leak figure is also a word, every "New" alert
has a pill as well as a red edge, and a bar is `aria-hidden` because the number it draws
is written beside it.

**Phone layout: scroll the box, never the page.** A sideways scroll on the whole page is
the one layout fault a founder cannot work around, so nothing may be wider than the
screen. Wide tables (`.table-wrap > table`, floor 34rem) and the journey map
(`.journey-map { max-width: none }` inside `.bleed__scroll`) scroll inside their own
box instead of shrinking until a word breaks one letter per line; button labels wrap
below 520px; card and section heads wrap rather than squeeze a heading into a column two
words wide. Checked at 390×844 and 1440×900 by a script that fails on any overflow.

**A mistyped project id is a 404, not a 500.** `public_id` is a `uuid` column, so
comparing it with `does-not-exist` raises `invalid input syntax for type uuid`.
`looksLikeUuid` (`packages/db/src/uuid.ts`) is checked first in `withProjectByPublicId`
— the guard `liveSourceSecret` already had, now shared and tested.

**`formatMoney` groups thousands.** `$2451.00` read as a mistake; it is `$2,451.00`.
Done by hand rather than with `Intl`, because the engine takes money as minor units and
a currency code and must give the same string on every machine.

**Sign out.** `endSession()` had been there since M0 with nothing calling it.

## 2026-12-27 · M28 — the app's map matches the landing page's

The founder looked at the M27 screenshots and asked why the journey map did not follow
the theme of the map on the landing page. They were right, and the reason is worth
writing down: M27 treated the map as settled product work and only restyled the chrome
around it, so the app took the site's tokens, fonts and spacing everywhere except the
one drawing the whole product is named after.

**The site's board is the reference.** `apps/site/src/components/home/journey-sample.tsx`
draws the sample as a circuit: one warm-grey trace left to right that narrows as people
drop, a small round pad at each step, the step's name in mono small caps above it and
the number above that, a short exit under each ending in a hollow via, and the one step
that is worse routed on to what it costs. No legend, no panel, no box per step. The
app's map now uses that language for everything it has to carry: the sources stacked on
the left, the founder's own steps, Paid, what happens after paying, and the two exits
(stuck, gone quiet) under every step.

**Only the pads carry colour.** Sage `--sage` #5f8a72 where a place is fine, clay
`--clay` #bb6249 where it is worse than usual, a dashed grey ring for too few to tell.
Traces are `--trace` #d4cec3 and `--trace-2` #e2ddd4 and mean nothing on their own; their
width is how many people pass, on the same curve the site uses, so both maps narrow at
the same rate.

**One clay, not three reds.** `--bad-1/2/3` were #b54708, #c4441f and #b42318. How much
worse is now carried by the mark — ▲1, ▲2, ▲3 — and all three are `--clay-text` #a24e37
(5.5:1). `--good` moves from #2f6b4f to the site's sage #4f7a63 (4.7:1), so a check in
the step table is the colour of the pad it describes. This keeps the 10 Dec rule that
colour is never the only signal, and it is what the site settled on when it redrew its
own map.

**Off the card.** `.bleed` has no surface, border or shadow: the map sits on the page's
own paper, as the site's did after the founder asked for it on 11 Dec.

**What did not change.** The engine still decides every column, row, number and health;
this is the drawing only. The legend stays, unlike the site's sample — a founder has to
be able to decode ▲2, and the sample has no severities to decode. The map still keeps
its drawn size and scrolls inside its box rather than shrinking on a phone; the site's
board reflows top to bottom instead, which an SVG of a branching graph cannot do.
