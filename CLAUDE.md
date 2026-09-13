# GearNear — AI Context

GearNear is a traveler equipment rental platform. Business travellers reserve gear (monitors, standing desks, strollers, car seats) online and have it delivered to their hotel before arrival.

**Status:** pre-launch. The original 15 July 2026 target passed. Renter, supplier, driver and admin portals are built and the core paths are verified against a running stack; what remains is payments verification, OAuth completion and deployment (see *Remaining* below).

---

## Stack

| Layer | Tech |
|-------|------|
| Database | PostgreSQL 18 + PostGIS, pg_trgm, pgcrypto — local DB `gearnear` |
| API | .NET 8 Web API — modular monolith, 9 module assemblies + host |
| Frontend | Next.js 16 App Router (Turbopack) + Tailwind v4 + shadcn/ui + Framer Motion |
| Auth | iron-session v8 (httpOnly cookie), HS256 JWT from API |
| Payments | Stripe PaymentElement + Connect |
| State | TanStack Query v5 (server), Zustand persisted (cart) |
| Jobs | Hangfire.PostgreSql |

---

## Project Layout

```
C:\GearNear\                # single git repo, branch `main`
├── db\migrations\          # 000–019 SQL migration files
├── src\                    # .NET 8 solution (GearNear.sln)
│   ├── GearNear.Api\       # ASP.NET Core host — port 5045 (http)
│   ├── GearNear.Shared\    # ApiResponse<T>, PagedResult<T>, IEventBus, IFileStorage
│   ├── GearNear.Identity\  # Users, JWT, refresh tokens, OAuth, supplier profiles
│   ├── GearNear.Catalog\   # Cities, categories, items, photos, supplier service
│   ├── GearNear.Booking\   # Booking state machine, holds, availability blocks
│   ├── GearNear.Payments\  # Stripe PaymentIntent, webhooks, payouts, promos
│   ├── GearNear.Logistics\ # Deliveries, driver location, delivery slot templates
│   ├── GearNear.Notifications\ # Notification queue + stub sender
│   ├── GearNear.Reviews\   # Reviews, supplier responses
│   └── GearNear.Admin\     # Disputes, feature flags, audit
└── web\                    # Next.js app — port 3000, 21 pages
    └── src\
        ├── app\            # App Router pages
        ├── components\     # UI components (nav, landing, browse, supplier, driver, admin)
        ├── lib\api\        # catalog.ts, booking.ts, supplier.ts, client.ts
        ├── stores\         # cart-store.ts (Zustand)
        ├── lib\auth\       # session.ts (iron-session)
        └── middleware.ts   # Role-based route protection
```

---

## Running Locally

**API** (stop with Ctrl+C):
```powershell
cd C:\GearNear\src\GearNear.Api
dotnet run --launch-profile http
# http://localhost:5045   Swagger: /swagger
```

**Frontend**:
```powershell
cd C:\GearNear\web
npm run dev
# http://localhost:3000
```

Stop the API before rebuilding — a running host locks the module DLLs and `dotnet build` fails with MSB3021 file-copy errors that look like compile failures but are not.

**Database** (PostgreSQL 18, local):
- Host `localhost:5432`, DB `gearnear`, user `postgres`
- The connection string lives in .NET user-secrets under `ConnectionStrings:Default` — the
  secrets id is `gearnear-api-dev` (see `GearNear.Api.csproj`). Set it with:
  ```
  dotnet user-secrets set "ConnectionStrings:Default" "Host=localhost;Database=gearnear;Username=postgres;Password=..." --project src/GearNear.Api
  ```

---

## DB Conventions

- **TEXT + CHECK** constraints instead of PG ENUMs (non-locking migrations)
- **NUMERIC(10,2)** for money, **TIMESTAMPTZ** everywhere (UTC), **UUID PKs** via `gen_random_uuid()`
- **9 schemas**: `identity`, `catalog`, `booking`, `payments`, `logistics`, `notifications`, `reviews`, `messaging`, `admin`
- EF Core uses `UseSnakeCaseNamingConvention()`. Declare `HasColumnName` **only** where the real column diverges from the convention — an override that merely restates the convention hides drift instead of preventing it.
- `supplier_profiles.id` is the profile PK. `supplier_profiles.user_id` is the FK to `identity.users.id`. Items, bookings, payouts and slot templates all FK to `supplier_profiles.id`, **not** `user_id`. Resolve the profile id from the user id first — `ISupplierService.GetProfileIdAsync` does this.

