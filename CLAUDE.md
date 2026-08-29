# GearNear — AI Context

GearNear is a traveler equipment rental platform. Business travellers reserve gear (monitors, standing desks, strollers, car seats) online and have it delivered to their hotel before arrival.

**Launch target: 15 July 2026**

---

## Stack

| Layer | Tech |
|-------|------|
| Database | PostgreSQL 18 + PostGIS, pg_trgm, pgcrypto — local DB `gearnear` |
| API | .NET 8 Web API — modular monolith, 8 C# module assemblies |
| Frontend | Next.js 14 App Router + Tailwind v4 + shadcn/ui + Framer Motion |
| Auth | iron-session v8 (httpOnly cookie), HS256 JWT from API |
| Payments | Stripe PaymentElement + Connect |
| State | TanStack Query v5 (server), Zustand persisted (cart) |
| Jobs | Hangfire.PostgreSql |

---

## Project Layout

```
C:\GearNear\
├── db\migrations\          # 000–014 SQL migration files
├── src\                    # .NET 8 solution
│   ├── GearNear.Api\       # ASP.NET Core host — port 5045 (http)
│   ├── GearNear.Shared\    # ApiResponse<T>, PagedResult<T>, IEventBus, IFileStorage
│   ├── GearNear.Identity\  # Users, JWT, refresh tokens, supplier/driver profiles
│   ├── GearNear.Catalog\   # Cities, categories, items, photos, supplier service
│   ├── GearNear.Booking\   # Booking state machine, holds, availability blocks
│   ├── GearNear.Payments\  # Stripe PaymentIntent, webhooks, payouts, promos
│   ├── GearNear.Logistics\ # Deliveries, driver location, delivery slots
│   ├── GearNear.Notifications\ # Notification queue + stub sender
│   ├── GearNear.Reviews\   # Reviews, supplier responses
│   └── GearNear.Admin\     # Disputes, feature flags (stub)
└── web\                    # Next.js 14 app — port 3000
    └── src\
        ├── app\            # App Router pages
        ├── components\     # UI components (nav, landing, browse, supplier)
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
dotnet run
# Listens on http://localhost:5045
# Swagger: http://localhost:5045/swagger
```

**Frontend**:
```powershell
cd C:\GearNear\web
npm run dev
# http://localhost:3000
```

**Database** (PostgreSQL 18, local):
- Host: `localhost:5432`
- DB: `gearnear`
- User: `postgres`
- Password: in `C:\Users\niros\AppData\Roaming\Microsoft\UserSecrets\gearnear-api-dev\secrets.json`
  - Key: `ConnectionStrings:Default`

---

## DB Conventions

- **TEXT + CHECK** constraints instead of PG ENUMs (non-locking migrations)
- **NUMERIC(10,2)** for money, **TIMESTAMPTZ** everywhere (UTC), **UUID PKs** via `gen_random_uuid()`
- **9 schemas**: `identity`, `catalog`, `booking`, `payments`, `logistics`, `notifications`, `reviews`, `messaging`, `admin`
- EF Core uses `UseSnakeCaseNamingConvention()` — all C# PascalCase properties map to snake_case columns automatically. Explicit `HasColumnName` overrides are only needed for non-obvious mappings.
- `supplier_profiles.id` is the profile PK (UUID). `supplier_profiles.user_id` is the FK to `identity.users.id`. Items, bookings, and payouts all FK to `supplier_profiles.id`, NOT `user_id`. Always resolve profile id from user id before querying those tables.

---

## Key Architectural Facts

- **4 roles**: `renter`, `supplier`, `driver`, `admin`
- Route protection in `middleware.ts`: `/supplier/*` → supplier/admin only; `/driver/*` → driver/admin only; `/admin/*` → admin only
- All API responses wrapped: `ApiResponse<T> { success, data, error }`
- Paged responses: `PagedResult<T> { items, totalCount, page, pageSize, totalPages, hasNextPage }`
- API client: `createApiClient(accessToken?)` in `lib/api/client.ts` — prefix URL is `NEXT_PUBLIC_API_URL/api/v1`
- Tailwind v4: uses `@theme {}` block in `globals.css`, NOT `tailwind.config.ts` (ignored by v4)
- Primary color: teal (`--color-primary-*`), Accent: amber (`--color-accent-*`)
- Fonts: Inter (body), Plus Jakarta Sans (display/headings), JetBrains Mono (mono)

