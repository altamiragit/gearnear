# GearNear — 10-day launch plan

**Window:** 13–22 September 2026.
**Goal:** a complete, production-ready platform — nothing stubbed, nothing cut — deployed publicly
and running on Stripe test keys.

---

## What "finished" means here, and what it doesn't

Every feature gets built properly. No stubs left behind, no screens that only look finished.

What is deliberately **not** in scope is *taking real money*, and that is not an engineering decision.
The Stripe integration is already written; going live is gated on things no amount of building moves:

- a legal entity and a business bank account
- Stripe identity and business verification — days of their review, not controllable
- published terms of service, privacy, refund and cancellation policies
- Connect onboarding completed individually by each real supplier

And beneath all of that: **a two-sided marketplace needs supply.** If someone books a car seat for a
Tuesday flight and no supplier exists to deliver it, that is a stranded traveller, not a bug.

So the deliverable is a platform that is complete and production-ready, running in test mode. Going
live later is a **key change, not a code change** — the same build, pointed at live credentials, the
day there is a verified Stripe account and a first real supplier.

**Apple Sign In is the one feature cut.** $99/yr, the heaviest setup on the list (Services ID,
signing key, domain verification), and Google covers the same ground. The backend code stays in the
repo; only the button goes.

---

## Day by day

Your time is the scarce input, so each day states what it costs **you**. I do the building; you
provision accounts and make the calls only you can make.

### Day 1 — Sun 13 Sep · Prove the money path · *your time ~20m*

The riskiest unknown, so it goes first. Payments carried twenty mapping defects and has **never
executed a real transaction**. If checkout is deeply broken, that must surface on day one.

- **You:** create a Stripe account, stay in test mode, copy the publishable and secret keys, run
  `stripe listen` for a webhook secret. No card required.
- **Me:** wire the keys, drive a real checkout in a browser with card `4242 4242 4242 4242`, fix
  whatever falls over. Remove the Apple button while I'm in there.
- **Done when:** a booking goes draft → paid → confirmed, the webhook fires, and it reads correctly
  in both the renter dashboard and the supplier's bookings list.

### Day 2 — Mon 14 Sep · Provision and first deploy · *your time ~45m*

Second unknown: Docker is not installed here and the compose stack has never run anywhere.

- **You:** buy a domain, create a small VPS, point an `A` record at it.
- **Me:** install Docker and get compose working locally first — debugging it over SSH is miserable —
  then deploy and put Caddy in front for automatic HTTPS.
- **Done when:** `https://<domain>` serves the landing page on a valid certificate.

### Day 3 — Tue 15 Sep · Make the deployment solid · *your time ~20m review*

- **Me:** fix what the first deploy exposed; confirm all 20 migrations applied on the server; verify
  the uploads volume survives a restart; `/health/ready` green; a one-command redeploy script so
  shipping a change is routine rather than an event.
- **Done when:** you can log in on the live site and I can redeploy in one command.

### Day 4 — Wed 16 Sep · Google sign-in and real email · *your time ~40m*

Two of the things that were originally going to be cut. Both are genuinely feasible.

- **You:** create an OAuth client in Google Cloud Console (consent screen + credentials), and sign up
  for an email provider — Mailgun or SendGrid free tier is plenty.
- **Me:** finish the Google flow end to end against the `oauth_accounts` table (which exists but has
  never had a successful sign-in through it), and replace the stub notification sender with a real
  one: booking confirmations, supplier notifications, delivery updates.
- **Done when:** you can sign in with a Google account, and a booking produces a real email.

### Day 5 — Thu 17 Sep · Admin and profile management · *your time ~20m*

- **Me:** finish the five admin pages properly rather than leaving them merely loading — users,
  disputes, feature flags, audit, overview, each doing its actual job. Plus supplier profile editing,
  which has no UI at all today: business name, description, logo.
- **Done when:** an admin can actually administer, and a supplier can edit their own details.

### Day 6 — Fri 18 Sep · Seed data, then break it · *your time ~30m*

