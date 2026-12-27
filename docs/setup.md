# Setting Dripmetric up

Everything you do outside this repository to run Dripmetric for real, in the order to
do it. Each step names every value, where it comes from and where it goes.

The repository is **development-only on purpose** (CLAUDE.md rule 3): no production
credentials are in it, `.env` is ignored, and `.env.example` is the template.

**What you end up with**

| Piece             | Where it runs                             | What it does                                                             |
| ----------------- | ----------------------------------------- | ------------------------------------------------------------------------ |
| The landing page  | Vercel (`apps/site`), already live        | dripmetric.com and its waitlist                                          |
| The founder app   | Vercel (`apps/web`), `app.dripmetric.com` | sign-in, the journey map, settings, the public ingest API                |
| The worker        | a container host (Railway, Fly or Render) | sweeps, messages, Stripe and DataFast syncs, the journey engine, backups |
| The main database | Supabase project, account 1               | everything                                                               |
| Backup database A | Supabase Free project, account 2          | a complete copy, refreshed every 12 hours                                |
| Backup database B | Supabase Free project, account 3          | a complete copy, refreshed every 12 hours, 6 hours apart from A          |
| Email             | Resend                                    | sign-in links, daily and weekly messages                                 |

Allow an afternoon. Domain verification for email is the slow part, so start step 6
first if you can.

---

## 1. Before you start

- **A password manager.** Everything you generate below goes in it, and some of it
  must never live only in Vercel or the worker host.
- **On your machine:** Node 22, pnpm 10 (`npm install -g pnpm@10`), Docker, `openssl`,
  and this repository cloned. Run `pnpm install` once.
- **Accounts:** Vercel, GitHub (you have both), three Supabase accounts on three
  different email addresses, one worker host, Resend, npm. Later and optional: Slack
  and Discord developer accounts, Anthropic, Sentry.
- **Turn on two-factor sign-in** on every one of those accounts and your domain
  registrar. Any one of them is a way into every founder's data.

## 2. Make the secrets (10 minutes)

Generate each one and save it in your password manager under the name shown.

```bash
echo "AUTH_SECRET=$(openssl rand -base64 48)"
```

```bash
echo "ENCRYPTION_KEYS=k1:$(openssl rand -base64 32)"
```

```bash
echo "dripmetric_app password: $(openssl rand -hex 24)"
```

```bash
echo "dripmetric_site password: $(openssl rand -hex 24)"
```

**`ENCRYPTION_KEYS` is the one you must never lose.** It encrypts each founder's
connected Stripe and DataFast keys, their customers' emails and names, chat webhook
addresses and each project's masking secret. The backups hold that data still
encrypted, so a backup is useless without this key. Keep it in the password manager
and one more place you control; never only in Vercel or the worker host.

To rotate it later, put the new key first and keep the old one:
`k2:<new>,k1:<old>`. New writes use `k2`, old rows still decrypt with `k1`.

The two role passwords are hex so they need no escaping inside a connection string.

## 3. The main database (Supabase account 1)

**If you set up the waitlist on the landing page already, you have this project.**
Skip to 3.3 and run the migrations again: the product's tables are newer than the
waitlist's.

**3.1 Create the project.** Pick the region nearest most founders and use the same
region for Vercel in step 5. Save the database password Supabase generates as
"Supabase main: owner password". Then switch off the REST API, which Dripmetric never
uses: **Integrations → Data API → Enable Data API: off**.

**3.2 Download the CA certificate.** Database Settings → SSL Configuration → Download
certificate. Save it in the repository folder as `supabase-ca.crt` (gitignored). It is
public, not a secret; it is what lets every connection be encrypted and verified.

**3.3 Run the migrations from your machine, as the owner.** Open **Connect** in the
Supabase dashboard and copy the **Session pooler** string (port 5432, user
`postgres.<project-ref>`). The direct connection is IPv6-only on Supabase Free, so many
home networks cannot reach it.

```bash
ADMIN_DATABASE_URL='postgresql://postgres.<ref>:<owner password>@<pooler host>:5432/postgres' DATABASE_CA_CERT=./supabase-ca.crt pnpm db:migrate
```

It refuses to run without the certificate rather than send the owner password in
plaintext. It creates two roles, `dripmetric_app` (everything the app and worker do,
under row-level security) and `dripmetric_site` (the landing page's waitlist, insert
only), with no password.

**3.4 Give the two roles their passwords.** In the Supabase SQL editor:

```sql
ALTER ROLE dripmetric_app WITH LOGIN PASSWORD '<dripmetric_app password>';
ALTER ROLE dripmetric_site WITH LOGIN PASSWORD '<dripmetric_site password>';
```

**3.5 Write down the four connection strings.** All from the Connect dialog, each with
the user changed and the password from step 2. Save them in the password manager.

| Name                  | Pooler mode and port | User                    | Used by                     |
| --------------------- | -------------------- | ----------------------- | --------------------------- |
| `DATABASE_URL`        | Transaction, 6543    | `dripmetric_app.<ref>`  | the founder app, the worker |
| `WORKER_DATABASE_URL` | Session, 5432        | `dripmetric_app.<ref>`  | the worker                  |
| `SITE_DATABASE_URL`   | Transaction, 6543    | `dripmetric_site.<ref>` | the landing page            |
| `ADMIN_DATABASE_URL`  | Session, 5432        | `postgres.<ref>`        | your machine only           |

The worker needs the session pooler: its queue uses advisory locks and long
transactions, which the transaction pooler does not support. `ADMIN_DATABASE_URL` is
the owner: it goes nowhere but your machine, for migrations and restores.

## 4. The two backup databases (Supabase accounts 2 and 3)

Supabase Free has no backups of its own, and settled decision 1 keeps real founder data
out until backups exist. Dripmetric makes its own: the worker copies the whole main
database into a backup database every 6 hours, A and B in turn, so each holds a copy
at most 12 hours old and one is always complete while the other is being written.

**4.1 Create the two projects.** Sign in to Supabase with your second account and create
a project called `dripmetric-backup-a`; with your third account, `dripmetric-backup-b`.
Separate accounts mean a problem with one account never reaches both copies. A
different region from the main database is fine and a little safer. For each:

- save the generated database password ("Supabase backup A: owner password");
- switch the Data API off, as in 3.1;
- download its CA certificate (Database Settings → SSL Configuration) as
  `supabase-backup-a.crt` and `supabase-backup-b.crt`;
- open **Connect** and copy the **Session pooler** string (port 5432). Keep the user
  `postgres.<that project's ref>` and put in that project's password.

Do **not** run migrations on them. The worker creates its own schema there,
`dripmetric_backup`, and replaces it on every run.

**4.2 Give the worker the two databases** (step 7 puts these on the worker host):

| Variable                | Value                                                |
| ----------------------- | ---------------------------------------------------- |
| `BACKUP_A_DATABASE_URL` | backup A's session pooler string                     |
| `BACKUP_B_DATABASE_URL` | backup B's session pooler string                     |
| `BACKUP_A_CA_CERT`      | the whole of `supabase-backup-a.crt`, pasted as text |
| `BACKUP_B_CA_CERT`      | the whole of `supabase-backup-b.crt`, pasted as text |
| `BACKUP_INTERVAL_HOURS` | leave unset for 6; or 1, 2, 3, 4, 8, 12 or 24        |

Supabase signs every project with the same CA today, so the certificate from 3.2 also
works. Setting each one means a change on Supabase's side cannot break a backup
silently.

**What a backup holds, and what it does not.** Every table, as plain rows, in one
consistent moment. Left out, each with its reason in the code (`BACKUP_SKIPPED_TABLES`
in `packages/db/src/backup.ts`): sign-in links and sessions (everyone signs in again
after a restore), short-lived rate counters, the migration log, the backup log, and the
landing-page waitlist, which the worker cannot read on purpose. Back the waitlist up
with `pnpm waitlist:export` (step 10).

**Limits you should know.**

- A free project holds 500 MB. A copy over **200 MB** is refused before anything is
  written, because the old and new copies both exist for a moment. The worker log and
  `pnpm backup:status` say so in plain words; that is the day to move the backups to a
  paid plan.
- A free project pauses after a week without activity. Each backup database is written
  every 12 hours, which counts as activity. If one pauses anyway, its runs fail with
  "press Resume project", and the other database keeps being written.

## 5. The founder app (Vercel)

Create a **second** Vercel project from the same repository (the landing page is the
first). **Root Directory: `apps/web`**; leave the build, install and output settings at
their defaults. `apps/web/vercel.json` sets the build command,
`pnpm --filter @dripmetric/web... run build`, which builds the shared packages first: a
plain `next build` fails on a fresh clone. Settings → Build and Deployment →
**Node.js 22.x**. Region: the one nearest the database. Domain: `app.dripmetric.com`.
Production branch: `main`.

Environment variables (Production):

