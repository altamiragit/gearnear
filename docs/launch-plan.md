# GearNear — 10-day launch plan

**Window:** 13–22 September 2026. **Goal:** a live, public GearNear that wins consulting work.

---

## The goal changes the scope

This is not "finish the rental marketplace". A prospect will spend about ninety seconds on the link
before deciding whether you are worth a call. What earns that call:

1. A URL that works instantly, on their phone, with no sign-up wall.
2. One path — browse, book, pay, see it in the supplier and driver portals — that is flawless.
3. A short, credible account of what was built and what it demonstrates.

What does **not** earn it: feature completeness, real money, real suppliers, a full admin console.

So the plan optimises for a **narrow demo path that never breaks**, and deliberately leaves the rest
stubbed. A half-working demo is worse than no demo — it argues against you. Every decision below
follows from that.

---

## Cut now, and say so out loud

| Cut | Why |
|---|---|
| **Google / Apple sign-in** | Half-finished, and it is what broke the build in July. Apple's developer programme costs $99/yr, Google needs a consent-screen review. Neither adds anything to a ninety-second demo. Remove the buttons; keep the `oauth_accounts` table for later. |
| **Real payments** | Stripe stays permanently in **test mode**. A demo that takes real money is a liability, not a feature. Test mode still demonstrates the full integration — PaymentIntent, Elements, signed webhooks. |
| **Email / SMS sending** | The notification queue and stub sender already show the design. Wiring Mailgun adds cost and a spam-reputation problem for zero demo value. |
| **Stripe Connect payouts** | The payout *records* work. Actually moving money to suppliers needs Connect onboarding and real bank details. Out. |
| **Admin depth** | Five admin pages exist. They need to *load* and look right. They do not need to be complete. |

---

## Day by day

Your time is the scarce input, so each day states what it costs **you**. I do the implementation;
you provision accounts, make judgement calls, and test.

### Day 1 — Sun 13 Sep · Prove the money path · *your time ~1h*

The riskiest unknown, so it goes first. Payments had twenty mapping defects and has **never
executed a real transaction**. If checkout is deeply broken we need to know on day one.

- **You:** create a Stripe account, stay in test mode, copy the publishable + secret key, and run
  `stripe listen` to get a webhook secret. (~20 min, no card required.)
- **Me:** strip OAuth out of the UI and the sign-in/sign-up pages; wire the Stripe keys into
  user-secrets and `.env.local`; then drive a real checkout in a browser with card
  `4242 4242 4242 4242` and fix whatever falls over.
- **Done when:** a booking goes draft → paid → confirmed, the webhook fires, and the booking shows
  as paid in the renter dashboard *and* the supplier's bookings list.

### Day 2 — Mon 14 Sep · Provision and deploy for the first time · *your time ~45m*

The second unknown: Docker is not installed on this machine and the compose stack has never run.

- **You:** buy a domain; create a small VPS; point an `A` record at it. (~30 min — see *Hosting* below.)
- **Me:** install Docker locally and get compose actually working here first, because debugging it
  over SSH is miserable; then deploy to the VPS and put Caddy in front for automatic HTTPS.
- **Done when:** `https://<your-domain>` serves the landing page over a valid certificate.

### Day 3 — Tue 15 Sep · Make the deployment solid · *your time ~20m review*

- **Me:** fix what the first deploy exposed; confirm migrations 000–019 applied cleanly on the
  server; verify the uploads volume survives a restart; get `/health/ready` green; write a
  one-command redeploy script so shipping a change is not an adventure.
- **Done when:** you can log in on the live site, and I can redeploy in one command.

### Day 4 — Wed 16 Sep · Demo access and demo data · *your time ~30m*

The single highest-leverage feature for this goal. **No prospect will register an account.**

- **Me:** add one-click demo login — four buttons on the sign-in page for Renter, Supplier, Driver,
  Admin, each dropping straight into that portal with a populated account. Then replace the thin
  seed with something that looks like a real marketplace: ~40 items across the cities, good photos,
  bookings in varied states, deliveries mid-flight, a few reviews.
- **Done when:** a stranger can be inside the supplier portal, looking at real-looking data, two
  clicks after landing.

### Day 5 — Thu 17 Sep · Break-it pass · *your time ~30m*