- **Me:** replace the thin seed with a believable marketplace — ~40 items across the cities, good
  photos, bookings in varied states, deliveries mid-flight, reviews. Add one-click demo logins for
  the four roles, behind a config flag so it is off in a real production deployment. Then drive every
  route as every role and fix everything that errors or looks unfinished.
- **Done when:** no route errors, and the product looks inhabited rather than scaffolded.

### Day 7 — Sat 19 Sep · Mobile and polish · *your time ~30m*

Never checked at any width, and prospects open links on phones.

- **Me:** responsive pass over every page at 375px — overflow, touch targets, nav, tables — plus
  loading and empty states, favicon, and a social preview card so the link unfurls properly.
- **Done when:** the whole product is clean on a phone.

### Day 8 — Sun 20 Sep · Connect and the payout loop · *your time ~30m*

The last genuinely unbuilt feature. Runs entirely against Connect test accounts.

- **Me:** Connect onboarding for suppliers, payout creation on completed bookings, and the supplier
  payout view reading real Connect data instead of locally-computed rows.
- **Done when:** a supplier can onboard, complete a booking, and see the resulting payout.
- **If the ten days are running tight, this is the first thing to defer** — it is real work and the
  least visible thing in the product.

### Day 9 — Mon 21 Sep · Buffer and second break-it pass · *your time ~30m*

Deliberately reserved. Everything has moved since Day 6, so the whole surface gets driven again.
If nothing slipped, this becomes a second polish pass.

### Day 10 — Tue 22 Sep · Case study and launch · *your time ~1–2h*

- **You:** decide the positioning — who you are selling to and what they should conclude. I draft,
  you cut it to something you would say out loud.
- **Me:** build the case-study page from that, and a final pass over the whole product on desktop
  and phone.
- **You:** publish. LinkedIn post, CV and portfolio line, outreach blurb — I will draft all three,
  they need to sound like you.

---

## Hosting

One small VPS running the existing `docker-compose.yml`, with Caddy in front for automatic HTTPS.
The compose file is already written for exactly this.

| | |
|---|---|
| **VPS** | Hetzner CX22 (~€4/mo) or DigitalOcean basic (~$12/mo). 2 vCPU / 4 GB is ample. |
| **Domain** | ~$12/yr. A `.com` reads more credible than a novelty TLD. |
| **TLS** | Caddy, automatic and free. |
| **Stripe / Google / email** | All free at this volume. |
| **Total** | **under $20 to launch**, then about $5–12/month. |

Not Vercel plus a managed database: the API is .NET and the database needs PostGIS, so you would pay
for a VPS anyway and run the stack in two places instead of one.

---

## Done means

1. `https://<domain>` live on valid TLS, one-command redeploy.
2. Email/password **and** Google sign-in both working.
3. Browse → book → pay (test card) → confirmation, with a real confirmation email.
4. Supplier, driver and admin portals all complete and doing their actual jobs.
5. Supplier can onboard to Connect and see payouts.
6. Clean on a phone; the link unfurls properly when shared.
7. A case-study page that explains what it demonstrates.
8. Nothing stubbed. Flipping to live payments is a credentials change, nothing more.

---

## What could sink this

- **No slack past Day 9.** This plan is full. It fits because the bulk is my work rather than yours,
  but anything that goes badly wrong pushes Day 10. Day 8 (Connect) is the designated sacrifice.
- **Deployment eats three days.** Docker is not installed and compose has never run, so the Day 2–3
  estimate is a guess. It is early precisely so there is a week of room behind it.
- **Checkout is worse than expected.** Payments is the least-exercised module in the codebase and
  has never processed a transaction. Day 1 exists to find that out while it is still cheap.
- **Google OAuth review.** A consent screen using only basic scopes needs no verification, but if
  Google decides otherwise it becomes a wait, not a task. Email/password keeps working regardless.
- **Polish beats features.** If you are ever choosing between another feature and making an existing
  screen look finished, finish the screen. Nobody has been hired off feature count.