### Migrations

There is **no migration runner and no applied-migrations table**, so the only way to know what a database has is to inspect it. Apply by hand:

```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -h localhost -U postgres -d gearnear -v ON_ERROR_STOP=1 -f db\migrations\NNN.sql
```

000–019 are applied to the local dev DB. 016–019 were written specifically to close code↔schema gaps: 016 adds the booking columns the checkout captures, 017 adds `payouts.scheduled_for`, 018 backfills and NOT-NULLs the booking money columns, 019 creates `identity.oauth_accounts`.

---

## Key Architectural Facts

- **4 roles**: `renter`, `supplier`, `driver`, `admin`. Only **renter and supplier are self-registerable** — `admin` is refused so it cannot be self-granted, and `driver` is refused because `driver_profiles.supplier_id` is NOT NULL, so a driver must be created by a supplier. Both refusals are 403.
- Registering as a supplier also writes the `identity.supplier_profiles` row; without it every supplier endpoint fails to resolve a profile.
- Route protection in `middleware.ts`: `/supplier/*` → supplier/admin; `/driver/*` → driver/admin; `/admin/*` → admin only.
- All API responses wrapped: `ApiResponse<T> { success, data, error }`; paged as `PagedResult<T>`.
- API client: `createApiClient(accessToken?)` in `lib/api/client.ts`, prefix `NEXT_PUBLIC_API_URL/api/v1`.
- Tailwind v4 uses the `@theme {}` block in `globals.css`, **not** `tailwind.config.ts`.
- Primary colour teal (`--color-primary-*`), accent amber. Fonts: Inter (body), Plus Jakarta Sans (display), JetBrains Mono.

---

## Pages Built

| Route | Notes |
|-------|-------|
| `/` | Landing (hero, categories, how-it-works, cities, stats, footer) |
| `/sign-in`, `/sign-up` | Split-panel auth; sign-up is 2-step with a role picker (renter/supplier) |
| `/browse` | Item grid, filters (city, category, max rate, date range) |
| `/items/[id]` | Gallery, specs, sticky booking panel |
| `/(renter)/checkout` | 3-step: review → Stripe PaymentElement → confirmation |
| `/(renter)/dashboard` | Renter stats + bookings |
| `/supplier/dashboard` | Stats, recent bookings, quick actions |
| `/supplier/listings` | Manage items, inline create, photo manager |
| `/supplier/bookings` | Accept/decline pending |
| `/supplier/slots` | Delivery-window templates: create, edit, activate, delete |
| `/supplier/payouts` | Earnings summary + payout history |
| `/driver`, `/driver/deliveries`, `/driver/location` | Delivery queue and live location sharing |
| `/admin/overview`, `/users`, `/disputes`, `/flags`, `/audit` | Admin portal |

---

## API Endpoints

Base `api/v1`. Full list is in the controllers; the shapes worth knowing:

| Module | Endpoints |
|--------|-----------|
| Auth | POST `/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/oauth`; GET `/auth/me` |
| Catalog | GET `/cities`, `/categories`, `/items`, `/items/{id}`, `/items/{id}/availability` |
| Supplier | GET `/supplier/stats`, `/listings`, `/bookings`, `/slots`, `/payouts`, `/earnings`; POST `/listings`, `/slots`, `/bookings/{id}/confirm\|decline`, `/listings/{id}/photos`; PUT `/slots/{id}`; PATCH `/listings/{id}/active`; DELETE `/slots/{id}`, `/listings/{id}/photos/{photoId}` |
| Booking | POST `/bookings`, `/bookings/{id}/confirm\|cancel`; GET `/bookings/{id}`, `/bookings/renter/{userId}` |
| Payments | POST `/payments/intent`, `/webhook`, **`/promotions/validate`**, `/damage-claims`; GET `/payments/payouts/{bookingId}` |
| Logistics | POST `/logistics/deliveries`, `/driver/location`; PUT `/deliveries/status`; GET `/deliveries/booking/{id}`, `/driver/{id}/location`, `/slots/{supplierId}` |
| Driver | GET `/driver/stats`, `/deliveries`, `/deliveries/{id}`; POST `/deliveries/{id}/{op}`, `/driver/location` |
| Reviews | POST `/reviews`, `/reviews/{id}/supplier-response`; GET `/reviews/entity/{revieweeId}`, `/reviews/{id}` |
| Admin | GET `/admin/stats`, `/users`, `/disputes`, `/flags`, `/audit`; POST `/disputes/{id}/resolve`; PUT `/flags/{key}`; PATCH `/users/{id}/active`, `/flags/{key}/toggle` |

