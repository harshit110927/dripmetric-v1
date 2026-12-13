# Dripmetric

A revenue-leak map for self-serve SaaS. It draws a product's real journey from first
visit to renewal, left to right, marks where people get stuck or payments fail, puts a
number on each leak, and tells the founder when something needs them. The free level
shows _where_ and _how much_; paid plans add _who_.

Built milestone by milestone with every exit check proven: M0–M13 the Observe layer,
M15–M16 Stripe and the money audit, M20–M26 the journey map, its Rust engine, messages,
DataFast and PostHog links, and backups. See `docs/progress.md`.

**To set it up for real, follow `docs/setup.md`**: every account, key and command, in
order.

## Getting started

```bash
pnpm install
pnpm dev
```

`pnpm dev` builds the shared packages and, the first time, the Rust journey engine
(Rust 1.85 or newer). It then starts Postgres in Docker, applies the migrations and runs
the founder app on <http://localhost:3000> beside the worker. With no `RESEND_API_KEY`,
sign-in links are printed to the console and listed at
<http://localhost:3000/dev/mailbox>.

**To try every part locally** (a simulated product, the paid plan, Slack, Stripe,
messages), follow `docs/try-it-locally.md`.

Then sign in, create a project, copy the keys, and send an event from anywhere:

```bash
curl http://localhost:3000/v1/batch \
  -H "Authorization: Bearer $DRIPMETRIC_SECRET_KEY" \
  -H "Content-Type: application/json" \
  -d '{"batch":[{"type":"track","messageId":"test-1","userId":"user_123","event":"Signed Up"}]}'
```

## Commands

```bash
pnpm dev             # packages, engine (first time), Postgres, migrations, web and worker
pnpm test            # unit and integration tests (needs Postgres)
pnpm verify          # everything CI runs: lint, format, types, licences, engine, site, tests
pnpm ready           # format, then verify. Run this before committing.
pnpm db:reset        # drop, recreate and migrate
pnpm engine:build    # build the Rust journey engine (release)
pnpm sim             # a simulated product (--owner you@x.com to open it in the app)
pnpm screens         # screenshot every page and scan for leaked identity
pnpm load            # the load test: ramps until it finds a ceiling, and names it
pnpm backup:status   # what each backup database holds (also :now, :restore, :local)
pnpm check:prod-env  # is a production environment safe to hold real data?
```

Not `pnpm ci` or `pnpm licenses`: both are pnpm built-ins that would shadow a script of
the same name. `pnpm check:names` fails the build if that can ever happen again.

## What is here

| Path               | What it is                                                                                                                                      |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/catalog` | The settled event catalog as typed data: events, context fields, traits, canonical meanings, and the Zod schemas for the wire format            |
| `packages/ingest`  | The ingest pipeline, framework-agnostic, and the jobs that need both the database and the engine: recompute, syncs, messages                    |
| `packages/db`      | Plain-SQL migrations, the scoped query helper, row-level security, envelope encryption, `can(project, feature)`, backups                        |
| `packages/engine`  | Pure TypeScript functions: funnel and timing, intent, leaks, alerts, messages, tracking health, snippets. Every one takes `now` and does no I/O |
| `engine/`          | The journey engine, in Rust: reads raw events, writes the journey map and the moments that need the founder                                     |
| `packages/sdk`     | The npm package `dripmetric`: `dripmetric/browser` and `dripmetric/server`                                                                      |
| `packages/sim`     | The simulator: personas, fault injection, payload emitters, and scoring against known truth                                                     |
| `apps/web`         | The founder app, the public API route handlers and the no-code source webhooks                                                                  |
| `apps/worker`      | pg-boss jobs: sweeps, the journey engine, messages, Stripe and DataFast syncs, retention, backups                                               |
| `apps/site`        | The landing page, dripmetric.com                                                                                                                |

## Documentation

- **`docs/setup.md` — setting it up for real: every account, key and command, in order**
- `docs/runbook.md` — what to do when something breaks, backups and restores included
- `docs/security.md` — what we protect, how, and what only you can do
- `docs/system-design.md` — how the system is built and why, and the scaling ladder
- `docs/cost.md` — measured SDK size, storage per event and the ingest ceiling
- `docs/real-world-check.md` — Stripe against its own API definition, and real client sizes
- `docs/openapi.yaml` — the ingest API, also served at `/v1/openapi.json`
- `docs/progress.md` — the milestones and what is proven
- `docs/decisions.md` — the settled product decisions and every engineering decision
- `docs/screens/` — a screenshot of every page, regenerated by `pnpm screens`
- `engine/README.md` — the journey engine's contract with the database
- `CLAUDE.md` — the working rules and the hard invariants