---

## Pages Built

| Route | Status |
|-------|--------|
| `/` | Landing page (hero, categories, how-it-works, cities, stats, footer) |
| `/sign-in` | Split-panel auth with Framer Motion |
| `/sign-up` | 2-step animated (role select → account details) |
| `/browse` | Item grid with filters (city, category, max rate) |
| `/items/[id]` | Photo gallery, specs, sticky booking panel |
| `/(renter)/checkout` | 3-step: review → Stripe PaymentElement → confirmation |
| `/(renter)/dashboard` | Renter stats + bookings list |
| `/supplier/dashboard` | Supplier stats + recent bookings + quick actions |
| `/supplier/listings` | Manage items + inline create form |
| `/supplier/bookings` | Booking list with Accept/Decline for pending |
| `/supplier/slots` | Weekly delivery calendar (read-only; write stubbed) |
| `/supplier/payouts` | Earnings summary + payout history (Stripe stubbed) |
| `/driver/deliveries` | Delivery/pickup queue: Available/Assigned/In-transit/Completed tabs, claim → start → mark delivered / report issue |
| `/driver/location` | Live location sharing (browser Geolocation → throttled pings to API) |

---

## API Endpoints Built

| Module | Endpoints |
|--------|-----------|
| Auth | POST /auth/register, /auth/login, /auth/refresh, GET /auth/me |
| Catalog | GET /cities, /categories, /items, /items/{id}, /items/{id}/availability |
| Supplier | GET /supplier/stats, /supplier/listings, /supplier/bookings; POST /supplier/listings, /supplier/bookings/{id}/confirm, /supplier/bookings/{id}/decline; PATCH /supplier/listings/{id}/active |
| Booking | POST /bookings/draft, /bookings/{id}/confirm, /bookings/{id}/cancel; GET /bookings/{id}, /bookings/renter/{userId} |
| Payments | POST /payments/intent, /payments/webhook; GET /payments/promo |
| Logistics | POST /logistics/deliveries, /logistics/driver/location; PUT /logistics/deliveries/status; GET /logistics/deliveries/booking/{id}, /logistics/driver/{id}/location, /logistics/slots/{supplierId} |
| Driver | GET /driver/stats, /driver/deliveries?status=, /driver/deliveries/{id}; POST /driver/deliveries/{id}/{claim\|start\|complete\|fail}, /driver/location — resolves driver_profile from JWT |
| Notifications | GET /notifications; POST /notifications/queue |
| Reviews | POST /reviews; GET /reviews/{entityType}/{entityId} |

---

## Seeded Test Data

| Account | Email | Password | Role |
|---------|-------|----------|------|
| Test Supplier | supplier@test.com | (bcrypt placeholder — use register flow) | supplier |
| Test Driver | driver@test.com | DriverPass123! | driver |
| Test Renter | renter@test.com | RenterPass123! | renter |

- Supplier profile id: `11111111-1111-0000-0000-000000000001`
- Supplier user id: `11111111-0000-0000-0000-000000000001`
- Driver profile id: `22222222-1111-0000-0000-000000000001` (owned by the test supplier)
- 11 catalog items seeded (monitors, keyboards, docks, standing desks, baby gear)
- Item photos use Unsplash URLs — `images.unsplash.com` is whitelisted in `next.config.ts`
- **Migration 015 (`015_seed_driver.sql`) is applied.** It seeds the driver + renter accounts (real bcrypt via pgcrypto), 5 bookings from the renter to the test supplier with real catalog line items, and 5 deliveries covering every driver-queue status (in_transit / assigned×2 / completed / unassigned pickup). Idempotent (fixed UUIDs + ON CONFLICT). To reset the demo after clicking through: `DELETE FROM logistics.deliveries WHERE id::text LIKE 'dddddddd-%';` then re-run 015.
- Apply migrations with psql: `& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -h localhost -U postgres -d gearnear -f db\migrations\NNN.sql` (password in user-secrets). There is no automatic migration runner.

