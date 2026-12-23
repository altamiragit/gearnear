# GearNear

Office equipment rental by the day. A supplier lists a monitor, a standing desk or a chair; a renter
books it for a date range and pays; a driver delivers it and collects it at the end.

A full working platform: four user roles, a booking state machine, Stripe payments, a delivery
workflow with live driver location, and an admin console, over a PostgreSQL database with a
modular-monolith .NET API and a Next.js front end.

> **Status: a reference implementation, not a running service.** The four portals are built and the
> core paths are verified against a running stack, but it has never been deployed and Stripe runs on
> test keys only.
>
> **Read [`docs/notifications-and-messaging.md`](docs/notifications-and-messaging.md) before
> deploying this anywhere.** Notification sending is disconnected at both ends — nothing in the
> application queues a message, no templates are seeded, and the sender records sends that never
> happened. There is no messaging between the two parties to a rental, and no password reset.
>
> Two known weaknesses on the money path are documented rather than fixed: the Stripe webhook is not
> idempotent, and the payment and booking writes do not share a transaction. Both are small, and both
> belong before real money.

---

## Stack

| Layer | |
|---|---|
| **Database** | PostgreSQL 18 + PostGIS, pg_trgm, pgcrypto — 9 schemas, 20 migrations |
| **API** | .NET 8, modular monolith — 9 module assemblies behind one ASP.NET Core host |
| **Front end** | Next.js 16 (App Router, Turbopack), Tailwind v4, shadcn/ui, Framer Motion |
| **Auth** | Azure-free: HS256 JWT from the API, iron-session httpOnly cookie in the browser |
| **Payments** | Stripe PaymentElement, PaymentIntents, signed webhooks |
| **Jobs** | Hangfire on PostgreSQL |

## Architecture

```mermaid
flowchart LR
    B[Browser] --> W[Next.js 16<br/>App Router]
    W -->|JWT bearer| A[ASP.NET Core host]
    subgraph API[".NET 8 modular monolith"]
      A --- M1[Identity]
      A --- M2[Catalog]
      A --- M3[Booking]
      A --- M4[Payments]
      A --- M5[Logistics]
      A --- M6[Reviews / Notifications / Admin]
    end
    M1 & M2 & M3 & M4 & M5 & M6 --> D[(PostgreSQL 18<br/>9 schemas)]
    M4 -->|PaymentIntent + webhooks| S[Stripe]
```

Each module is its own assembly with its own `DbContext`, mapped to its own schema in a single
database. Module boundaries are enforced at compile time; queries still join in one place and a
booking still commits in one transaction. The point is to keep the option of splitting later without
paying distributed-system costs now, for a product that has no scale problem yet.

## Decisions worth defending

**Per-date availability, not date ranges.** `item_availability_blocks` stores one row per blocked
day with a `quantity_blocked`, and two partial unique indexes let a manual block coexist with one row
per booking on the same day. Availability sums blocked units per date against the item's quantity, so
a listing with four monitors stays bookable when one is out. Modelling this as a date range — the
obvious first move — silently under-sells every multi-unit listing.

**`TEXT` + `CHECK` instead of Postgres enums.** Adding a value to a PG enum takes a lock and cannot
be done in a transaction with other DDL. A `CHECK` constraint gives the same integrity with
non-locking migrations. The constraint is the contract, and the C# side mirrors it in constant
classes rather than restating it loosely.

**The database is the source of truth for the ORM, not the other way round.** EF mappings drifted
from the real schema badly enough that one module could never have executed a single query. The fix
was a checker that reads `information_schema` and diffs it against every entity's expected columns —
it found 27 discrepancies, including a table mapped under the wrong name in two separate contexts,
and a `NOT NULL` column with no corresponding property. Mappings were corrected to match the
database; the schema was only changed where the application genuinely needed a new column.

**A green build proves very little.** Every serious defect this codebase produced compiled
perfectly: login broken by a column rename, every booking read throwing on a nullable-to-non-nullable
mismatch, save requests rejected because `<input type="time">` emits `HH:mm` where `TimeOnly` parses
`HH:mm:ss`. Each was found by running the thing and clicking it, not by reading it.

## Running it

Requires .NET 8 SDK, Node 22+, and PostgreSQL 18 with PostGIS.

```bash
# database — no migration runner; apply in filename order
psql -h localhost -U postgres -d gearnear -f db/migrations/000_extensions.sql   # ...through 019

# api  → http://localhost:5045  (Swagger at /swagger)
cd src/GearNear.Api && dotnet run --launch-profile http

# web  → http://localhost:3000
cd web && npm install && npm run dev
```

Configuration goes in .NET user-secrets (API) and `web/.env.local` (front end); see
[`web/.env.example`](web/.env.example). A `docker-compose.yml` runs the whole stack including
PostGIS.

[`CLAUDE.md`](CLAUDE.md) is the living engineering record — schema conventions, architectural facts,
and the traps this codebase has actually sprung.

## Layout

```
db/migrations/   20 SQL migrations, applied by hand in filename order
src/             .NET 8 solution — Api host + 9 module assemblies
web/             Next.js app — 21 pages across renter, supplier, driver and admin portals
docs/            architecture notes, design system, launch plan
```

## Licence

MIT — see [LICENSE](LICENSE).