---

## Seeded Test Data

| Account | Email | Password | Role |
|---------|-------|----------|------|
| Test Supplier | supplier@test.com | **unknown** — real bcrypt hash, password never recorded | supplier |
| Test Driver | driver@test.com | DriverPass123! | driver |
| Test Renter | renter@test.com | RenterPass123! | renter |
| Ada Admin | admin@test.com | AdminPass123! | admin |

- Supplier profile id `11111111-1111-0000-0000-000000000001`; supplier user id `11111111-0000-0000-0000-000000000001`; driver profile id `22222222-1111-0000-0000-000000000001`; renter user id `33333333-0000-0000-0000-000000000001`
- 11 catalog items; photos use Unsplash URLs (`images.unsplash.com` whitelisted in `next.config.ts`)
- Migration 015 seeds driver + renter with real bcrypt, 5 bookings and 5 deliveries covering every driver-queue status. Reset with `DELETE FROM logistics.deliveries WHERE id::text LIKE 'dddddddd-%';` then re-run 015.
- The seeded **supplier** (`supplier@test.com`, business name "TechRent NYC") owns the seeded items and
  bookings, but its password was never written down — the hash is real bcrypt, not the placeholder an
  earlier version of this file claimed. Registering a fresh supplier works end to end, but that account
  owns none of the seeded data, so it cannot be used to exercise the supplier side of a seeded booking.
  To reclaim the seeded account, set a known password (pgcrypto is installed):
  ```sql
  UPDATE identity.users SET password_hash = crypt('SupplierPass123!', gen_salt('bf'))
  WHERE email = 'supplier@test.com';
  ```

---

## Remaining

