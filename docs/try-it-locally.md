# Try it on your own machine

A walk through everything built so far, on your laptop, with nothing real connected.
Every step below was run end to end before this guide was written. Going live is a
different guide: `docs/setup.md`.

Expect about 20 minutes, most of it waiting for the first builds.

## 1. What you need

- **Node 22.12 or newer** and **pnpm 10** (`corepack enable` gives you pnpm).
- **Docker**, running. On a Mac, open Docker Desktop first.
- **Rust 1.85 or newer**, from <https://rustup.rs>. It builds the journey engine, which
  draws the map. Without it everything else works, but no map appears.

## 2. Start it

```bash
git clone https://github.com/harshit110927/dripmetric-v1.git
cd dripmetric-v1
git checkout claude/affectionate-brown-786b4s   # until this branch is merged into main
pnpm install
pnpm dev
```

`pnpm dev` does everything in order:

1. It creates `.env` from `.env.example` if you don't have one.
2. It builds the shared packages.
3. It builds the journey engine. This happens the first time only and takes a few
   minutes.
4. It starts Postgres in Docker and applies the migrations.
5. It runs the app on <http://localhost:3000> beside the worker.

It's ready when the log shows `worker ready`. Leave it running and use a second
terminal for the commands below.

A warning that "middleware" is deprecated is harmless.

## 3. Sign in

1. Open <http://localhost:3000> and enter any email address. Nothing is really sent,
   so it doesn't have to exist.
2. Open <http://localhost:3000/dev/mailbox> and copy the sign-in link into your
   browser. The link works once and expires in 15 minutes.

The mailbox is where every email lands while no email provider is set up. That
includes the daily and weekly messages.

## 4. Your own project and a first event

1. Type a product name and press **Create project**.
2. You get four keys, shown once. Copy them somewhere safe:
   - one pair for your live site (`pk_live`, `sk_live`);
   - one pair for testing (`pk_test`, `sk_test`). Test traffic goes to a separate
     project, so it never mixes with real numbers.

Send an event with your `sk_live` key:

```bash
curl http://localhost:3000/v1/batch \
  -H "Authorization: Bearer sk_live_PASTE_YOURS" \
  -H "Content-Type: application/json" \
  -d '{"batch":[{"type":"track","messageId":"test-1","userId":"user_123","event":"Signed Up"}]}'
```

The reply says `"accepted":1`. Refresh the project page: it says **Your first event
has arrived** and lists the event names so far. The map is drawn within five minutes.

The setup page in the project has the snippet for your own stack. It covers Next.js,
Express, Django, Flask, Rails, Laravel, Go and plain HTTP, plus a prompt for AI app
builders.

## 5. A simulated product to look around

One event makes a thin map. For a full one, load a simulated product, using the same
email you signed in with:

```bash
pnpm sim --product selfserve --users 300 --seed 1 --owner you@example.com
```

This takes about a minute. It creates a new project, "Ledgerly (simulated, seed 1)", in
your project list, and makes you its owner. It then sends 55 days of made-up signups,
trials and payments, ending an hour ago. Every page of that project says **Simulated
data**.

The `--product` option has two more choices: `b2b` (a team product) and `devtool` (a
free tier with a paid upgrade).

Wait up to five minutes for the map, then open the project. What to try:

- **The map (Journey):** where people come from, each step of the signup, and how many
  got through. Each step shows who is **stuck** and who has **gone quiet**, with
  the money at stake. A step doing worse than the others is flagged.
- **Click any count:** it lists the people behind it. Click a person to see their
  steps and payments.
- **Money audit:** what was lost or is at risk, by cause, with the formula beside every
  figure.
- **Dashboard, Inbox, Alerts:** the older screens, still there.

**About "Paying, gone quiet":** the simulator's customers stop using the product once
they've paid, so every simulated payer shows there. Real customers keep using it.
That comes from the simulator, not the product.

## 6. The paid plan: names and the PostHog link