| Variable             | Value                                                    |
| -------------------- | -------------------------------------------------------- |
| `APP_URL`            | `https://app.dripmetric.com`                             |
| `AUTH_SECRET`        | from step 2                                              |
| `ENCRYPTION_KEYS`    | from step 2                                              |
| `DATABASE_URL`       | from 3.5                                                 |
| `DATABASE_CA_CERT`   | the whole of `supabase-ca.crt`, pasted as text           |
| `RESEND_API_KEY`     | from step 6                                              |
| `EMAIL_FROM`         | `Dripmetric <hello@dripmetric.com>`, or your own sender  |
| `BACKUPS_CONFIRMED`  | leave unset until step 9 says `true`                     |
| `SLACK_OAUTH_BASE`   | `https://slack.com/oauth/v2` (with Slack, step 11)       |
| `DISCORD_OAUTH_BASE` | `https://discord.com/api/oauth2` (with Discord, step 11) |

Optional: `ANTHROPIC_API_KEY` turns on suggested names for events a founder has not
mapped yet (without it, mapping is by hand); `SENTRY_DSN` for error reports.

Never set `STRIPE_API_BASE` in production: it exists only to point development at
Stripe's mock, and the check in step 9 refuses it.

Vercel applies variables only to new deployments, so redeploy after every change.

## 6. Email (Resend)

resend.com → Domains → add `dripmetric.com` → add the DNS records it shows at your
registrar and wait for "Verified". Then API Keys → create one with sending access only
→ that is `RESEND_API_KEY`, for both the founder app and the worker.

Without it, sign-in links go to a console mailbox and nobody can sign in.

## 7. The worker (Railway, Fly or Render)

The worker is a long-running process: Vercel cannot host it. Deploy the container from
`docker/worker.Dockerfile` (the host builds it from the repository). The image builds
the Rust journey engine in its first stage and sets `JOURNEY_ENGINE_BIN` for you, runs
as a non-root user, and installs exactly the lockfile CI tested.

To try the image on your machine first:

```bash
docker build -f docker/worker.Dockerfile -t dripmetric-worker .
```

Environment variables on the worker host:

| Variable                                     | Value                          |
| -------------------------------------------- | ------------------------------ |
| `NODE_ENV`                                   | `production`                   |
| `DATABASE_URL`                               | from 3.5                       |
| `WORKER_DATABASE_URL`                        | from 3.5 (session pooler)      |
| `DATABASE_CA_CERT`                           | the whole of `supabase-ca.crt` |
| `ENCRYPTION_KEYS`                            | from step 2, the same value    |
| `APP_URL`                                    | `https://app.dripmetric.com`   |
| `RESEND_API_KEY`, `EMAIL_FROM`               | as in step 5                   |
| `BACKUP_A_DATABASE_URL` … `BACKUP_B_CA_CERT` | from 4.2                       |
| `LOG_LEVEL`                                  | `info`                         |

One instance only. Start it and read the first lines of its log: you want
`backups are on` with targets A and B, and `worker ready`. `no backup databases set`
means 4.2 is missing.

**Without the worker the product looks broken in a specific way:** events arrive and
pages render, but the map is never drawn, no message is sent, nothing is synced and
nothing is backed up.

## 8. Your machine, for the commands that need production

A few commands run from your machine against production: the check in step 9, the
backup checks, a restore, moving a project onto a plan. Keep the production values in
one file the repository ignores, `.env.production.local`, in the repository folder:
every variable from steps 5 and 7 (`NODE_ENV=production` included), the Slack and
Discord ones once you have them, and `ADMIN_DATABASE_URL`. It is the one place that
holds the whole set, so the check reads it. Load it into the shell before a command:

```bash
set -a; . ./.env.production.local; set +a
```

Values already in the shell win over the development `.env`, so the command then talks
to production. Close the terminal when you are done.

## 9. Check, then open the gate

**9.1 The production check.** It reads the file from step 8:

```bash
pnpm check:prod-env --file .env.production.local
```

It must say **Ready**. It refuses the development placeholders, a remote database or
backup database without its certificate, a backup that is the main database itself,
the chat mocks, and any Stripe host that is not Stripe. It never prints a value.

**9.2 The backups.** With `.env.production.local` loaded (step 8), make one copy on
each backup database now instead of waiting for the schedule:

```bash
pnpm backup:now a
```

```bash
pnpm backup:now b
```

```bash
pnpm backup:status
```

`backup:status` connects to each backup database and reads the copy's own record. Both
must say "holds a complete copy".

