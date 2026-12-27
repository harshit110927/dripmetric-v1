# Progress

Milestones M0–M13 with their exit checks, copied from brief §11 on 2026-10-28. One
milestone per go-ahead; M0 and M1 together first. Tick a box only when the check has
actually been run and its command is in the milestone report.

Legend: `[ ]` not done · `[~]` in progress · `[x]` done and proven

---

## M0 · Foundations — `[x]`

**Build:** pnpm monorepo with the brief §4 layout; Docker Compose (Postgres, web, worker);
CI; env validation; plain-SQL migrations for `projects`, `api_keys`, founder users and
sessions (magic-link login: a console mailbox in dev, Resend in production), `plans` and
`audit_log`; the scoped query helper; `can(project, feature)`; project creation with live
and test keys; `packages/catalog` holding Appendix A as typed data and Zod schemas; the
three living files.

- [x] `pnpm install && pnpm dev` brings up web, worker and Postgres
- [x] tests and CI are green
- [x] sign in with a magic link, create a project, see its keys (secret shown once, stored hashed)
- [x] a test proves a query without a project cannot be written
- [x] a test counts every event name from Appendix A in the catalog package

## M1 · Ingest API and storage — `[x]`

**Build:** `packages/ingest` and the `/v1/batch` and `/v1/import` handlers (brief §5): all
three key forms, limits, rate limits, dedupe, filters, enrichment, identity linking, the
compact tables, `user_step_state`, the daily cap, tracked-user rows, the OpenAPI spec and
pg-boss wired up.

- [x] the curl example in Appendix B returns a per-message result
- [x] replaying it changes nothing
- [x] a batch with one bad message returns 200 with one error
- [x] a 600 KB batch returns 413 and a 33 KB message errors alone
- [x] a publishable key cannot set `stripeCustomerId` or send billing events
- [x] a wrong origin is refused
- [x] the rate limit returns 429 with `Retry-After`
- [x] a `text/plain` beacon body is accepted
- [x] on 200,000 generated events, measured bytes/event (indexes included) within 20% of 215 — **245.0 B/event** (heap 124.3, indexes 120.7)
- [x] a 1,000-event batch inserts quickly — **803 events/second**, 1,000 events in 1.25 s

**→ STOPPED. First report sent 2026-10-28. Waiting for "continue".**

111 tests, 11 files. `pnpm verify` green (script names, lint, format, typecheck, licences, tests) plus `pnpm build`.

## M2 · Simulator and test harness — `[x]`

**Build:** `packages/sim` (brief §10): three products, personas, fault injection, a virtual
clock, a truth file, payload emitters for Segment, RudderStack and PostHog, and `pnpm sim`.

- [x] `pnpm sim --product selfserve --users 300 --seed 1` loads events through the HTTP API and writes a truth file — 6,458 messages, 6,326 stored, 129 filtered, 0 errors
- [x] the same seed gives identical data
- [x] injected duplicates do not change counts
- [x] late events are accepted and flagged `late`

**Scored against truth, all three products at 100%** (filtered / tracked / paid /
stalls visible / intent signals), and still 100% with duplicates, late events and
clock skew injected together. Found and fixed five real bugs in M1's pipeline; see
docs/decisions.md.

## M3 · Browser SDK — `[x]`

**Build:** the browser library (brief §6), an example page and Playwright tests.

- [x] with consent required and not given: no network request, nothing stored (cookies, localStorage)
- [x] after `consent(true)` queued events flush with their original timestamps
- [x] an SPA route change produces Page Viewed and Page Left with active-time totals
- [x] hiding the tab sends a beacon
- [x] with the network blocked the page stays responsive and nothing throws
- [x] core ≤ 5 KB gzipped (CI fails above it); lazy chunk size reported — **core 5,018 B**, lazy chunk 1,556 B, script tag 6,488 B

14 Playwright checks green (`pnpm test:e2e`). The published tarball is 25 files:
`dist`, README, LICENSE, package.json — verified with `npm pack --dry-run`.

## M4 · Server SDK — `[x]`

**Build:** the Node library, the serverless flush helper, the identity-verification helper,
an example Next.js app.

- [x] the example sends Signed Up, Activated and Checkout Started
- [x] killing the ingest server mid-send neither throws nor blocks the request
- [x] the serverless helper delivers after the response
- [x] `stripeCustomerId` from a browser key refused, from the server accepted

Also here, early, because the SDK's `deleteUser()` would otherwise be a method that
404s: `DELETE /v1/users/:userId`, with its own tests. M11 adds the audit-log view and
the retention job around it.

## M5 · Product model and event matching — `[x]`

**Build:** brief §7: URL rules, the event dictionary and Inbox, AI suggestions (a real call
behind an env var, a mock in tests), the five product facts and setup logic, paid-event
gating, the `recompute` job, the coverage checklist.

- [x] with renamed simulator events, the Inbox lists the unmapped names
      (`packages/sim/src/__tests__/ingest.test.ts`: the `renamed-event` fault over 80
      seeded users; the new name is `unmapped` with its events behind it, and mapping
      it rebuilds the step state that arrived under it)
- [x] the mock AI proposes mappings (`packages/ingest/src/__tests__/mapping.test.ts`:
      stored as `suggested` with a reason and a confidence; one retry on an unusable
      reply; a confirmed name is never overwritten)
- [x] confirming one recomputes history (0 step-state rows before the mapping, 2
      after, from events that arrived while the name was unmapped)
- [x] the equivalence test passes (recompute == ingest with final mapping from the
      start) — `packages/ingest/src/__tests__/recompute.test.ts`
- [x] the scrub test shows no email, phone, id or token reaches the model prompt (a
      mock records the exact prompt; email, token, URL with query, Stripe-style id and
      a person's name are all absent, the property KEYS are present, and the withheld
      list is audited)