---

## Remaining for Launch (by 15 July)

- [x] Driver portal (`/driver/deliveries`, `/driver/location`) — done + verified live end-to-end 2 Jul (migration 015 applied; login → claim → start → complete → fail all tested via API)
- [ ] Admin dashboard (`/admin/users`, `/admin/disputes`, `/admin/flags`)
- [ ] Stripe test keys wired up (user-secrets) + end-to-end checkout smoke test
- [ ] Supplier listing photo upload (currently no upload UI)
- [ ] Deployment: Dockerfile + docker-compose for self-hosted VM
- [ ] Environment config: production `appsettings.Production.json` + Next.js `.env.production`

---

## Known Gotchas

- `item_photos` table has no `is_primary` column by default — added via `ALTER TABLE catalog.item_photos ADD COLUMN is_primary BOOLEAN NOT NULL DEFAULT FALSE`. If setting up fresh, run that migration.
- EF Core + PostgreSQL: without `UseSnakeCaseNamingConvention()`, EF quotes identifiers as `"Id"` (uppercase) which PostgreSQL rejects. All 8 module DbContexts call `.UseSnakeCaseNamingConvention()` in their `AddDbContext` registration.
- Booking `supplier_id` FK points to `identity.supplier_profiles.id`, NOT `identity.users.id`. Always do a profile lookup before querying bookings by supplier.
- Tailwind v4 does NOT read `tailwind.config.ts` for custom colors — they must be in the `@theme {}` block in `globals.css`.
- Next.js `next/image` requires external hostnames to be whitelisted in `next.config.ts` under `images.remotePatterns`.
- **Logistics EF layer was reconciled with the real DB schema (2 Jul).** The `Delivery` entity had drifted (`delivery_type`/`scheduled_at`/`delivered_at`/`notes`) from the actual columns (`type`/`scheduled_date`+windows/`completed_at`/`driver_notes`); `DriverLocation` mapped a non-existent `accuracy_meters`; `DeliverySlotTemplate` mapped a non-existent `created_at`. All now rely on `UseSnakeCaseNamingConvention()` matching the schema — do not re-add explicit `HasColumnName` overrides that fight the real columns.
- **JWT now carries short `role` + `name` claims (2 Jul).** `ClaimTypes.Role` serialises under a long URI key the SPA can't read, so `/api/auth/login` was defaulting every account to `renter` and no non-renter portal was reachable. `IdentityService.SelectPrimaryRole` picks the highest-privilege role (admin > supplier > driver > renter). **Requires an API restart**; existing logged-in sessions must sign in again.
- `deliveries.status` CHECK allows only `unassigned|assigned|in_transit|completed|failed`; `type` only `delivery|pickup`. The driver flow transitions unassigned →(claim)→ assigned →(start)→ in_transit →(complete)→ completed, or → failed.
- `logistics.driver_locations.position` (PostGIS geography) is set by a DB trigger, not by EF — the entity only writes `lat`/`lng`/`recorded_at`.
- **Login was fully broken by schema drift (fixed 2 Jul):** `IdentityDbContext` mapped `UserRoleAssignment.AssignedAt` → `assigned_at`, but the real column is `granted_at`. Every login threw `42703: column assigned_at does not exist`, so no portal was reachable. Now maps `granted_at`.
- **`SupplierService` raw SQL used wrong column names (fixed 2 Jul):** `booking_ref` → `reference`, `total_amount` → `total_rental_amount`. (The supplier UI's status vocabulary — `pending_confirmation` etc. — still doesn't match the DB CHECK values like `pending_payment`/`delivered`; the pending-count filter is a no-op until reconciled. Separate follow-up.)
- **Never name an attribute-route parameter `{action}`** (also `{controller}`, `{area}`): they're reserved MVC route tokens and routing silently 404s ("POST requests are not supported"). The driver advance endpoint uses `{op}`.
- The whole stack has been column-verified against the live `gearnear` DB for the driver flow. Other modules (Payments/Booking/Reviews) may still carry untested EF↔schema drift like the bugs above — verify against the DB before trusting them.