**9.3 Practise a restore once**, before you need one. A restore goes into an empty
database only and never overwrites anything. Use a scratch database on your machine:

```bash
pnpm db:up
```

```bash
docker exec dripmetric-postgres createdb -U dripmetric restore_drill
```

```bash
ADMIN_DATABASE_URL=postgres://dripmetric:dripmetric@localhost:54329/restore_drill pnpm backup:restore --from a --yes
```

It migrates the scratch database to the copy's version, copies every row in one
transaction, checks every foreign key and every count, and prints what to do next. Then
delete the scratch copy, because it holds real data:

```bash
docker exec dripmetric-postgres dropdb -U dripmetric restore_drill
```

A real restore is the same command with `ADMIN_DATABASE_URL` pointing at a new, empty
Supabase project; `docs/runbook.md` has the whole procedure.

**9.4 Open the gate.** Set `BACKUPS_CONFIRMED=true` in the founder app on Vercel and
redeploy. Until then only test projects can be created in production. The value is a
statement that backups exist and that you have checked them; it does not create them.

## 10. The landing page's waitlist

If the waitlist is live (`apps/site/README.md`, "The waitlist"), it keeps working
unchanged. It is not in the automatic backups, so export it weekly from your machine
with `.env.production.local` loaded:

```bash
pnpm waitlist:export
```

The CSV holds email addresses: it is written readable by you alone and is gitignored.

## 11. Slack and Discord (optional, for founders' alerts)

Each provider gets one redirect address, the same for every project.

**Slack:** api.slack.com → Create New App → OAuth & Permissions → add the
`incoming-webhook` scope → Redirect URL
`https://app.dripmetric.com/integrations/slack/callback`. Set `SLACK_CLIENT_ID`,
`SLACK_CLIENT_SECRET` and `SLACK_OAUTH_BASE=https://slack.com/oauth/v2` on Vercel.

**Discord:** discord.com/developers → New Application → OAuth2 → Redirects → add
`https://app.dripmetric.com/integrations/discord/callback`. Set `DISCORD_CLIENT_ID`,
`DISCORD_CLIENT_SECRET` and `DISCORD_OAUTH_BASE=https://discord.com/api/oauth2`.

Without them founders still get the in-app feed and email. With a client id set but the
OAuth base left on the in-app mock, `pnpm check:prod-env` refuses.

## 12. Publish the SDK to npm

Founders install `dripmetric` from npm. The package is MIT, version 3.0.0, and limited
to `dist`, `README.md` and `LICENSE`.

```bash
npm view dripmetric
```

A 404 means the name is free. If it is taken, decide on a scope now
(`@yourname/dripmetric`): it changes every import in the docs, the example app and the
generated snippets.

```bash
pnpm sdk:build
```

```bash
cd packages/sdk && npm publish
```

`publishConfig.provenance` is on, which only works when publishing from a CI workflow
with `id-token: write`. From a laptop, remove that field or publish from CI. Then check
what a founder does:

```bash
cd "$(mktemp -d)" && npm init -y && npm install dripmetric && node -e "console.log(Object.keys(require('dripmetric/server')))"
```

## 13. Your first real project, end to end

1. Sign in at `https://app.dripmetric.com` with a magic link (proves Resend works).
2. Create a project. It opens on **Install**: the keys, a `curl` you can paste, the
   script tag, a snippet for your stack, and a prompt for AI app builders.
3. Send one event. The install page is watching, and names the events it can see. If it
   says your key reached us but nothing was stored, the events were filtered on the way
   in — a crawler user-agent, your own email on the internal list, or consent still
   pending — and the reply to each `/v1/batch` call says which.
4. Within 5 minutes the worker runs the journey engine and the map appears. The
   nightly full run at 02:37 UTC rebuilds it from scratch.
5. Daily and weekly messages follow, by email or in Slack or Discord if connected,
   and only when something needs the founder.

**The three ways a founder can send events**, in the order the install page offers them:

| Way                                                       | What it needs           | What it gives                                                           |
| --------------------------------------------------------- | ----------------------- | ----------------------------------------------------------------------- |
| `<script src="https://app.dripmetric.com/dripmetric.js">` | a `<head>` you can edit | page views, and — on your key pages — forms, rage clicks and page speed |
| `pnpm add dripmetric` → `dripmetric/browser`              | a build step            | the same, inside a single-page app, with your router                    |
| `dripmetric/server` or plain `curl` with the secret key   | a server                | sign-ups, payments and anything a visitor must not be able to forge     |