Also proven live, against the running dev stack: the setup screen shows the five
questions with where each answer came from, the paid-event note and the switched-off
table; the Inbox lists the unmapped name with the meanings it may be mapped to; a
queued `recompute_runs` row was found by the worker sweep within a minute, fanned out
and drained to `done`.

## M6 · Funnel and timing engine — `[x]`

**Build:** brief §8.1 as pure functions, worker jobs, hourly and daily aggregates, segment
splits, retention cohorts (week 1 and week 4), the API the dashboard reads.

- [x] per-step drop-off, medians and stuck counts match the truth file
      (`packages/sim/src/__tests__/funnel.test.ts`, one 200-person run: completions
      exact against `stepsCompleted`, signed up / activated / paid exact against the
      totals, and 91 of the 91 people the truth file says stalled reported as stuck
      — 100.0%, printed by the test — with no payer counted stuck)
- [x] fixtures cover stuck, cooling, rushed and the highlight logic
      (`funnel-classify.test.ts` and `funnel-highlight.test.ts`: both stuck rules and
      the Key-step-only limit, cooling before and after moving on, skimmed needing
      both halves, and all three highlight readings with the plain sentence each
      produces)
- [x] thresholds freeze when a change is marked — proven by loading a second,
      different 120-person run after the freeze and showing every bar unmoved
- [x] percentiles appear only after 20 completions (`funnel-stats.test.ts` walks 0–19
      and then exactly 20; the funnel test checks it against real data, including the
      honest case: a step reached only by a server event has a drop-off and no
      duration, because we never learn when anyone started it)

Also built: `user_step_sessions`, which makes `visits` an absolute recount instead of
a per-batch counter that undercounted every returning visitor, and gives the segment
splits the session a person was actually in.

## M7 · Intent engine — `[x]`

**Build:** brief §8.2: signals and points, decay, peak, bands, accounts, the calibration
job, per-project config, "intent but didn't pay", a potential-revenue function that returns
its formula text.

- [x] a fixture test for every row of the points table, incl. the fit cap, the clamp
      at 0, shared signals (`intent-score.test.ts`: the table drives the cases, so a
      row cannot be added without one; the cap drops the extras and says which; the
      shared pairs are one column each, so counting twice is unexpressible)
- [x] a decay test (0, 7, 14, 21 and 28 quiet days; a half-week; and the cap applied
      before the decay rather than after, which is the difference between 50 and 55)
- [x] replaying events twice gives identical scores — byte-identical `intent_state`
      rows over a 300-person run, because the peak and `first_high_at` are replayed
      from when each signal became true rather than stamped when a refresh ran
- [x] the simulator report prints the share of "shows intent, then leaves" users who
      reached 60 — **89.2%** (58 of 65). The other 7 peak at exactly 55 and the
      shortfall is printed with them; see `docs/decisions.md`. Two bugs found on the
      way: the same figure read 49.2% before them.
- [x] the calibration job prints recall, precision and lift on a product with ≥ 30
      payers — 50 payers of 281 users: recall 100.0%, precision 46.3%, a lift per
      signal, and two weight changes offered for approval and never applied.
      (Precision read 61.0% when M7 landed. M8 found that each pricing view was
      counted twice, which had been withholding the pricing +10 from people who
      genuinely read the page; with them scored correctly, more non-payers sit above
      60 and the honest figure is lower. See `docs/decisions.md`.)

## M8 · Leak engine — `[x]`

**Build:** brief §8.3: all nine leaks with episodes and resets, the sweeps, the adaptive
stall, the quick-exit rate.