- [ ] Stripe test keys in user-secrets (`Stripe:SecretKey`, `Stripe:WebhookSecret`) and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` — all still `REPLACE_WITH_…` placeholders, so checkout is unverified end to end. The Stripe code itself is complete.
- [ ] Google OAuth client id (`OAuth:Google:ClientId` is `YOUR_GOOGLE_CLIENT_ID…`) and an Apple service id; the OAuth flow is written but untested.
- [ ] Notification sender is a stub that only logs.
- [ ] Supplier UI has no way to edit the business name captured at registration.
- [ ] The compose stack has never been run — the files are written but Docker was not exercised on this machine.

---

## Deployment

```powershell
cd C:\GearNear
copy .env.example .env    # then fill it in
docker compose up -d --build
```

- `docker-compose.yml` runs PostGIS + API + web. `.env` supplies the secrets; compose fails fast if `POSTGRES_PASSWORD`, `JWT_SECRET_KEY`, `SESSION_SECRET` or `HANGFIRE_PASSWORD` is missing.
- **Migrations run only once**, from `db/migrations` mounted into `docker-entrypoint-initdb.d`, on the first start of an empty `db-data` volume. Later migrations must be applied by hand. That mount also loads the demo seed data (011, 015) — remove it for a real production database.
- `NEXT_PUBLIC_*` values are baked into the frontend at build time, so changing `PUBLIC_API_URL` requires `docker compose build web`, not just a restart.
- Health: `/health` (liveness) and `/health/ready` (also checks the database). Compose gates the `api` service on readiness.
- `/hangfire` is behind basic auth from `Hangfire:DashboardUser` / `DashboardPassword`.
- Uploads live on the `uploads` volume at `/var/lib/gearnear/uploads`; `FileStorage:BaseUrl` must match how browsers reach the API or photo URLs will 404.

---

## Known Gotchas

**Schema ↔ code**

- The database is the source of truth. Both large drift incidents were fixed by changing the code, not the schema. If EF disagrees with a column, check the table before "fixing" the entity.
- `payments.platform_fee_config` is **singular**, and is mapped by two DbContexts (Payments and Booking).
- `payments.payments` uses `stripe_intent_id`, has a NOT NULL `type` with an 8-value CHECK (`PaymentType`), and carries **no** fee columns — fee breakdown lives on `payouts`, where `chk_payouts_net_equals_gross_minus_fee` requires `net = gross - platform_fee` exactly.
- `catalog.item_availability_blocks` is **one row per blocked date** with a `quantity_blocked`, not a date range. Two partial unique indexes allow one manual block plus one row per booking on the same (item, date), so availability must **sum per date** and compare against `items.quantity`. Treating any block as full unavailability under-sells multi-unit listings.
- `booking.bookings` money columns are NOT NULL as of 018. Before that, a nullable column mapped to a non-nullable `decimal` threw `InvalidCastException` on read — the failure mode to expect whenever nullability disagrees.
- Check CHECK constraints before inventing status strings: damage claims are `open|renter_responded|admin_ruling|resolved` (not `pending`), payouts `pending|processing|paid|failed|on_hold` (not `processed`).
- `logistics.driver_locations.position` (PostGIS) is set by a trigger, not EF — write only `lat`/`lng`/`recorded_at`.
- `deliveries.status` allows `unassigned|assigned|in_transit|completed|failed`; `type` only `delivery|pickup`.

**.NET / EF**

- `System.IdentityModel.Tokens.Jwt` and `Microsoft.IdentityModel.JsonWebTokens` both declare `JwtRegisteredClaimNames`. Both are needed here, so a `using` alias binds the name to the modern one.
- JWT carries short `role` and `name` claims because `ClaimTypes.Role` serialises under a long URI key the SPA cannot read. `SelectPrimaryRole` picks the highest-privilege role. Changing claims **requires an API restart** and re-login.
- Declare a relationship for any FK you insert across in the same `SaveChanges`, or EF batches the inserts in arbitrary order and trips the constraint.
- Never name an attribute-route parameter `{action}` (or `{controller}`/`{area}`) — reserved MVC tokens, and routing silently 404s. The driver advance endpoint uses `{op}`.
- A correlated `GroupBy` inside `Where` **does** translate on Npgsql — the browse availability filter relies on it.

**Frontend**

- `<input type="time">` produces `"HH:mm"`, but `TimeOnly` only parses `"HH:mm:ss"`. Normalise at the API-client boundary.
- `ky` throws on non-2xx **before** the body is read, so the API's `ApiResponse.error` is lost behind a generic "Request failed" unless the error body is read explicitly.
- Tailwind v4 ignores `tailwind.config.ts` for custom colours.
- `next/image` needs external hostnames whitelisted in `next.config.ts`.
- Frontend types were repeatedly invented rather than matched to the API (payouts and slots both shipped against shapes the backend never returned, and neither was noticed because the endpoints returned hardcoded empties). Check the DTO before trusting an interface in `lib/api/`.

**Serving files**

- `LocalFileStorage` writes under `FileStorage:BasePath` and advertises `FileStorage:BaseUrl`. The API serves that directory itself via a static-file provider whose request path is derived from `BaseUrl`, so the two cannot drift; the directory is created at startup.

**Admin**

- `admin` cannot be self-registered, by design — the account above was created directly in the database.
- **Account suspension is `identity.users.suspended_at`, not `email_verified_at`.** Login checks only the
  former. An earlier version of the admin console wrote the latter, so disabling a user did nothing and
  the user list showed every self-registered account as "Disabled" while it signed in fine.
- Every admin mutation writes an `admin.audit_log` entry. Entries are **staged, not saved separately**,
  so they commit with the action and cannot survive a rollback. A new admin action that does not stage
  one is a bug.
- `audit_log.ip_address` is `inet`, so the property is `IPAddress` — a `string` there fails the insert
  with 42804 **even when null**, because EF still writes the column.

**Verification**

- A green build and a clean `tsc` prove very little here. Every serious bug this codebase has produced — broken login, unreadable bookings, 400s on save, blank payout rows — compiled perfectly. Run the API and exercise the endpoint, or drive the page in a browser.