The script-tag build is served by the app itself, so it is always the same version as the
app, and `https://app.dripmetric.com/v1/settings?key=<publishable key>` is what tells it
which of your paths are key pages. Both work cross-origin.

**To see the whole product full of data before any of that**, run `pnpm demo` locally: it
loads a simulated SaaS through the real pipeline and prints a sign-in link straight to the
map. Every screen it fills is labelled "Simulated data".

## 14. What each founder connects, in the app

Nothing here needs you; it is what founders are asked for, so you can answer questions.

**Stripe, read-only.** On the project's Stripe page, a **restricted key** (`rk_`) with
these permissions at **Read** and everything else at **None**: Events, Customers,
Checkout Sessions, Invoices, Subscriptions, PaymentIntents, Charges, Disputes. A full
secret key (`sk_`) is refused. To tie a payment to a person, their Checkout Session
sets:

```js
client_reference_id: user.id,
subscription_data: { metadata: { userId: user.id } },
metadata: { datafast_visitor_id: cookies.datafast_visitor_id }, // only with DataFast
```

The first two lines are printed for them on the Stripe page. The customer's free-text
cancellation comment is never read; the reason they picked from Stripe's list is.

**DataFast, read-only.** On the project's DataFast page (Settings → Traffic sources), a
**website API key**: it starts `df_` and belongs to one website in DataFast. An account
token (`dft_`) is refused, because it reaches every website on the account. To
join a DataFast visitor to a person, the founder sends `datafastVisitorId` (the
`datafast_visitor_id` cookie) on their `Signed Up` event, or in their Checkout metadata
as above. The worker asks DataFast about at most 50 new visitors every 15 minutes.
**The first time a founder connects a real key,** open one person on the map whose
source you know and check it matches DataFast's own dashboard.

**PostHog (or any tool that knows people by the founder's user id).** Settings → Your
other tools → a link with `{id}` where the user id goes, for example
`https://us.posthog.com/project/12345/person/{id}`. It shows on a person only where
names show (paid plans).

**Moving a project onto a paid plan.** Nothing takes payment yet. When a founder has
paid you, from your machine with `.env.production.local` loaded:

```bash
pnpm project:plan <the project's public id> starter
```

## 15. Things only you can do

- **Legal.** Terms, a privacy policy and a data processing agreement. The current pages
  say they are placeholders, on purpose. Sub-processors to list: Supabase (main and
  backup databases), Vercel, your worker host, Resend, DataFast and Stripe (only what a
  founder connects, read-only), Anthropic (only if `ANTHROPIC_API_KEY` is set; event
  names only), Slack or Discord (only what a founder installs). `docs/security.md` §4 is
  the Stripe permission list for the agreement.
- **Make the repositories private.** Nothing secret is in the code, but it is a map of
  how founders' payment data is read and stored.
- **Error reporting (recommended).** `pnpm add @sentry/node --filter @dripmetric/worker`,
  then in `apps/worker/src/main.ts`:

  ```ts
  import * as Sentry from '@sentry/node';
  import { setErrorReporter } from '@dripmetric/db';

  Sentry.init({ dsn: process.env.SENTRY_DSN });
  setErrorReporter((error, context) => {
    Sentry.captureException(error, { tags: { where: context.where } });
  });
  ```

  Without it, errors are still written as structured JSON in the worker's log.

- **Before each change to sign-in, Stripe, DataFast, backups or anything public,** run
  `/security-review` in Claude Code on the branch.

## 16. What it costs each month

| Line                          | Plan                                  | Cost    |
| ----------------------------- | ------------------------------------- | ------- |
| Vercel (founder app and site) | Pro (Hobby is for non-commercial use) | $20     |
| Supabase main database        | Free to start; Pro at 400 MB          | $0–25   |
| Supabase backups A and B      | Free, one per account                 | $0      |
| Worker host                   | the smallest always-on container      | $5–10   |
| Resend                        | 3,000 emails a month free             | $0–20   |
| Anthropic (optional)          | per mapping suggestion                | pennies |

Move the main database to Supabase Pro when it passes 400 MB of its 500 MB, or the
dashboard gets slow (settled decision 1's switch triggers). A backup copy has no
indexes, so it reaches its 200 MB ceiling at about the same time: plan both moves
together. The worker says when a copy is refused.

## 17. When something goes wrong

`docs/runbook.md`: a failed or late backup, a restore, the waitlist, slow ingest, a
chat channel that stopped, tracking that looks broken, deleting a person, rotating a
key.