- [x] fixtures with time travel for every leak (`packages/engine/src/__tests__/leaks.test.ts`,
      46 cases including the brief's own worked example: "enters step 2 at t0, no
      event for 49 hours: exactly one stall")
- [x] each fires exactly once per episode; a returning user resets it — proven twice:
      in the engine (the same episode yields the same key, a return yields a new one)
      and against the database, where the unique index refuses the second insert
- [x] none fires for a paid, deleted or opted-out user — driven over every per-person
      leak, so a tenth leak that forgot the guard would fail the test; and checked
      again over a 250-person simulator run that contains real payers
- [x] the collapse test fires only when ≥ 10 completions were expected and p < 0.01
      (including the case the minimum-volume check exists for: the same halving is
      noise on a 12-a-day step and an outage on a 1,200-a-day one)
- [x] the simulator report prints the share of stalled users caught — **100.0%**,
      91 of 91
- [x] a leak lacking the paid event or trial dates shows as off, with its reason

Also measured on that run: 13.8% of first-ever pricing views are quick exits (28 of
203), split by source, device, country and trial day; and every per-person leak
reports its potential revenue with the formula beside it.

## M9 · Dashboard, masking and entitlements — `[x]`

**Build:** the eight modules from real data, the settings page, masked and full
serializers, the reveal allowance, plain-language copy, empty/loading/error states.

- [x] all modules render from simulator data — `pnpm screens` fails if a module's
      heading is missing, and it runs in CI
- [x] the formula is visible beside potential revenue — in the leak table, the intent
      module and every per-leak figure; see `docs/screens/02-leaks.png`
- [x] an automated scan: a free project's API and HTML contain no seeded email, name
      or user id; a paid project shows them. **Both halves**: the data-access layer's
      serialized output (`packages/db/src/__tests__/masking.test.ts`, which scans the
      JSON for the seeded strings rather than checking that particular fields look
      right) and the rendered HTML (`pnpm screens`), because a gate that holds in a
      serializer and leaks in a template has still leaked.
- [x] the reveal allowance works (default 0) — refuses with a reason at 0, reveals
      exactly the person it was spent on, costs nothing to repeat, runs out, and
      writes every reveal to the audit log
- [x] screenshots of every module saved in `docs/screens/` — 13 of them, with
      `docs/screens/README.md` recording the scan's result

The masked rows carry a tag, an email hint, a fixed-width bar and a coarse time, and
nothing else: there is no identifier on a masked page at all, which is why the reveal
button posts the tag and the server resolves it.

## M10 · Alerts and reports — `[x]`

**Build:** Slack and Discord OAuth (against mocks), encrypted webhook URLs, the in-app feed
with an unread badge, the 10-a-day cap, quiet hours, the daily digest, Resend system email,
the weekly report, the Changes comparison, the dev preview route.

- [x] a Monday run produces the 8-part report with correct numbers — the eight parts
      in the brief's order (`reports.test.ts` asserts the key list), the subject is
      "7 users with buying intent didn't pay last week" over 7 seeded high-intent
      non-payers, and the payback line is `ceil(24.99 / price)`: $9.00 → "saving 3".
      It is skipped on a Sunday, before 08:00 local, and a second time the same week.
- [x] the 11th alert in a day goes only to the feed — 10 posted, the 11th in the feed
      saying "that is 10 alerts today, which is the daily limit", and the cap survives
      a second sweep because it counts what was SENT, not what was decided
- [x] an alert in quiet hours is held until morning — raised 23:30 Berlin, nothing
      posted overnight, delivered at 08:00 local the next day. A held alert spends a
      slot in the cap, so a quiet night cannot stack thirty posts for 08:00.
- [x] payloads match the samples in Slack's and Discord's docs — both verified against
      the live docs on 2026-10-29 and enforced in code: Slack sets `text` alongside
      Block Kit `blocks` (its own advanced sample does, and without it a phone push
      reads "This content can't be displayed"); Discord's maxima including the 6,000
      across the message. The embed carries NO timestamp, because Discord renders it
      to the minute and a masked alert with a minute on it can be matched against the
      founder's own logs.
- [x] no alert for a paid, deleted or opted-out user — driven over all four guards
      (internal too). The guards are re-checked at SEND time against fresh facts, so
      a leak found on Monday for someone who paid on Tuesday is dropped on Wednesday.
      Nothing is written to the feed either: the feed is a list of things to act on.
- [x] Changes says "too early to tell" under 100 users per window — 120 before and 40
      after reads "60 more users on the thinner side"; 150/150 prints "went from 40.0%
      to 60.0% across 300 users" and freezes, so reading it a week later gives the
      same sentence the founder was already told.

**Also:** 15 alert + 15 report integration tests against a real database, 55 engine
tests. The OAuth flow runs unchanged against a mock at `/dev/oauth/<kind>/<step>` —
same state nonce, same single-use spend, same code exchange; only the host differs.
`/dev/preview?project=<id>` renders the report and an example alert from the same
engine functions the jobs use, with `&as=text|slack|discord`.

Three real bugs the tests found: `changeWindowCounts` was written against
`entered_at`/`completed_at`, which do not exist (`first_entered_at` /
`first_completed_at` do); `resetData` deleted `funnel_steps` before `changes`, whose
composite `ON DELETE SET NULL` then tried to null a NOT NULL `project_id`; and a
project that had never sent an event would have been emailed every Monday about its
switched-off metrics, which is not broken tracking but an empty setup screen.

## M11 · Tracking health, retention and deletion — `[x]`

**Build:** tracking health (brief §9), nightly summaries and retention job, `deleteUser`,
`DELETE /v1/users/:userId`, an audit-log view, the legal placeholder pages.

- [x] stopping a key event raises a tracking alert within one sweep, not a "users
      vanished" alert — 14 days at ~5/day then 24 hours of silence produces
      `missing-event` whose sentence is "No 'Signed Up' has arrived for 35 hours,
      against a normal 5 a day. This looks like tracking that stopped, not people who
      stopped." The baseline EXCLUDES the recent window, so an outage cannot drag its
      own baseline down and quietly stop firing. An event under 3/day has no baseline
      and is left alone; the finding raises once per episode and closes itself when
      the event comes back.
- [x] shape drift and double-sent events are detected — a property that changed type
      ("price used to be a number and is now a string"), a new property on an event
      known for 7+ days, and the same person/event/second arriving from two source
      paths ("arriving from 2 places at once (browser and server)"). A type change
      affecting fewer than 20 events is ignored: that is a founder fixing their own
      bug, not drift.
- [x] the nightly job writes summaries first, deletes only raw events past the window
      — 25 events, 15 of them past 90 days: summary written, 15 deleted, 10 kept, and
      the summary row still there afterwards. Deletes are batched by time range (one
      day per statement) so `events` can be partitioned by month later. Runs once a
      night however often the sweep fires.
- [x] deleting a user removes every row for them (verified with SQL) and is audited —
      and the verification now asks `information_schema` which tables have a
      `user_key`, plus the two that identify a person by `subject_key`, so a table
      added in a later milestone is covered the day it lands.

**Found while building it:** `deleteUser` was leaving `leak_instances` and `alerts`
behind. Both identify their subject with a plain `subject_key` — they can be about a
user, an account or a step — so neither has a foreign key to `end_users` and nothing
cascaded. On a paid project an alert's stored sentence can name the person, so their
name would have stayed in the feed after they asked to be erased. That is why the new
test interrogates the schema instead of trusting a list: the hand-written list in
`deleteUser` was written in M4 and these tables arrived in M8 and M10.

**Also:** the weekly report's part 5 now reads real tracking findings first and falls
back to switched-off metrics, the audit-log view shows full timestamps (the opposite
job to a masked alert's coarse ones), and the privacy and terms pages say plainly that
they are placeholders rather than pretending to be reviewed legal text.

## M12 · Source adapters, free audit and AI-coder prompt — `[x]`

**Build:** the Segment, RudderStack and PostHog adapters (signature checks, the PostHog
allow-list, one source path per event), the email-only instant project flow with claim and
expiry, first-event detection, the AI-coder prompt generator.

- [x] recorded Segment/RudderStack/PostHog payloads produce the same canonical events
      as native SDK sends — the SAME simulated journeys (25 users, seed 7) loaded once
      through the SDK and once through each adapter, then the stored canonical names
      compared. Not two hand-written fixtures that happen to agree.
- [x] a bad signature gets 401 — and a good one is accepted in both of Segment's
      shapes. Its docs note that with batching enabled it signs **the first event of
      the batch**, not the whole batch; a verifier that only hashes the body rejects
      every batched delivery and looks exactly like a wrong secret. Both are tried.
      An unknown source id and a non-uuid source id both answer 401, so a probe
      cannot tell which ids exist.
- [x] PostHog events outside the allow-list are dropped and counted — 25 autocapture
      events dropped, counted on the source row by reason, and the allow-list is
      deny-by-default so a new `$event` PostHog invents tomorrow is dropped too.
- [x] the double-path warning appears — proven with both real paths: the SDK and a
      Segment feed sending the same actions. Two findings came out of building it,
      below.
- [x] the free-audit flow works end to end locally — email in, both keys out, "nothing
      yet", one event through the real API with the real key, the screen flips and can
      name what it sees, and a real number in the dashboard. A throwaway address is
      refused before anything is created, and the same person starting twice reuses
      their founder row.
- [x] generated samples for Node, Python (via Segment's library) and plain HTTP run
      against local ingest — the plain-HTTP sample is **executed**: its JSON body is
      lifted out of the generated curl and posted through the real handler. The
      library samples are checked for the canonical names, our host and the absence of
      a secret literal, since running them would need three language runtimes.

**Three real bugs the exit checks caught.** The generated curl omitted `messageId`,
which is required — a founder pasting it would have got `invalid_message` three times
and no events, the worst possible first impression. The adapter recorded its events as
generic `server` sends, so a Segment feed and a founder's own SDK were
indistinguishable and the double-path warning could never fire. And `createProject`
marks a project claimed whenever it has an owner, which is right for a signed-in
founder and wrong for the audit — an abandoned audit would never have been swept.

**One thing worth knowing rather than fixing:** dedupe by `messageId` works across
source paths, so the same event id sent twice is correctly ignored however it arrives.
That is right for a retry, and it means the double-path problem is only visible to the
same-person-same-second-two-sources check — which is why that check exists.

## M13 · Hardening, shadow copy and load test — `[x]`

_The shadow copy was replaced by backups to two databases in M26 (decisions, 2026-12-11)._

**Build:** dual writes to a shadow Postgres through the worker queue; shadow reads that log
differences and latency; a daily reconciliation job; scripts for the monthly drills; a load
test; Sentry; structured logs; queue-health metrics; security headers; the licence check in
CI; a runbook, a README, SDK docs and a measured size and cost report.

**Guard:** in production mode, refuse to create live (non-test) projects unless
`BACKUPS_CONFIRMED=true`.

- [x] reconciliation shows zero gaps on a simulator run — a 20-user run through the
      real API, the worker's copy job, then `reconcile()`: 93 events and their people
      in both, `missing: 0`. The gate check found a serious bug on the way (below).
- [x] killing the shadow does not slow ingest — measured, not asserted by inspection.
      Ingest timed with the shadow live, pointed at a dead port, and absent; the dead
      case is within margin of the absent case, and `shadowStats().attempted` is **0**,
      which is the real proof: the request path never opens a shadow connection at
      all. It queues message hashes and returns.
- [x] the load-test report names the ceiling — **200 events/second sustained for one
      project**, ~17.3M events/day, and it names what stopped it: the per-project
      **rate limit**, not the pipeline. `docs/load-test.json` holds the ladder.
      A peak of 391/s at p95 540ms was measured but is **not** a rate: see the
      correction below.
- [x] every drill has a written result in `docs/runbook.md` — `reconcile`, `restore`
      and `kill-shadow` all run and append a dated entry. Appended, never rewritten,
      because the history is the value.

**The bug the gate check found.** `reconcile()` counted the primary through the request
pool — the non-owner role, under `FORCE ROW LEVEL SECURITY`, with no project set. It
counted **zero every time**, so the comparison was 0 against 0 and it reported CLEAN
against any shadow at all, including an empty one. A check that cannot fail is worse
than no check: it invites a restore that loses everything while looking like it worked.
It was invisible until the test ran it against a database with rows in it, because an
empty primary and an empty shadow genuinely do match.

**Also measured, in `docs/cost.md`:** the SDK core is 5,018 B gzipped against a 5,120 B
budget (98%, and CI fails over it); storage is 245 B/event with **half of it indexes**;
a batch is ~38 SQL statements across 5 transactions, so ingest is round-trip bound and
app-to-database latency is the biggest deployment decision.

**One deliberate scope call:** error reporting is a seam (`reportError` /
`setErrorReporter`) writing structured JSON, not the Sentry SDK. Attaching Sentry is
three lines at startup and `docs/setup.md` has them; this way a deployment with no
error service still has an error record, and forty files do not import a vendor.

---

## Correction · the load test measured a reservoir, not a rate

Found on 3 November 2026, while writing `docs/system-design.md`, because the scaling
plan needed the throughput number and it did not survive arithmetic.

The M13 exit check reported **391 events/second sustained** and **~33.8M events/day**.
Both were wrong. A project's token bucket holds a 2,000-token burst and refills at
200/s, so it absorbs 10 seconds of silence and can spend it all at once. The load
test ran **4-second levels**, so the figure it printed was the reservoir draining.
The sustained rate is the refill rate: **200/s, ~17.3M events/day**. The day figure
was out by 2x.

What made it invisible is the part worth keeping: the script already refused to
believe a level that was mostly 429s — a defect it had caught once before. But levels
1 and 2 saw **zero** 429s, because the reservoir was paying. The guard asked "was I
refused?" when the question is "was I refused _yet_?". The bucket went empty during
level 2 and level 3 took the whole bill: 568 of 581 requests refused.

| Level | Spent | Bucket after | 429s |
| ----- | ----- | ------------ | ---- |
| 1     | 1,400 | ~600         | 0    |
| 2     | 1,700 | empty        | 0    |
| 4     | 1,300 | empty        | 568  |

Fixed in `scripts/load-test.mjs`: it knows the bucket's shape, reports peak and
sustained as separate numbers, derives the day figure from the sustained one, and
will not call anything steady state unless the levels ran at least three times the
reservoir window. `docs/cost.md` carries the corrected figures.

**The pipeline's own ceiling remains unmeasured** — the limiter stops the ramp first.
Concurrency 1 gives the one honest pipeline number: p50 282ms per 100-event batch,
so ~355 events/second per connection while tokens last. Measuring the pipeline needs
the per-project limit raised or several keys driven at once, and is still a named
later exercise.

**The general lesson, for the diary:** a rate limiter with a burst allowance makes
every short load test optimistic, and silence before the test makes it more so. If
the measurement window is shorter than `burst / refill_rate`, you are measuring the
reservoir. Any bucket-shaped thing has this property — API quotas, disk burst credits,
cloud CPU credits, network burst. The tell is a clean early level followed by a
catastrophic later one, which reads like a cliff in the system and is really a bill
arriving.

---

## M14–M19 · The done-for-you service — `[~]` in progress

Started 6 December 2026. The founder asked for the milestones to run as one loop
(build → test in containers → compare with real-world use → harden), not one stop per
milestone. The service itself (operator console, recommendations, monthly report) was
removed on 2026-12-10, when the founder chose no person in the loop; what is left of it
is Stripe and the money audit. Every step only the founder can do is in `docs/setup.md`.

### M14 · Go live, safely — `[~]` code done; founder steps open

- [x] SDK version 3.0.0 in `package.json` and in the version every event reports; a
      test keeps the two equal and above the retired 2.x line
      (`packages/sdk/src/__tests__/version.test.ts`)
- [x] `pnpm check:prod-env` refuses the `.env.example` placeholders, a remote database
      without its CA certificate, the OAuth mocks with real client ids, and any
      `STRIPE_API_BASE` that is not Stripe; never prints a value — **7 problems** on the
      dev `.env`, **Ready** on a production-shaped file (10 tests)
- [x] the worker runs as a container: `docker/worker.Dockerfile` built, started on
      the Compose network beside Postgres and `stripe-mock`, as the non-root `node`
      user — `queues ready` (24 queues), `worker ready`. Building it found a real
      failure (below)
- [x] `stripe-mock`, Stripe's official API mock, runs from `pnpm stripe:mock`
- [ ] founder: database, backups, Vercel, worker host, Resend, npm publish, legal —
      `docs/setup.md`

### M15 · Stripe, read-only — `[x]`

- [x] the same simulated journeys (80 people, 54 days) loaded once with payments from
      the founder's own events and once from a simulated Stripe account give the
      **same 89 billing events for the same people and the same leaks**
      (`packages/sim/src/__tests__/stripe.test.ts`). The first run did not: it found a
      real flaw, below
- [x] every request the sync sends is accepted by Stripe's official mock, which
      validates against Stripe's own API definition, and a full import and poll
      complete against it (`stripe-contract.test.ts`, 4 tests; CI runs the mock as a
      service)
- [x] the history import turns a seeded account into exactly the expected nine events,
      tied to people where Stripe says who they are, with decline codes; a renewal by
      a customer who first paid 200 days ago is a renewal, not a new subscription
      (`stripe-sync.test.ts`, 6 tests)
- [x] running the import twice, and a poll after it, adds nothing; a new payment adds
      exactly one row
- [x] the founder's own billing events are never counted twice: history skips what
      they already sent, and their copies after connecting are filtered as
      `billing_owned_by_stripe`
- [x] a revoked key: recorded as `auth`, in our words; the key and Stripe's text never
      appear; the import retries and completes once fixed
- [x] the client refuses non-Stripe hosts, unsafe paths and anything but GET; errors
      never carry the key (`stripe-client.test.ts`, 11 tests); mapping in both of
      Stripe's shapes (`stripe-map.test.ts`, 19 tests)
- [x] connect is limited to five attempts per project per hour, each refusal audited

**Found on the way:** the payer-going-quiet leak counted billing events as activity.
See `docs/decisions.md`, "Billing events are not activity".

### M16 · The audit — `[x]`

- [x] a money audit per project at `/projects/<id>/money-audit`, printable to PDF: what
      was lost or is at risk in the last 30 and 90 days, by cause, with the formula
      beside every figure and the top decline reasons; real amounts before list price;
      no currency conversion; fewer than 5 people is said to be "not yet a pattern"
      (`packages/engine/src/audit/money.ts`, 11 tests)
- [x] on a Stripe-fed project it counts six declined first payments at the real
      **$174.00**, leaves out a renewal that recovered, and its serialized output holds
      no user id and no Stripe id (`packages/ingest/src/__tests__/money-audit.test.ts`)
- [x] `pnpm screens` renders it and the Stripe page in a real browser; the free
      project's HTML passes the identity scan, and the audit shows its "Simulated data"
      label and real figures ($627 at stake in 30 days, $3,933 in 90 on the simulated
      Ledgerly) — `docs/screens/14-money-audit.png`
- [x] "Is there enough to go on?": days of data, recent data, payments, Checkout
      Started, tracking health, each in plain words
- [x] the setup kit: a prompt for AI app builders naming the founder's own steps, and
      the two Checkout Session lines that tie a Stripe payment to a person; the secret
      key only ever as an environment variable (4 tests)

**Found by rendering it, not by tests:** the first render said "nothing lost" on a
project the dashboard said had leaks (the windows counted back from today, the
simulated data ended in July), and called abandoned checkouts "charged". Both fixed;
see `docs/decisions.md`.

### M17 · The operator console — `[x]`

- [x] the client owns, the operator is a member: an operator creates the project,
      invites the client as owner, and on the client's first sign-in ownership moves to
      them and the operator becomes a member (`members.test.ts`, 9 tests)
- [x] only an owner invites or removes; the operator cannot remove the client, invite
      anyone, or take the project; a project never loses its last owner
- [x] removing the operator ends their access on the next request — membership is
      checked on every one; their portfolio is empty at once
- [x] an invitation is accepted only by the address a magic link proved, once, within
      7 days; a second invite to the same address replaces the first; every step is in
      the audit log
- [x] the portfolio lists only the projects a person is on, each read in its own scope,
      with money at stake, readiness, Stripe, tracking problems, time against the
      180-minute cap and the last report (`portfolio.test.ts`)
- [x] `pnpm project:plan <public id> managed` moves a client onto the `managed` plan,
      live and test project together, audited, over verified TLS; an unknown plan is
      refused with the list of real ones

**Also fixed:** before M17, any member could do everything an owner could. The rules
now live in `packages/db/src/members.ts` and hold whatever a page shows or hides.

### M18 · Recommendations and proof — `[x]`

- [x] a recommendation moves proposed → approved → shipped → measured (or dropped, with
      a reason); the operator proposes, only the owner approves — it is their product —
      and shipping marks a change at the day it went live (`recommendations.test.ts` in
      db, 7 tests)
- [x] a fix library holds a starting point for every cause the audit can report: what
      to change, how it is measured, when it can be judged; none has Dripmetric message
      the founder's users (`fix-library.test.ts`, 3 tests)
- [x] evidence is copied from the audit on the server, aggregate only; evidence that
      would identify someone is refused, and recommendations are refused on a free plan
      below the page
- [x] each audit cause is measured by its own metric over equal windows either side of
      going live, from raw events: "It worked", "It made things worse", "No difference
      chance cannot explain" or "Too few to tell", with the counts and the test beside
      it (`cause-measure.test.ts`, 6 tests; ingest `recommendations.test.ts`, 4 tests)
- [x] "too early" is said with the date it can be judged from, and nothing changes; the
      nightly `recommendation-measure` job measures what is due, once
- [x] the database refuses `measured` without a result, even by hand
- [x] `/projects/<id>/recommendations`: propose from an audit line, approve, ship, measure,
      drop; linked from the dashboard, the audit and the portfolio's new column;
      `pnpm screens` proposes and approves one on the paid project, checks the evidence
      is labelled simulated, and checks a free project shows no form

**Found while building:** the funnel's Changes comparison (M10) measures one step, and
most audit causes happen around payments, not in a step — so recommendations would
never have been measured. Each cause now has its own metric; a custom recommendation
is still measured by the funnel step it is shipped against.

### M19 · The monthly client report — `[x]`

- [x] a seeded month produces the report with correct sums: paid in per currency, a
      subscription's checkout not counted twice, a payment just past midnight in the
      client's zone left out (`monthly-report.test.ts` in ingest, 7 tests)
- [x] the ledger never credits a payment to a flag about a different person: joined on
      the person, within 30 days, flag before payment, one payment per person; labelled
      "after we flagged it" with the caveat that it shows timing, not cause
- [x] drafted once a month and sent once: the unique month key and a draft → sent claim;
      a failed email rolls the send back; a sent report is never rewritten
- [x] no identity in the report on any plan (built from aggregates; the test and
      `pnpm screens` scan the stored report, the email, the draft page and the shared
      copy); simulated projects carry the label in the subject, the email and the page
- [x] the month is the client's own, daylight saving included (`monthly-report.test.ts`
      in engine, 8 tests: Berlin, Auckland, Kiritimati, Los Angeles, leap February)
- [x] `/projects/<id>/monthly`: draft any past month, add a note, rebuild, send to the
      owner; a read-only share link (`/r/<project>/<token>`, 90 days, hashed, can be
      turned off, note left off, not indexed) — `pnpm screens` sends one and opens it
      signed out, and a wrong token is a 404
- [x] the worker drafts last month nightly for managed projects with data; it never sends

**Found while building:** the first render's subject said "nothing lost" above $3,401
at risk. The subject now says "lost or at risk". And drafting was gated on the
project's age, which would have refused a client's first report even with months of
Stripe history; it is gated on having data from that month.

### After M19 · Security review and real-world check — `[x]`

- [x] security review of M14–M19: one finding confirmed and fixed — an invitation sent
      while the operator was owner could take the project back from the client after
      the handover. The two tests that prove it was run against the old code and
      failed (`members.test.ts`, 5 new tests). `docs/security.md` §5
- [x] limits on everything that sends our email: 5 sign-in links per address an hour,
      20 per network an hour, 20 invitations per project a day, 10 new projects per
      person a day; over the limit the login form says the same thing
      (`send-limits.test.ts`, `magic-link-limit.test.ts`)
- [x] row-level security on the founder account tables (migration 0018) and a test
      that checks it on every table with a `project_id`, now and later
      (`rls-coverage.test.ts`)
- [x] "Start a client" honours the backups gate; sign-in records deleted after 7 days;
      invitations can be cancelled and name their sender; `pnpm audit`: no known
      vulnerabilities
- [x] real-world check against published benchmarks (`docs/real-world-check.md`):
      measurement now widens its window before freezing "too few to tell" (at $10k a
      month most payment fixes would never have been judged), and the audit counts an
      unpaid trial as money only when the product was used

## M20–M26 · The journey: one picture, no person in the loop — `[x]`

Started 10 December 2026, after the founder settled the concept: a left-to-right,
circuit-style map of each product's real steps with stuck people marked on it, a
monitoring engine, the Stripe–product join, and one simple dashboard from traffic
source to a customer leaving. No operator; the "why" layer later. The founder asked for
the milestones in one go, without stopping between them.

Before M20 the operator layer was removed (decisions, 2026-12-10): 62 files, 762 tests.

### M20 · The engine, separate and in Rust — `[x]`

- [x] a Cargo workspace (`engine/`): `core` pure, `store` Postgres, `engine` the binary
- [x] the contract is the database: reads ingest's tables, writes only `journey_*`
      (migration 0021: `journey_runs`, `journey_billing`, a BRIN index on `received_at`)
- [x] no clock in the core — clippy's `disallowed-methods` fails the build on one
      (checked by adding a `SystemTime::now()` and watching clippy refuse it)
- [x] row-level security holds for the engine: unscoped SQL sees nothing, a scoped run
      sees only its project and cannot write into another (`crates/store/tests/scope.rs`,
      against Postgres); a superuser connection is refused
- [x] parity with the TypeScript funnel engine on the simulator: reached, finished,
      dropped, stuck now, timed completions, the stuck bar and the median, every step
      (`packages/sim/src/__tests__/journey.test.ts`)
- [x] an incremental run equals a full rebuild: the product loaded in two halves, an
      incremental run after each, the same digest as a full run
- [x] the worker runs it: incremental every 5 minutes, full nightly and after a recompute
- [x] the worker image builds it in its own stage and carries only the binary
- [x] the licence check covers the crates (15 licences, no GPL/AGPL); CI has an Engine job

### M21 · The journey map — `[x]`

- [x] one map per project (migration 0022: `journey_nodes`, `journey_edges`,
      `journey_people`, the run's `summary`), rebuilt whole by every engine run
- [x] the spine is the founder's own steps in order, then Paid; optional steps are on
      the map but never where a person "is"
- [x] every person in exactly one place: moving, stuck (past the step's stuck bar) or
      gone (quiet 7+ days) before paying; after paying, the worst thing that is true of
      them: refunded or disputed, cancelled, card failed, cancelling, quiet payer
      (14+ days), upgraded, renewed, first period
- [x] each step is judged good, bad or grey: its last 30 days against the 60 before;
      without that history, against the product's other steps; under 20 people, grey
      ("too few to tell"). Paid is only ever compared with its own history
- [x] bad has a range (severity 1–3 by the size of the gap) and a sentence with the
      numbers, so colour is never the only signal
- [x] money: real amounts for payers; an estimate for stuck and gone people only when
      5+ people have paid (people × share who went on to pay × median first payment)
- [x] sources: the top 6, Other and None; a source's branch is judged on sign-ups, its
      node on payments; untracked visits are never judged
- [x] on the simulator: every stalled person sits on the step they stalled at, every
      payer hangs off Paid, the founder's team is nowhere, and every count adds up

### M22 · Monitoring: what needs the founder — `[x]`

- [x] moments, computed by the engine on every run and rebuilt whole (migration 0023:
      `journey_moments`): tracking quiet, card failed, disputed, step doing worse,
      stuck now, cancelling, source weaker, quiet payers, and cancellations and refunds
      from the last 7 days
- [x] people are grouped: one moment per kind and place, pointing at the place on the
      map where they are listed; `since` and `latest` say when it began and when it
      last grew
- [x] ranked tracking first, then how soon (today, this week, when you can), how sure
      (a billing fact is sure, a pattern is likely), money in the main currency, people
- [x] money carried as data, real or estimate; headlines have no money, dates or
      identity, so a free project's moment reads the same as a paid one's
- [x] on the simulator: ranks run 1..n, every moment points at a real place and its
      people are the people there, payers who went quiet are a moment with real money,
      and an event that stops arriving goes straight to the top

### M23 · The map on screen, and one person — `[x]`

- [x] `/projects/<id>/journey`: what needs you (the ranked moments, each with "see them
      on the map" and how it was worked out), then the map, then step by step
- [x] the map is a circuit: orthogonal traces, pads at the joins, sources on a bus into
      the first step, stuck and gone under each step, outcomes off Paid; the layout
      comes from the engine
- [x] colour is never alone: good is green with a tick, bad is amber, orange or red with
      a triangle and its severity number, too few to tell is grey, dashed, with "?";
      every place and branch has its sentence in a `<title>`, and a table repeats the
      steps for anyone who cannot read the picture
- [x] pick a place to list its people (100 at most, most money first), each linking to a
      person page: where they are, the steps they took, what they paid
- [x] people come through the same serializer as every other list: a free project shows
      tags and coarse times; `pnpm screens` scans the map, a place and a person page on a
      free project for the seeded person and finds nothing, and finds them on paid
- [x] the project's home is the map once one is drawn; before that, keys and snippet
- [x] the engine runner moved to `@dripmetric/ingest/journey`, so the web app's bundler
      no longer traces the whole repository looking for a binary

### M24 · Messages from the map, and a site that says what it does — `[x]`

- [x] the daily message: an email in the evening (18:00–22:59, the project's own time
      zone) only when something new needs the founder — a moment of "this week" or
      "today" that was not in the last message, or has new people since. Nothing new,
      nothing sent, and a quiet check is not recorded, so a card that fails at 19:00 is
      in that evening's message. Projects with Slack or Discord keep their instant
      alerts instead (settled decision [5])
- [x] the weekly message, Monday from 08:00: money, what needs you (top five), each
      step with its severity in words, "too few to tell" counted, did the last change
      work, and the Starter payback line on the free plan. Sent every week once a map
      exists; a quiet week says so in the subject
- [x] every item links to its place on the map (`?at=<place>#place`); the messages
      carry headlines and counts only, never a name, email or user id
- [x] which moments a message told is stored (`report_runs.moment_keys`, migration
      0024), so tomorrow's message does not repeat today's news
- [x] the old weekly report and digest builders are gone; both messages are built from
      the engine's moments and summary (`packages/engine/src/reports/messages.ts`)
- [x] the site no longer promises a person: no "done-for-you", no monthly report, no
      "we work with you". It sells the map, the messages, the person view and honest
      numbers; `pnpm site:check` passes on the built site

### M25 · They collect, we connect — `[x]`

- [x] DataFast, read-only: the founder pastes a website key (`df_` only; an account
      token is refused), checked with one lookup of a made-up visitor, stored
      encrypted (migration 0025), never shown back, never logged; 5 tries an hour
- [x] visitor ids come from the founder's own events (`datafastVisitorId` on Signed Up)
      and from Stripe Checkout metadata (`datafast_visitor_id`, which DataFast's own
      Stripe guide already asks for); every 15 minutes the worker asks DataFast about
      at most 50 new ones, once each, and stores the answer as a raw fact
- [x] the engine takes a person's source from DataFast first, because it sees the
      first visit on the marketing site; a visit DataFast saw as direct keeps our own
      source. On the simulator, 30 people given a DataFast source move to it on the map,
      and the one DataFast saw as direct does not
- [x] a refusal (bad key, slow down, offline) stops the run in our words and the next
      run carries on; erasing a person erases what DataFast said about them
- [x] "Open them in PostHog": a link template with `{id}` in settings, for any tool
      that knows people by the founder's user id. It carries the id, so it shows only
      where names show; `pnpm screens` checks it is absent on free and present on paid
- [x] Stripe's cancellation reason (`too_expensive`, …) is read and shown on the person
      and as counts on the cancelled place; the customer's free-text comment is never
      read, because it can name a person

### M26 · Backups to two databases, in turn — `[x]`

The founder's choice (decisions, 2026-12-11): two Supabase Free projects on separate
accounts, written by the worker at a fixed interval. The M13 shadow copy is removed.

- [x] every `BACKUP_INTERVAL_HOURS` (default 6) the worker copies the whole primary into
      the backup database attempted longest ago, A and B in strict turns
- [x] one consistent read; on the backup database a staging schema swapped in by the
      same transaction, so a run that dies leaves the previous copy intact (tested with
      a refused login: the old copy is unchanged and the next run writes B)
- [x] verified TLS to each backup database (`BACKUP_A_CA_CERT`, `BACKUP_B_CA_CERT`);
      errors in our own words, never a host, a password or a row
- [x] a copy over 200 MB is refused before anything is written; one run at a time is
      enforced by the database; `backup_runs` (migration 0026) logs every run
- [x] `pnpm backup:now`, `pnpm backup:status` (reads each database's own record of its
      copy), `pnpm backup:restore --from a|b --yes`, `pnpm backup:local`
- [x] restore into an empty database: every row, every foreign key checked, id
      counters moved on, every count compared, then newer migrations (tested)
- [x] `pnpm check:prod-env` refuses a backup on the primary itself, on this machine,
      unverified, or A and B being the same database

### M27 · Plug it in, and read it at a glance — `[x]`

Not in the brief's list. The founder asked for the whole product as something to plug
into their own SaaS and use, with a design a person can decode without a tutorial. So
this milestone is the two things that were still missing: a way in, and a way to read it.

**A way in.**

- [x] **Install** is now the project's first screen until the map exists (`/install`).
      It shows where you are as five steps that tick themselves off — project created,
      first event, your own step names, a payment event, map drawn — then your keys to
      copy, a one-line `curl` proof, the script tag, and a snippet for your stack
- [x] `/dripmetric.js`: the SDK's script-tag build is served by the app itself
      (`scripts/copy-sdk.mjs` copies it into `public/` on dev and build), so a founder
      with a `<head>` and no build step is three lines from their first event
- [x] the install page watches for that event while you work (`FirstEvent`, polling every
      three seconds, paused with the tab) and names the events it can see, because
      "we can see Signed Up" is the only answer that proves key, host and call at once
- [x] a key that was used with nothing stored now says so, instead of waiting for ever:
      filtered as a crawler, on the internal list, or still waiting for consent
      (`firstEventState.keyUsedAt`)
- [x] `GET /v1/settings` exists at last. The browser SDK has always asked for it to learn
      which paths are key pages; nothing answered, so forms, rage clicks and page speed
      were never captured on any install that was not on our own origin — which is every
      real one. Proven in a real browser on another origin: Form Started, Dead Click,
      Rage Click and Plan Selected arrive where only Page Viewed did before
- [x] `pnpm demo`: one command builds a project full of simulated data, runs every
      engine, and prints a sign-in link straight to the map. Every screen it fills is
      labelled "Simulated data"; `pnpm demo --fresh` retires it and starts again

**A way to read it.**

- [x] one shell for every project screen: a top bar with the project switcher, seven
      tabs (Journey, Details, Money, Alerts, Events, Install, Settings) with the counts
      that matter, and the same page head everywhere (`src/ui/shell.tsx`, `kit.tsx`)
- [x] `globals.css` is a token set, not a pile: light and dark, one scale of grey, one
      accent, the three severities, three radii. Every page is built from the same
      `Card`, `Stats`, `Badge`, `Callout`, `Scroll`, `Checklist` and `How`
- [x] the journey page opens on five tiles (paying now, at risk, lost, people, needs a
      look), then the moments as cards, then the map with a legend. Map labels wrap onto
      two lines instead of being cut, and money sits on its own line
- [x] the details page was 9,000 pixels of table. It is now five tiles, eight jump links
      and ten rows a table with "show all" behind each — about 5,500 pixels, and nothing
      is hidden, only folded
- [x] every number still shows its working: "How this was worked out" is one disclosure
      component, used on every claim that has an arithmetic behind it (CLAUDE.md rule 7)
- [x] proven: `pnpm screens` passes (21 pages, no leaked identity on the free project),
      `pnpm ready` green, and a pretend SaaS on another origin sent its first event
      through the script tag, the server key and a raw `curl` in one sitting
