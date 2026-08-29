# GearNear — Frontend Architecture

**Document version**: 1.0  
**Date**: 2026-06-26  
**Stack**: Next.js 14+ (App Router) · TypeScript · .NET 8 Web API

---

## Table of Contents

1. [Tech Stack Decisions](#1-tech-stack-decisions)
2. [Project Structure](#2-project-structure)
3. [Route Map — All Pages for All Roles](#3-route-map)
4. [Auth Flow Design](#4-auth-flow-design)
5. [API Client Design](#5-api-client-design)
6. [Key UI Flows in Detail](#6-key-ui-flows-in-detail)
7. [Component Library](#7-component-library)
8. [PWA Configuration](#8-pwa-configuration)
9. [Environment Config](#9-environment-config)
10. [Phase 2 Readiness](#10-phase-2-readiness)

---

## 1. Tech Stack Decisions

### UI Component Library — shadcn/ui + Tailwind CSS

**Decision**: shadcn/ui with Tailwind CSS v3.

**Rationale**: GearNear is a consumer marketplace with a travel/outdoor feel — it needs a clean, modern aesthetic closer to Airbnb or Outdoorsy than an enterprise SaaS tool. shadcn/ui is the right call here because:

- Components are copy-owned, not black-boxed in node_modules. You can adjust the `ItemCard` hover animation or the `BookingStatusBadge` color scheme without fighting a library's override system.
- Tailwind utility classes compose naturally with the travel-marketplace visual language: full-bleed hero images, card grids, sticky booking sidebars.
- shadcn/ui is built on Radix UI primitives, which gives you unstyled, accessible headless components (Dialog, Popover, Select, Command palette) that are WCAG-compliant out of the box.
- MUI and Chakra both impose a design system you'd spend weeks fighting to make feel like GearNear rather than Google Material or a generic SaaS dashboard. Radix + Tailwind let the brand breathe.

**Additional**: `tailwind-merge` + `class-variance-authority` (both are shadcn/ui dependencies) for safe class composition.

---

### State Management — TanStack Query (server state) + Zustand (client state)

**Decision**: Split the problem in two. These are different problems — do not conflate them.

| Concern | Library | Why |
|---|---|---|
| Server data (items, bookings, user profile) | TanStack Query v5 | Caching, background refetch, optimistic updates, stale-while-revalidate — this is exactly what it is built for |
| UI-local client state (cart, map viewport, active filters, auth session in memory) | Zustand | Minimal boilerplate, no Provider wrapping needed, works cleanly alongside TanStack Query |
| Form state | React Hook Form | See below |

**What not to use**: Redux is massively over-engineered for a marketplace of this size. Context-only for server data causes prop-drilling and re-render storms. Jotai is excellent but Zustand has a marginally better DevEx for the slice pattern used in multi-role apps.

---

### Forms — React Hook Form + Zod

**Decision**: React Hook Form v7 + Zod v3.

**Rationale**:
- React Hook Form uses uncontrolled inputs — zero re-renders per keystroke. Critical for the Supplier listing form (20+ fields, photo upload, JSONB spec editor).
- Zod schemas serve double duty: runtime validation AND TypeScript type inference. Define `CreateItemSchema` once; derive `CreateItemRequest` type from it. This keeps the DTO types in sync with validation.
- `@hookform/resolvers/zod` is the standard bridge — one line of wiring.

---

### HTTP Client — TanStack Query + native fetch (no Axios)

**Decision**: TanStack Query's `queryFn` calling native `fetch`. No Axios.

**Rationale**:
- Next.js 14 App Router extends the native `fetch` with built-in caching/revalidation directives (`next: { revalidate: 60 }`). Axios bypasses this entirely.
- A thin typed API client layer (see Section 5) handles auth headers, base URL, and error parsing — you do not need Axios's interceptor machinery when you control the wrapper.
- Bundle size: Axios adds ~14 KB gzipped for functionality you are reimplementing anyway.

---

### Auth — Custom JWT handling with iron-session

**Decision**: `iron-session` for encrypted httpOnly session cookies + custom middleware for route protection.

**Rationale**:
- `next-auth` v4/v5 is excellent for OAuth/social login but adds significant complexity (database adapters, session strategies, provider config) for a straightforward JWT-from-.NET-API setup. GearNear's backend issues its own JWTs — you do not need a third-party auth server abstraction layer.
- `iron-session` stores the access token + refresh token in an encrypted, signed, httpOnly cookie (AES-GCM). The cookie is not readable by JavaScript — XSS cannot steal the token.
- Next.js `middleware.ts` intercepts every request and handles: route protection by role, silent token refresh before expiry (proactive refresh at 12 min of the 15 min window), and redirect-to-login for unauthenticated requests.

See Section 4 for the full flow.

---

### Maps — Leaflet + react-leaflet

**Decision**: Leaflet v1 + react-leaflet v4 with OpenStreetMap tiles.

**Rationale**:
- Driver location tracking does not require Mapbox's vector tiles or Google Maps' Places API — those are paid services with pricing traps. OpenStreetMap + Leaflet covers route display and real-time marker updates at zero ongoing cost.
- react-leaflet integrates cleanly with Next.js via a dynamic import (`next/dynamic` with `ssr: false`) to avoid the `window is not defined` SSR error.
- If Phase 2 business requirements demand turn-by-turn navigation or Places Autocomplete, Mapbox GL JS can be swapped in to the `<DeliveryMap>` component with a one-file change.

---

### Stripe — @stripe/stripe-js + @stripe/react-stripe-js

**Decision**: Standard Stripe stack.

- `@stripe/stripe-js` — loads Stripe.js from `js.stripe.com` (PCI DSS requirement — must not be bundled).
- `@stripe/react-stripe-js` — provides `<Elements>`, `<PaymentElement>`, `useStripe`, `useElements`.
- Payment Intent is created server-side (Next.js Route Handler calls the .NET Payments API). The `clientSecret` is returned to the browser and passed to `<Elements>`. Card data never touches your server.

---

### PWA — @ducanh2912/next-pwa

**Decision**: `@ducanh2912/next-pwa` over the legacy `next-pwa`.

**Rationale**: `next-pwa` is no longer actively maintained. `@ducanh2912/next-pwa` is its actively maintained fork with proper Next.js 14 App Router support, workbox v7, and TypeScript types. See Section 8 for caching strategy.

---

### Date Picker — react-day-picker + date-fns

**Decision**: `react-day-picker` v8 (used by shadcn/ui's `<Calendar>` component) + `date-fns` for date arithmetic.

**Rationale**: shadcn/ui ships a `<DateRangePicker>` built on `react-day-picker`. Using it gives visual consistency for free. `date-fns` is tree-shakeable and already included as a transitive dependency; no need for `moment.js` or `dayjs`.

---

### Image Upload — Uploadthing (Phase 1) / Azure Blob Storage (Phase 2)

**Decision**: `uploadthing` for Phase 1 (self-hosted on the same VM), swap to Azure Blob Storage SAS upload in Phase 2.

**Rationale**: Uploadthing provides a typed, React-hooked file upload component (`<UploadDropzone>`, `<UploadButton>`) with a Route Handler backend — zero S3/Azure config needed for Phase 1. The `<PhotoUploader>` component wraps the Uploadthing primitives; in Phase 2 you swap the upload endpoint URL only. The component's interface does not change.

---

## 2. Project Structure

```
C:\GearNear\web\
├── app/                          # Next.js App Router
│   ├── (public)/                 # Route group: no auth required
│   │   ├── page.tsx              # / — Home / landing
│   │   ├── browse/
│   │   │   └── page.tsx          # /browse — search results
│   │   ├── items/
│   │   │   └── [id]/
│   │   │       └── page.tsx      # /items/[id] — item detail
│   │   ├── how-it-works/
│   │   │   └── page.tsx
│   │   └── pricing/
│   │       └── page.tsx
│   ├── (auth)/                   # Route group: auth pages (no shell)
│   │   ├── sign-in/
│   │   │   └── page.tsx
│   │   └── sign-up/
│   │       └── page.tsx
│   ├── (renter)/                 # Route group: renter role required
│   │   ├── layout.tsx            # Renter shell (nav, sidebar)
│   │   ├── dashboard/
│   │   │   └── page.tsx
│   │   ├── bookings/
│   │   │   ├── page.tsx          # Booking list
│   │   │   ├── [id]/
│   │   │   │   └── page.tsx      # Booking detail
│   │   │   └── [id]/track/
│   │   │       └── page.tsx      # Active booking / delivery tracking
│   │   ├── checkout/
│   │   │   ├── page.tsx          # Cart → checkout
│   │   │   └── confirmation/
│   │   │       └── page.tsx      # Post-payment confirmation
│   │   ├── reviews/
│   │   │   └── [bookingId]/
│   │   │       └── page.tsx      # Submit review
│   │   └── settings/
│   │       └── page.tsx
│   ├── (supplier)/               # Route group: supplier role required
│   │   ├── layout.tsx
│   │   ├── dashboard/
│   │   │   └── page.tsx
│   │   ├── listings/
│   │   │   ├── page.tsx          # My listings
│   │   │   ├── new/
│   │   │   │   └── page.tsx      # Add item
│   │   │   └── [id]/
│   │   │       └── edit/
│   │   │           └── page.tsx  # Edit item
│   │   ├── bookings/
│   │   │   ├── page.tsx          # Booking management
│   │   │   └── [id]/
│   │   │       └── page.tsx      # Booking detail (accept/decline)
│   │   ├── deliveries/
│   │   │   └── page.tsx          # Delivery slots management
│   │   └── payouts/
│   │       └── page.tsx
│   ├── (driver)/                 # Route group: driver role required
│   │   ├── layout.tsx
│   │   ├── deliveries/
│   │   │   ├── page.tsx          # Active deliveries list
│   │   │   └── [id]/
│   │   │       └── page.tsx      # Delivery detail + status update
│   │   └── tracking/
│   │       └── page.tsx          # Live GPS sharing
│   ├── (admin)/                  # Route group: admin role required
│   │   ├── layout.tsx
│   │   ├── dashboard/
│   │   │   └── page.tsx
│   │   ├── users/
│   │   │   ├── page.tsx
│   │   │   └── [id]/
│   │   │       └── page.tsx
│   │   ├── bookings/
│   │   │   └── page.tsx
│   │   ├── disputes/
│   │   │   └── page.tsx
│   │   ├── feature-flags/
│   │   │   └── page.tsx
│   │   └── config/
│   │       └── page.tsx
│   ├── api/                      # Next.js Route Handlers (server-side only)
│   │   ├── auth/
│   │   │   ├── login/route.ts    # POST /api/auth/login
│   │   │   ├── logout/route.ts   # POST /api/auth/logout
│   │   │   └── refresh/route.ts  # POST /api/auth/refresh
│   │   ├── upload/
│   │   │   └── route.ts          # Uploadthing file upload endpoint
│   │   └── payments/
│   │       └── intent/route.ts   # POST — create Stripe PaymentIntent
│   ├── layout.tsx                # Root layout (Providers, fonts, metadata)
│   ├── error.tsx                 # Root error boundary
│   ├── not-found.tsx
│   └── globals.css               # Tailwind base + CSS variables
│
├── components/                   # Shared UI components
│   ├── ui/                       # shadcn/ui generated components (Button, Card, etc.)
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── dialog.tsx
│   │   ├── input.tsx
│   │   ├── select.tsx
│   │   ├── badge.tsx
│   │   ├── calendar.tsx
│   │   ├── popover.tsx
│   │   ├── table.tsx
│   │   ├── toast.tsx
│   │   └── ...                   # (all shadcn/ui primitives)
│   ├── catalog/
│   │   ├── ItemCard.tsx
│   │   ├── ItemGrid.tsx
│   │   ├── ItemImageGallery.tsx
│   │   ├── CategoryFilter.tsx
│   │   └── AvailabilityCalendar.tsx
│   ├── booking/
│   │   ├── BookingStatusBadge.tsx
│   │   ├── BookingCard.tsx
│   │   ├── BookingSummary.tsx
│   │   └── BookingTimeline.tsx
│   ├── checkout/
│   │   ├── CartDrawer.tsx
│   │   ├── CartItem.tsx
│   │   ├── StripePaymentForm.tsx
│   │   └── OrderSummary.tsx
│   ├── maps/
│   │   ├── DeliveryMap.tsx       # react-leaflet, dynamic import
│   │   └── DriverMarker.tsx
│   ├── reviews/
│   │   ├── StarRating.tsx
│   │   ├── ReviewCard.tsx
│   │   └── ReviewForm.tsx
│   ├── shared/
│   │   ├── DateRangePicker.tsx
│   │   ├── PhotoUploader.tsx
│   │   ├── CitySearchCombobox.tsx
│   │   ├── PageHeader.tsx
│   │   ├── EmptyState.tsx
│   │   ├── ErrorBoundary.tsx
│   │   ├── LoadingSpinner.tsx
│   │   └── ConfirmDialog.tsx
│   ├── layout/
│   │   ├── Navbar.tsx
│   │   ├── Footer.tsx
│   │   ├── Sidebar.tsx
│   │   ├── MobileNav.tsx
│   │   └── Providers.tsx         # TanStack Query + Toaster + iron-session hydration
│   └── supplier/
│       ├── ListingForm.tsx
│       ├── SpecsEditor.tsx       # JSONB key-value editor
│       ├── PricingForm.tsx
│       ├── AvailabilityBlocker.tsx
│       └── DeliverySlotPicker.tsx
│
├── lib/                          # Non-component logic
│   ├── api/
│   │   ├── client.ts             # Typed API client (fetch wrapper, auth headers, retry)
│   │   ├── endpoints.ts          # All endpoint URL constants
│   │   └── errors.ts             # ApiError class, error parsing
│   ├── auth/
│   │   ├── session.ts            # iron-session config + getSession helper
│   │   ├── tokens.ts             # JWT decode (no verify — server owns that), expiry check
│   │   └── actions.ts            # Server Actions for login/logout/refresh
│   ├── stripe/
│   │   └── client.ts             # loadStripe singleton
│   ├── upload/
│   │   └── uploadthing.ts        # Uploadthing router + helpers
│   ├── maps/
│   │   └── leaflet.ts            # Leaflet icon factory, tile config
│   └── utils/
│       ├── cn.ts                 # clsx + tailwind-merge utility
│       ├── format.ts             # Currency, date, distance formatters
│       └── constants.ts          # App-wide constants (categories, statuses, etc.)
│
├── hooks/                        # Custom React hooks
│   ├── useGeolocation.ts         # Browser GPS for city detection
│   ├── useDriverLocation.ts      # Polling/SSE for driver lat/lng
│   ├── useCart.ts                # Cart state from Zustand
│   ├── useCurrentUser.ts         # Auth session from Zustand
│   ├── useInfiniteItems.ts       # TanStack Query infinite scroll for browse
│   ├── useBooking.ts             # TanStack Query for single booking
│   ├── useNotifications.ts       # SSE or polling for real-time notifications
│   └── useMediaQuery.ts          # Responsive breakpoint detection
│
├── stores/                       # Zustand stores
│   ├── auth.store.ts             # currentUser, role, isAuthenticated
│   ├── cart.store.ts             # cartItems[], addItem, removeItem, clear
│   └── search.store.ts           # city, category, dateRange, filters
│
├── types/                        # TypeScript types (mirrors .NET DTOs)
│   ├── auth.ts                   # LoginRequest, LoginResponse, TokenPayload
│   ├── catalog.ts                # Item, ItemSummary, Category, CreateItemRequest
│   ├── booking.ts                # Booking, BookingStatus, CreateBookingRequest
│   ├── payments.ts               # PaymentIntent, PaymentMethod, Payout
│   ├── logistics.ts              # Delivery, DeliveryStatus, DriverLocation
│   ├── notifications.ts          # Notification, NotificationType
│   ├── reviews.ts                # Review, CreateReviewRequest
│   ├── identity.ts               # User, UserRole, UserProfile
│   └── api.ts                    # ApiResponse<T>, PaginatedResponse<T>, ApiError
│
├── public/
│   ├── manifest.json             # PWA manifest
│   ├── sw.js                     # Service worker (generated by next-pwa)
│   ├── icons/                    # PWA icons (192x192, 512x512, maskable)
│   │   ├── icon-192.png
│   │   ├── icon-512.png
│   │   └── icon-maskable-512.png
│   ├── images/
│   │   ├── hero-bg.jpg
│   │   └── categories/           # Category tile images
│   └── offline.html              # Offline fallback page
│
├── middleware.ts                 # JWT validation, role-based route protection, refresh
├── next.config.js                # PWA plugin, image domains, env
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

---

## 3. Route Map

### Public (unauthenticated)

| Route | Component | Description |
|---|---|---|
| `/` | `(public)/page.tsx` | Hero, city search, featured categories, how it works teaser, social proof |
| `/sign-in` | `(auth)/sign-in/page.tsx` | Email + password form, "Forgot password" link |
| `/sign-up` | `(auth)/sign-up/page.tsx` | Role picker (Renter / Supplier), then name/email/password |
| `/browse` | `(public)/browse/page.tsx` | City + category + date range filters, item grid, infinite scroll |
| `/items/[id]` | `(public)/items/[id]/page.tsx` | Photos, specs, pricing, availability calendar, Add to Cart CTA |
| `/how-it-works` | `(public)/how-it-works/page.tsx` | Step-by-step explainer, FAQ |
| `/pricing` | `(public)/pricing/page.tsx` | Supplier fee structure, renter service fee, payout schedule |

### Renter

| Route | Description |
|---|---|
| `/dashboard` | Upcoming bookings (next 3), quick re-book, account health |
| `/bookings` | Paginated list: active, upcoming, past, cancelled |
| `/bookings/[id]` | Booking detail: items, dates, supplier contact, status timeline |
| `/bookings/[id]/track` | Live delivery map with driver marker, ETA, status steps |
| `/checkout` | Cart review → delivery address → Stripe PaymentElement |
| `/checkout/confirmation` | Booking confirmed, summary, "Track delivery" CTA |
| `/reviews/[bookingId]` | Star rating + text review for item and driver |
| `/settings` | Profile info, notification preferences, saved addresses, payment methods |

### Supplier

| Route | Description |
|---|---|
| `/dashboard` (supplier) | Pending requests count, today's deliveries, this-month revenue, recent reviews |
| `/listings` | Item grid: active, draft, paused listings. Quick toggle active/paused |
| `/listings/new` | Multi-step listing creation form (see Section 6) |
| `/listings/[id]/edit` | Same form pre-populated, plus availability blocker calendar |
| `/bookings` (supplier) | Tabs: Pending Requests / Upcoming / Active / Completed. Filter by status |
| `/bookings/[id]` (supplier) | Accept / Decline buttons, schedule delivery slot picker, renter contact |
| `/deliveries` | Calendar view of delivery slots, assign driver, view slot details |
| `/payouts` | Payout history table, pending balance, Stripe Connect onboarding CTA |

### Driver

| Route | Description |
|---|---|
| `/deliveries` (driver) | Today's assigned deliveries ordered by time window |
| `/deliveries/[id]` | Pickup/dropoff addresses, item list, status update buttons (Picked Up / Delivered / Failed) |
| `/tracking` | GPS location sharing toggle — activates `navigator.geolocation.watchPosition`, POSTs to API every 15 s |

### Admin

| Route | Description |
|---|---|
| `/dashboard` (admin) | GMV, active bookings, new signups, dispute count — 24h/7d/30d toggle |
| `/users` | Searchable/filterable user table |
| `/users/[id]` | User profile, booking history, suspend / verify / role change actions |
| `/bookings` (admin) | All bookings across all tenants, filter by status/date/city |
| `/disputes` | Open disputes: see evidence, renter and supplier message, resolve with refund or charge |
| `/feature-flags` | Toggle named feature flags (stored in .NET config/DB), scoped to role or userId |
| `/config` | Platform settings: service fee %, cancellation policy, supported cities |

---

## 4. Auth Flow Design

### Token Storage

Access tokens and refresh tokens are stored exclusively in **encrypted httpOnly cookies** via `iron-session`. They are never written to `localStorage` or exposed to `window`. JavaScript cannot read them — XSS cannot steal them.

```
Cookie: gn_session (httpOnly, Secure, SameSite=Lax, encrypted with iron-session)
  ├── accessToken: "eyJ..."        // JWT, 15 min TTL
  ├── refreshToken: "eyJ..."       // Opaque/JWT, 30 day TTL
  ├── role: "renter"               // Cached to avoid decoding on every request
  └── userId: "uuid-..."
```

### Login Flow

```
1. User submits /sign-in form
2. Server Action (lib/auth/actions.ts) POSTs credentials to .NET /api/v1/identity/login
3. .NET returns { accessToken, refreshToken, user }
4. Server Action writes iron-session cookie (server-side — cookie never visible to browser JS)
5. redirect() to /dashboard
```

### Middleware — Route Protection + Proactive Refresh

`middleware.ts` runs on every request (edge runtime). Logic:

```typescript
// middleware.ts (pseudocode)
export async function middleware(req: NextRequest) {
  const session = await getIronSession(req, res, sessionOptions);

  // 1. No session → redirect unauthenticated routes to /sign-in
  if (!session.accessToken && isProtectedRoute(req.pathname)) {
    return NextResponse.redirect(new URL('/sign-in', req.url));
  }

  // 2. Token expiring within 3 minutes → proactive refresh
  const payload = decodeJwt(session.accessToken);
  const expiresInSeconds = payload.exp - Math.floor(Date.now() / 1000);
  if (expiresInSeconds < 180) {
    const refreshed = await refreshTokens(session.refreshToken);
    if (refreshed) {
      session.accessToken = refreshed.accessToken;
      session.refreshToken = refreshed.refreshToken;
      await session.save();
    } else {
      // Refresh token expired — clear session, redirect to sign-in
      session.destroy();
      return NextResponse.redirect(new URL('/sign-in', req.url));
    }
  }

  // 3. Role-based protection
  if (isSupplierRoute(req.pathname) && session.role !== 'supplier') {
    return NextResponse.redirect(new URL('/dashboard', req.url));
  }
  // ... same for driver, admin

  return NextResponse.next();
}
```

### Role-Based Route Mapping

```typescript
const ROLE_ROUTE_PREFIXES: Record<string, string[]> = {
  renter:   ['/dashboard', '/bookings', '/checkout', '/reviews', '/settings'],
  supplier: ['/listings', '/deliveries', '/payouts'],
  driver:   ['/deliveries', '/tracking'],
  admin:    ['/users', '/config', '/feature-flags', '/disputes'],
};
```

Note: `/dashboard` resolves to different content per role via the App Router layout tree (each route group has its own `layout.tsx` + `page.tsx`). The middleware redirects by role prefix — a supplier hitting `/dashboard` lands in the supplier route group, not the renter one.

### 401 Handling in the API Client

When the API returns `401` (token expired and middleware did not catch it — race condition), the API client in `lib/api/client.ts` calls the `POST /api/auth/refresh` Route Handler, which repeats the iron-session refresh, then retries the original request once. If the second attempt also returns `401`, the client dispatches a Zustand `clearAuth()` action and throws a `SessionExpiredError`, caught by the root error boundary which redirects to `/sign-in`.

---

## 5. API Client Design

### Typed Base Client

```typescript
// lib/api/client.ts

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean } = {},
): Promise<T> {
  const session = await getSession(); // iron-session, server components only
  // For client components, token is forwarded by middleware via a request header proxy

  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(session?.accessToken ? { Authorization: `Bearer ${session.accessToken}` } : {}),
      ...options.headers,
    },
  });

  if (res.status === 401) {
    // handled by retry logic in the calling layer (see auth flow)
    throw new ApiError(401, 'UNAUTHORIZED', 'Session expired');
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body.code ?? 'API_ERROR', body.message ?? res.statusText);
  }

  return res.json() as Promise<T>;
}

export const api = {
  get:    <T>(path: string, opts?: RequestInit) => apiFetch<T>(path, { method: 'GET', ...opts }),
  post:   <T>(path: string, body: unknown, opts?: RequestInit) =>
            apiFetch<T>(path, { method: 'POST', body: JSON.stringify(body), ...opts }),
  put:    <T>(path: string, body: unknown, opts?: RequestInit) =>
            apiFetch<T>(path, { method: 'PUT', body: JSON.stringify(body), ...opts }),
  delete: <T>(path: string, opts?: RequestInit) => apiFetch<T>(path, { method: 'DELETE', ...opts }),
};
```

### TanStack Query Hooks (client components)

```typescript
// hooks/useInfiniteItems.ts
export function useInfiniteItems(filters: SearchFilters) {
  return useInfiniteQuery({
    queryKey: ['items', filters],
    queryFn: ({ pageParam = 1 }) =>
      api.get<PaginatedResponse<ItemSummary>>(
        `/api/v1/catalog/items?city=${filters.city}&page=${pageParam}&pageSize=24`
      ),
    getNextPageParam: (last) => last.hasNextPage ? last.page + 1 : undefined,
    staleTime: 60_000, // 1 minute — browse results can be slightly stale
  });
}
```

### Response Types

```typescript
// types/api.ts
export interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  hasNextPage: boolean;
}
```

### Endpoint Registry

```typescript
// lib/api/endpoints.ts
export const ENDPOINTS = {
  // Identity
  login:          '/api/v1/identity/login',
  refresh:        '/api/v1/identity/refresh',
  me:             '/api/v1/identity/me',

  // Catalog
  items:          '/api/v1/catalog/items',
  item:           (id: string) => `/api/v1/catalog/items/${id}`,
  myListings:     '/api/v1/catalog/my-listings',

  // Booking
  bookings:       '/api/v1/bookings',
  booking:        (id: string) => `/api/v1/bookings/${id}`,
  acceptBooking:  (id: string) => `/api/v1/bookings/${id}/accept`,
  declineBooking: (id: string) => `/api/v1/bookings/${id}/decline`,

  // Payments
  paymentIntent:  '/api/v1/payments/intent',

  // Logistics
  deliveries:     '/api/v1/logistics/deliveries',
  delivery:       (id: string) => `/api/v1/logistics/deliveries/${id}`,
  driverLocation: (deliveryId: string) => `/api/v1/logistics/deliveries/${deliveryId}/location`,

  // Reviews
  reviews:        '/api/v1/reviews',
} as const;
```

---

## 6. Key UI Flows in Detail

### Flow 1: Renter Booking Flow

```
[Home page]
  └─ <CitySearchCombobox> (Combobox with city autocomplete, or geolocation detect)
  └─ <DateRangePicker> (react-day-picker, min 1 night, max 30 nights)
  └─ <CategoryFilter> (horizontal chip scroll: Monitors, Strollers, Standing Desks, ...)
  └─ "Find gear" → /browse?city=NYC&from=2026-07-01&to=2026-07-05&cat=monitors

[Browse page /browse]
  ├─ Reads URL params → hydrates search.store
  ├─ <ItemGrid> — useInfiniteItems() → TanStack Query infinite scroll
  │    └─ <ItemCard>
  │         ├─ hero image (next/image, sizes responsive)
  │         ├─ item name, category badge
  │         ├─ price/day
  │         └─ <StarRating> (avg + count)
  └─ Sticky sidebar: refine filters (price range, brand, delivery window)

[Item Detail /items/[id]]
  ├─ <ItemImageGallery> — thumbnail strip + full-size Lightbox (Radix Dialog)
  ├─ Item name, specs table, description
  ├─ <AvailabilityCalendar> — disabled dates from supplier's blocked slots
  ├─ Sticky booking sidebar:
  │    ├─ <DateRangePicker> (pre-filled from search.store)
  │    ├─ Calculated total (nights × daily rate + service fee)
  │    └─ "Add to Cart" button → cart.store.addItem() → CartDrawer slides in

[CartDrawer (sheet overlay)]
  ├─ List of <CartItem> components
  ├─ Subtotal + fees breakdown
  └─ "Proceed to Checkout" → /checkout (redirects to /sign-in if unauthenticated)

[Checkout /checkout]
  ├─ Step 1: Delivery address (React Hook Form, Zod)
  ├─ Step 2: Review order (<OrderSummary>)
  └─ Step 3: Payment
       ├─ POST /api/payments/intent (Route Handler → .NET Payments API → Stripe)
       ├─ <Elements stripe={stripePromise} options={{ clientSecret }}>
       │    └─ <PaymentElement> — Stripe-hosted card/Apple Pay/Google Pay UI
       └─ <PayButton> — stripe.confirmPayment() → on success → /checkout/confirmation

[Confirmation /checkout/confirmation]
  ├─ Booking reference number
  ├─ Items summary
  ├─ Expected delivery window
  └─ "Track your delivery" → /bookings/[id]/track
```

### Flow 2: Supplier Listing Creation

```
[/listings/new — Multi-step form]

Step 1 — Basics
  ├─ Item name (Input)
  ├─ Category (Select)
  ├─ Short description (Textarea, 160 char limit)
  └─ Brand / model (Input)

Step 2 — Photos
  └─ <PhotoUploader>
       ├─ <UploadDropzone> (drag and drop, max 8 images, min 1)
       ├─ Reorder via drag (dnd-kit sortable)
       └─ First image = hero; rest = gallery

Step 3 — Specifications
  └─ <SpecsEditor> — key-value list (e.g. "Screen Size: 27 inch", "Weight: 4.5kg")
       ├─ Pre-defined spec keys per category (from constants.ts)
       └─ Free-form "Add custom spec" row

Step 4 — Pricing & Delivery
  ├─ Daily rate (Input, currency mask)
  ├─ Minimum rental period (Select: 1/2/3/7 days)
  ├─ Deposit amount (Input, optional)
  └─ Delivery radius km (Slider)

Step 5 — Availability
  └─ <AvailabilityBlocker>
       ├─ react-day-picker in range-select mode
       ├─ Click to block/unblock dates (supplier maintenance, existing bookings read-only)
       └─ "Always available" toggle

Step 6 — Review & Publish
  ├─ Preview card (<ItemCard> with live data)
  └─ "Save as Draft" / "Publish" buttons

On submit: POST /api/v1/catalog/items with multipart OR POST JSON + separate photo URLs from Uploadthing
```

### Flow 3: Supplier Booking Acceptance

```
[Notification arrives]
  ├─ Push notification (PWA, if permission granted) OR
  └─ In-app notification badge on /bookings tab (useNotifications() polling every 30s)

[/bookings — Pending Requests tab]
  └─ <BookingCard> with "New Request" badge
       ├─ Renter name + rating
       ├─ Items requested
       ├─ Rental dates
       └─ "View Request" CTA

[/bookings/[id] — Booking Detail]
  ├─ Renter details + message (if any)
  ├─ Items list with quantities
  ├─ Requested delivery window
  ├─ Accept / Decline action bar (sticky bottom on mobile)
  │    ├─ "Decline" → confirmation dialog → PUT /api/v1/bookings/[id]/decline
  │    └─ "Accept" → opens DeliverySlotPicker inline
  └─ <DeliverySlotPicker> (shown after "Accept"):
       ├─ Proposed delivery date (within renter's requested window)
       ├─ Time slot select (Morning 8-12 / Afternoon 12-17 / Evening 17-21)
       ├─ Assign driver (Select from available drivers in city)
       └─ "Confirm & Accept" → PUT /api/v1/bookings/[id]/accept + POST /api/v1/logistics/deliveries
            └─ On success: BookingStatusBadge updates to "Confirmed", notification sent to renter
```

---

## 7. Component Library

### Catalog Components

| Component | Props | Notes |
|---|---|---|
| `<ItemCard>` | `item: ItemSummary, showAvailability?: boolean` | Hover zoom on image, skeleton loading state |
| `<ItemGrid>` | `items: ItemSummary[], loading: boolean` | Responsive: 1col mobile, 2col tablet, 3-4col desktop |
| `<ItemImageGallery>` | `images: string[], alt: string` | Thumbnail row + Radix Dialog lightbox |
| `<CategoryFilter>` | `categories: Category[], selected: string, onChange` | Horizontal scroll chips with icons |
| `<AvailabilityCalendar>` | `blockedDates: Date[], onRangeSelect` | react-day-picker, disabled blocked dates |

### Booking Components

| Component | Props | Notes |
|---|---|---|
| `<BookingStatusBadge>` | `status: BookingStatus` | Color-coded: pending=yellow, confirmed=blue, active=green, completed=gray, cancelled=red |
| `<BookingCard>` | `booking: Booking` | Summary card with status badge, dates, item thumbnails |
| `<BookingSummary>` | `items: CartItem[], fees: FeeBreakdown` | Checkout sidebar, itemised total |
| `<BookingTimeline>` | `events: BookingEvent[]` | Vertical stepper: Requested → Confirmed → Picked Up → Delivered |

### Checkout Components

| Component | Props | Notes |
|---|---|---|
| `<CartDrawer>` | `open: boolean, onClose` | Radix Sheet from right, lists CartItems |
| `<CartItem>` | `item: CartItem, onRemove` | Image + name + dates + price, remove button |
| `<StripePaymentForm>` | `clientSecret: string, onSuccess` | Wraps `<Elements>` + `<PaymentElement>` |
| `<OrderSummary>` | `booking: Booking, fees: FeeBreakdown` | Read-only review before payment |

### Map Components

| Component | Props | Notes |
|---|---|---|
| `<DeliveryMap>` | `delivery: Delivery, driverLocation?: LatLng` | Dynamic import (no SSR), OpenStreetMap tiles, pickup + dropoff markers |
| `<DriverMarker>` | `position: LatLng, heading?: number` | Animated marker, rotates to heading direction |

### Review Components

| Component | Props | Notes |
|---|---|---|
| `<StarRating>` | `value: number, max?: 5, interactive?: boolean, onChange?` | Interactive for review form, read-only for display |
| `<ReviewCard>` | `review: Review` | Avatar, stars, date, text, item photo |
| `<ReviewForm>` | `bookingId: string, onSubmit` | Star picker + textarea, React Hook Form + Zod |

### Shared Components

| Component | Props | Notes |
|---|---|---|
| `<DateRangePicker>` | `value: DateRange, onChange, minDate?, maxDate?, disabledDates?` | shadcn/ui Calendar in Popover |
| `<PhotoUploader>` | `maxFiles: number, onChange: (urls: string[]) => void` | Uploadthing UploadDropzone wrapper, preview grid |
| `<CitySearchCombobox>` | `value: string, onChange, placeholder` | Command palette (Radix + shadcn/ui) with city list |
| `<EmptyState>` | `icon, title, description, action?` | Consistent zero-data placeholder |
| `<ConfirmDialog>` | `title, description, onConfirm, onCancel` | Radix AlertDialog |
| `<PageHeader>` | `title, subtitle?, actions?` | Consistent page chrome |
| `<LoadingSpinner>` | `size?: 'sm' \| 'md' \| 'lg'` | Tailwind animate-spin |

### Supplier Components

| Component | Props | Notes |
|---|---|---|
| `<ListingForm>` | `initialData?: Item, onSubmit` | Multi-step wizard wrapper |
| `<SpecsEditor>` | `value: Record<string, string>, onChange` | Add/remove/edit key-value rows |
| `<PricingForm>` | `value: PricingConfig, onChange` | Daily rate, minimum period, deposit |
| `<AvailabilityBlocker>` | `blocked: Date[], onChange` | Calendar with click-to-toggle blocked dates |
| `<DeliverySlotPicker>` | `requestedWindow: DateRange, onConfirm` | Date + time slot + driver assignment |

---

## 8. PWA Configuration

### next.config.js

```javascript
const withPWA = require('@ducanh2912/next-pwa').default({
  dest: 'public',
  cacheOnFrontEndNav: true,
  aggressiveFrontEndNavCaching: true,
  reloadOnOnline: true,
  disable: process.env.NODE_ENV === 'development',
  workboxOptions: {
    disableDevLogs: true,
  },
});

module.exports = withPWA({
  images: {
    domains: ['your-uploadthing-domain.com', 'tile.openstreetmap.org'],
  },
});
```

### Caching Strategy

| Resource | Strategy | Rationale |
|---|---|---|
| App shell (HTML, JS, CSS) | `CacheFirst` | Static — changes only on deploy |
| Item images | `StaleWhileRevalidate`, max 100 entries, 7 day TTL | Gear photos rarely change; serve stale while refreshing |
| Category icons / UI images | `CacheFirst`, 30 day TTL | Never change |
| OpenStreetMap tiles | `StaleWhileRevalidate`, max 500 tiles, 30 day TTL | Tiles are stable, large set |
| API `/api/v1/catalog/items` | `NetworkFirst`, 5s timeout, fallback to cache | Want fresh data; show cached on timeout |
| API `/api/v1/bookings` | `NetworkOnly` | Booking data must never be stale |
| Stripe.js | Do not cache | PCI DSS requirement — always load from `js.stripe.com` |

### Offline Behavior

- **Browse items**: If the browse page was previously loaded, the service worker serves cached item HTML + images. A `<OfflineBanner>` component reads `navigator.onLine` and shows "You're offline. Showing recently viewed items." via a Zustand `isOnline` flag synced to the `online`/`offline` window events.
- **Booking attempt offline**: The checkout flow detects `!navigator.onLine` before the payment step and shows a full-screen `<EmptyState>` with "No internet connection — please reconnect to complete your booking." No optimistic booking — payments cannot be queued.
- **Offline fallback page**: `public/offline.html` is served by the service worker for navigations that miss all caches.

### App Manifest (public/manifest.json)

```json
{
  "name": "GearNear",
  "short_name": "GearNear",
  "description": "Rent gear, delivered to your hotel",
  "start_url": "/",
  "display": "standalone",
  "orientation": "portrait-primary",
  "background_color": "#ffffff",
  "theme_color": "#0ea5e9",
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ],
  "categories": ["travel", "shopping", "lifestyle"],
  "screenshots": [
    { "src": "/images/screenshot-browse.png", "sizes": "1280x720", "type": "image/png", "form_factor": "wide" }
  ]
}
```

---

## 9. Environment Config

### `.env.local` (development, not committed)

```
# .env.local

# Backend API
NEXT_PUBLIC_API_URL=http://localhost:5045

# Stripe
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...

# iron-session encryption (generate with: openssl rand -base64 32)
SESSION_SECRET=change-me-to-a-32-char-random-string

# Uploadthing
UPLOADTHING_SECRET=sk_live_...
UPLOADTHING_APP_ID=...

# Maps (if Mapbox used in Phase 2)
# NEXT_PUBLIC_MAPBOX_TOKEN=pk.eyJ1...

# PWA (disable in dev)
NODE_ENV=development
```

### Production env vars (set in pm2 ecosystem or Azure App Service Config)

```
NEXT_PUBLIC_API_URL=https://api.gearnear.com
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_SECRET_KEY=sk_live_...                  # server-only, never NEXT_PUBLIC_
SESSION_SECRET=<production-secret-32-chars>
UPLOADTHING_SECRET=sk_live_...
UPLOADTHING_APP_ID=...
NODE_ENV=production
```

### Naming Convention

| Prefix | Accessible in | Use for |
|---|---|---|
| `NEXT_PUBLIC_` | Browser + server | API URL, Stripe publishable key, feature flags |
| No prefix | Server only | Stripe secret key, session secret, Uploadthing secret |

**Critical**: `STRIPE_SECRET_KEY` and `SESSION_SECRET` must never be prefixed with `NEXT_PUBLIC_`. They are server-only secrets used exclusively in Route Handlers and Server Actions.

---

## 10. Phase 2 Readiness

The architecture is designed so that moving from the Phase 1 single VM to Azure managed services requires **zero application code changes**. All environment-specific coupling lives in env vars and infrastructure config, not in component or API client code.

### What Changes (Infrastructure Only)

| Concern | Phase 1 (Hetzner CX32) | Phase 2 (Azure) | App code change? |
|---|---|---|---|
| Next.js hosting | pm2 on Ubuntu, port 3000 | Azure App Service (Node runtime) or Azure Container Apps | None |
| Static assets / images | Served from Next.js `public/` | Azure CDN fronting Azure Blob Storage; `NEXT_PUBLIC_CDN_URL` replaces direct paths | None — `next/image` loader accepts a `loader` function; swap the env var |
| Image upload | Uploadthing self-hosted | Azure Blob Storage SAS upload; update `UPLOADTHING_*` OR swap Uploadthing endpoint URL to Azure SAS | `<PhotoUploader>` calls the same `/api/upload` Route Handler — only the Route Handler backend changes |
| OpenStreetMap tiles | Fetched directly | Same, OR swap to Azure Maps if contractually required | `lib/maps/leaflet.ts` tile URL constant; one line |
| HTTPS / TLS | Nginx reverse proxy on VM | App Service managed certificate | None |
| Process management | pm2 ecosystem.config.js | App Service deployment slots | None |
| Secrets management | `.env` file on VM | Azure Key Vault + App Service App Settings | None — env var names unchanged |
| Monitoring | `console.log` / pm2 logs | Azure Application Insights (add `@azure/monitor-opentelemetry` to `instrumentation.ts`) | One file addition, no existing code changed |
| Database (API) | SQL Server on VM | Azure SQL | Backend concern only |

### Pre-Phase-2 Checklist

- [ ] All secrets migrated to Azure Key Vault (reference from App Service Config).
- [ ] `NEXT_PUBLIC_API_URL` points to Azure API App Service URL (or Azure API Management).
- [ ] `next/image` `remotePatterns` updated to allow Azure Blob Storage domain.
- [ ] CDN cache headers reviewed: `Cache-Control: public, max-age=31536000, immutable` on static assets.
- [ ] Azure App Service `WEBSITE_NODE_DEFAULT_VERSION` set to Node 20+.
- [ ] Health check endpoint (`/api/health`) added for App Service liveness probe.
- [ ] Review Uploadthing vs Azure Blob SAS upload decision — either works, but Azure SAS avoids a third-party dependency.

### Why the Code Does Not Change

1. `NEXT_PUBLIC_API_URL` is the only coupling point between the frontend and the backend. Changing the URL in App Service config is sufficient.
2. `@stripe/react-stripe-js` always loads from `js.stripe.com` — no hosting change needed.
3. The iron-session cookie is environment-agnostic — it writes to an httpOnly cookie, not a file or in-memory store.
4. TanStack Query caches in memory (per tab) — no Redis or external cache needed; stateless by design.
5. The PWA service worker is regenerated at build time by `@ducanh2912/next-pwa` — deploying a new build invalidates the old cache automatically.

---

## Appendix A — Dependency Manifest

```json
{
  "dependencies": {
    "next": "^14.2.0",
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "typescript": "^5.4.0",

    "@tanstack/react-query": "^5.40.0",
    "zustand": "^4.5.0",

    "react-hook-form": "^7.52.0",
    "zod": "^3.23.0",
    "@hookform/resolvers": "^3.6.0",

    "iron-session": "^8.0.0",

    "leaflet": "^1.9.0",
    "react-leaflet": "^4.2.0",

    "@stripe/stripe-js": "^4.0.0",
    "@stripe/react-stripe-js": "^2.7.0",

    "react-day-picker": "^8.10.0",
    "date-fns": "^3.6.0",

    "uploadthing": "^6.13.0",
    "@uploadthing/react": "^6.7.0",

    "@ducanh2912/next-pwa": "^10.2.0",

    "clsx": "^2.1.0",
    "tailwind-merge": "^2.3.0",
    "class-variance-authority": "^0.7.0",

    "dnd-kit": "^6.1.0",
    "@dnd-kit/sortable": "^8.0.0"
  },
  "devDependencies": {
    "@types/leaflet": "^1.9.0",
    "tailwindcss": "^3.4.0",
    "autoprefixer": "^10.4.0",
    "postcss": "^8.4.0"
  }
}
```

## Appendix B — Architectural Decision Records

### ADR-001: iron-session over next-auth

**Status**: Accepted

**Context**: GearNear's backend is a .NET 8 API that issues its own HS256 JWTs. The frontend needs to store and refresh these tokens securely.

**Decision**: Use `iron-session` to store the token in an encrypted httpOnly cookie. Handle refresh in `middleware.ts` with a proactive 3-minute-before-expiry window.

**Consequences**:
- Easier: No NextAuth database adapter, no session provider, no OAuth complexity. The auth flow is transparent and fully under our control.
- Harder: We own the refresh logic. A bug in `middleware.ts` can lock users out. Mitigate with comprehensive integration tests on the auth Route Handlers.

---

### ADR-002: TanStack Query for server state, Zustand for client state

**Status**: Accepted

**Context**: Server data (items, bookings) needs caching, background refresh, and optimistic updates. UI state (cart, current search filters) needs to be fast, synchronous, and local.

**Decision**: TanStack Query owns everything that comes from an API. Zustand owns UI-local state that does not need to be cached or synced with the server.

**Consequences**:
- Easier: No manual cache invalidation. TanStack Query's `invalidateQueries` handles post-mutation refresh. Zustand's flat store is simple to reason about.
- Harder: Developers must know which store to reach for. Documented by the rule: "If it comes from an API, it lives in TanStack Query. If it's pure UI state, it lives in Zustand."

---

### ADR-003: shadcn/ui over MUI or Chakra

**Status**: Accepted

**Context**: Need a component library that feels like a modern travel/marketplace app, not a Google Material enterprise dashboard.

**Decision**: shadcn/ui with Tailwind CSS. Components are code-owned, not library-managed.

**Consequences**:
- Easier: Total design control. No fighting `!important` overrides. Component code is readable and modifiable by any team member.
- Harder: New developers must understand that `components/ui/` is generated/owned code, not a black-box library. Changes to shadcn/ui upstream require manual re-generation (not `npm update`). Document this clearly in the project README.

---

### ADR-004: Leaflet over Google Maps / Mapbox

**Status**: Accepted

**Context**: Driver location tracking requires a map that shows real-time marker movement. Phase 1 budget is constrained ($18/mo VM).

**Decision**: Leaflet with OpenStreetMap tiles. Zero cost, open source.

**Consequences**:
- Easier: No API key management, no billing surprises, no usage caps.
- Harder: No built-in Places Autocomplete (solved by a separate city-list combobox), no turn-by-turn navigation. If Phase 2 requires either, the `<DeliveryMap>` component is the only file to change — it is isolated behind a single interface.