On the free plan, people show as a tag like `User A7F2C1`, never a name or email. To
see the paid plan, copy the project's id from its address (`/projects/<id>/...`) and
run:

```bash
pnpm project:plan <id> starter
```

Then:

1. Refresh the project. Names and emails now show.
2. Go to **Settings → Your other tools** and paste a link to one person in PostHog,
   with `{id}` where their id goes. For example:
   `https://us.posthog.com/project/12345/person/{id}`.
3. Save the settings. Every person page now has an **Open them in PostHog** link.

Run the same command with `free` to switch the project back.

## 7. Slack and Discord

Go to **Settings → Slack and Discord** and press **Connect Slack**. Locally, a built-in
stand-in plays Slack, so the install completes at once:

1. You come back to Settings connected to `#leaks`.
2. **Alerts** now sends to Slack.
3. **Disconnect** removes the connection and puts alerts back to the in-app feed.

Discord works the same way. Connecting your real Slack or Discord needs an app
registered with them: `docs/setup.md` step 11.

## 8. Stripe

**Quick check, with Stripe's own stand-in:**

1. Run `pnpm stripe:mock`.
2. In `.env`, set `STRIPE_API_BASE=http://localhost:12111`.
3. Restart `pnpm dev`.
4. On a project, go to **Settings → Payments → Connect Stripe**.
5. Paste any key that starts `rk_test_`. A full secret key (`sk_`) is refused, by
   design.

Within five minutes the page shows **History: Imported from** a date 90 days back, and a
few objects read. The
stand-in has no real payments, so nothing new appears on the map. This step only
proves the connection works.

**With real test payments:**

1. Clear `STRIPE_API_BASE` in `.env` and restart `pnpm dev`.
2. In your Stripe dashboard, switch to **test mode**.
3. Create a **restricted key** with **Read** on: Events, Customers, Checkout Sessions,
   Invoices, Subscriptions, PaymentIntents, Charges and Disputes.
4. Connect that key.
5. Make test payments through Stripe Checkout with card `4242 4242 4242 4242`.

To tie a payment to a person, the Checkout Session needs
`client_reference_id: <their user id>`. The Stripe page shows the exact lines.
Payments without it are counted under "Payments not tied to a person".

## 9. DataFast

DataFast has no stand-in. You need a real **website API key** (it starts `df_`) from
your DataFast website's settings → Developer. A made-up key is refused with a clear
message.

## 10. The daily and weekly messages

To see them without waiting, open these addresses, with `<id>` replaced by the
project's id. They're built by the same code that sends them:

- `http://localhost:3000/dev/preview?project=<id>`: the weekly message.
- `...&as=daily`: today's message.
- `...&as=text`: the plain-text version.
- `...&as=slack` or `...&as=discord`: an example alert.

The real ones land in <http://localhost:3000/dev/mailbox>:

- **Daily:** sent once between 18:00 and 22:00 in the project's time zone (UTC unless
  changed), and only when something new needs you.
- **Weekly:** sent on Monday from 08:00.

A project connected to Slack or Discord gets instant alerts there instead of the daily
email.

## 11. Run the checks (last)

```bash
pnpm test      # the unit and integration tests, a few minutes
pnpm verify    # everything CI runs, about 10 minutes
pnpm screens   # screenshots of every page, and a scan that no name leaks on a free plan
```

**The tests empty the local database**, so run them after you've finished looking
around. With `pnpm stripe:mock` running, `STRIPE_MOCK_URL=http://localhost:12111 pnpm
verify` also runs the Stripe contract tests.

## Starting over, and stopping

- `pnpm db:reset`: an empty database. Then sign in again and rerun `pnpm sim`.
- `Ctrl+C` stops the app and the worker.
- `docker compose stop`: stops Postgres. Your data stays until the next reset.

**If the map never appears:** look in the `pnpm dev` log for "The journey engine is not
built". Install Rust, run `pnpm engine:build`, and restart.