Large parts of this app have never been opened in a browser: the five admin pages, reviews,
checkout confirmation, notifications, driver location.

- **Me:** drive every route as every role, catalogue every 500, blank panel and dead button, fix
  them in priority order — demo path first, everything else after.
- **Done when:** no route returns an error, and nothing on the demo path looks unfinished.

### Day 6 — Fri 18 Sep · Mobile and polish · *your time ~30m*

Prospects open links on phones. This has never been checked at any width.

- **Me:** responsive pass over every page at 375px — overflow, touch targets, nav, tables; plus
  loading and empty states, and a favicon and social preview card so the link looks right when
  pasted into LinkedIn or a message.
- **Done when:** the demo path is clean on a phone and the link unfurls with a proper preview.

### Day 7 — Sat 19 Sep · The showcase layer · *your time ~2h — this one is mostly yours*

The part that converts a working app into a sales asset, and the part I cannot do for you.

- **You:** decide the positioning. Who are you selling to, and what should they conclude? "I ship
  production-grade full-stack systems fast" and "I do .NET architecture" lead to different pages.
- **Me:** build the case-study page from your answer — what GearNear is, the architecture, the
  stack, the decisions worth defending. I will draft the prose; you cut it to something you would
  actually say out loud.
- **Done when:** someone who has never met you understands, in a minute, what you can do for them.

### Day 8 — Sun 20 Sep · Source and README · *your time ~1–2h*

- **Decision:** public GitHub or not. Public source is a strong signal for consulting work — it lets
  a technical buyer verify you instead of taking your word. If yes, I scrub the repo (local paths,
  the secrets-file reference in `CLAUDE.md`), add a licence, and write a README that reads as a
  portfolio piece rather than setup instructions.
- **Me:** a second full break-it pass on the live site, because everything has moved since Day 5.

### Day 9 — Mon 21 Sep · Buffer · *your time ~30m*

Deliberately empty. Something will have slipped — it always does, and a plan with no slack is a
plan that fails on day 9. If nothing slipped, this becomes a second polish pass.

### Day 10 — Tue 22 Sep · Launch · *your time ~1h*

- Final pass over the demo path on desktop and phone.
- **You:** publish. LinkedIn post, a line on your CV and portfolio, and a short blurb you can paste
  into outreach. I will draft all three; they need to sound like you, so you rewrite them.

---

## Hosting

One small VPS running the existing `docker-compose.yml`, with Caddy in front for automatic HTTPS.
The compose file is already written for exactly this, which is why it beats the alternatives.

| | |
|---|---|
| **VPS** | Hetzner CX22 (~€4/mo) or DigitalOcean basic (~$12/mo). 2 vCPU / 4 GB is ample. |
| **Domain** | ~$12/yr. A `.com` if you can get a clean one; it reads more credible than a novelty TLD. |
| **TLS** | Caddy, automatic and free. |
| **Stripe** | Test mode, free. |
| **Total** | **under $20 to launch**, then about $5–12/month. |

Not Vercel + a managed database: the API is .NET and the database needs PostGIS, so you would end up
paying for a VPS anyway and running the stack in two places instead of one.

---

## Done means

1. `https://<domain>` loads over valid TLS.
2. Four one-click demo logins, each landing in a populated portal.
3. Browse → item → book → pay (test card) → confirmation works without a stumble.
4. Supplier, driver and admin portals all load and show believable data.
5. Clean on a phone; the link unfurls properly when shared.
6. A case-study page that explains what it demonstrates.
7. Redeploy is one command.

---

## What could sink this

- **Deployment eats three days.** Docker is not installed and compose has never run, so the estimate
  is a guess. Mitigated by doing it on Day 2 with a week of slack behind it, not on Day 8.
- **Checkout is more broken than expected.** Payments is the least-exercised module in the codebase.
  Day 1 exists to find that out early. If it is bad, the fallback is to demo a booking without the
  payment step and cut Stripe from the showcase entirely.
- **Scope creep.** Every day of this plan has an obvious tempting extension. The demo path is the
  product; everything else is set dressing. When in doubt, cut.
- **Polish beats features.** If you find yourself choosing between a new feature and making an
  existing screen look finished, make it look finished. Nobody has ever been hired off feature count.
