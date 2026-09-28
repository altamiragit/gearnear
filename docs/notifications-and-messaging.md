# Notifications and messaging

Scope for the two gaps that block launch operations: GearNear cannot currently
contact anybody, and the two parties to a rental cannot contact each other.

Written 2026-09-28 against commit `d773f84`.

---

## 1. What exists today

The notifications module is a well-designed skeleton with nothing behind it. The
schema in `db/migrations/008_notifications.sql` is genuinely good — multi-channel,
multi-locale templates, a `UNIQUE` idempotency key, a partial index on `pending`
for a worker to poll, a `bounced` status already in the check constraint. Hangfire
is wired and `QueueNotificationAsync` already enqueues a dispatch job.

Then it stops. Six findings, in severity order:

### 1.1 Any signed-in user can queue a notification to any user (blocker)

`POST /api/v1/notifications/queue` is `[Authorize]` with no role check and no
ownership check. The caller supplies `UserId`, `EventType`, `Channel` and the
template variables. Today that is harmless because nothing is ever sent.

**The moment a real sender is connected, this is an open relay**: any registered
user can send mail from the GearNear domain to any other user, with attacker-chosen
content. That is a phishing vector against your own customers and a fast route to
a blocked sending domain.

**This must be fixed before SMTP is connected, not after.** It is the one ordering
constraint in this document.

### 1.2 Any signed-in user can read any user's notifications (blocker)

`GET /api/v1/notifications/user/{userId}` takes the id from the route and never
checks it against the caller. Same class as the admin endpoints that shipped
without `[Authorize(Roles = "admin")]`.

### 1.3 Nothing in the application ever creates a notification

Outside the module itself, the only reference to `INotificationsService` anywhere
in `src/` is the controller. No booking confirmation, no payment receipt, no
delivery window, no payout. The pipeline is not merely stubbed at the end — it is
disconnected at the start.

### 1.4 The sender records sends that never happened

`StubNotificationSender` logs `"STUB: would send …"`, then sets `Status = "sent"`
and stamps `SentAt`. The database records success for mail that does not exist.

This is worse than a missing feature. An operator — or a bot — checking whether a
customer was contacted reads `sent` and moves on. Permanently.

### 1.5 Zero templates are seeded

No migration inserts into `notifications.templates`. The lookup in
`NotificationsService` would find nothing for every event.

### 1.6 The rendered message is computed and thrown away

`NotificationsService.QueueNotificationAsync` interpolates `body_text` and
`body_html` into two locals and then never reads them. Only the raw variables are
persisted, in `payload`. Any real sender has to repeat the lookup and interpolation,
or there is no rendered content anywhere in the system.

### 1.7 Messaging does not exist

No thread, conversation, or message model anywhere. A renter with a question about
a delivery has no route to the supplier inside the product.

---

## 2. A dependency worth naming early

**Transactional email needs a verified sending domain** — SPF and DKIM records on
a domain you control. That is the same domain purchase currently blocking the Day 3
deploy. Buying it unblocks both, and the DNS propagation plus provider verification
is usually same-day but occasionally 24-48 hours. It is worth starting first
because it is the only item here with a waiting period nobody controls.

---

## 3. Recommended MVP cut

The full build below is roughly six to eight days. That is a lot for a launch that
is otherwise ready, so here is the version that actually unblocks operating the
business, at about **two days**:

1. **Fix 1.1 and 1.2.** Non-negotiable and unrelated to scope — they are live
   defects today.
2. **Connect a real sender** and fix 1.4 and 1.6 so status means something.
3. **Four templates, not twelve** — the events where someone must act or money
   moves (see §4.2).
4. **Skip in-product messaging entirely.** Set a real `Reply-To` on outbound mail
   pointing at a monitored inbox, and let the operator answer in normal email.

That fourth point is the big saving. In-product messaging is three days; a working
`Reply-To` is a config line. It is not auditable, it does not scale past a few
dozen bookings a month, and it will need replacing — but it is how most marketplaces
start, and it lets the business run.

Build §5 when reply volume makes the inbox painful, or when a dispute needs
evidence the inbox cannot provide.

---

## 4. Notifications

### 4.1 Provider

**Resend** for MVP: 3,000 emails/month free, plain HTTP API so no SDK needed, clean
domain verification. **Postmark** is the upgrade path if deliverability ever
becomes an issue — it is the strongest transactional reputation available and has
proper bounce/complaint webhooks, at $15/month for 10k.

Either way, put it behind the existing `INotificationSender` interface. That seam
already exists and is the one part of this module that was designed correctly.

### 4.2 Events to wire

Ordered by whether failure costs money or a booking. The first four are the MVP cut.

| Event | To | Why it matters |
|---|---|---|
| `booking.requested` | supplier | **Critical.** Nobody is told a booking is waiting. Request-to-book listings silently expire. |
| `booking.accepted` / `declined` | renter | They are waiting and have no other signal. |
| `payment.succeeded` | renter | A receipt. Customers expect one, and it is the record in a chargeback. |
| `delivery.scheduled` | renter | They must be present to receive equipment. |
| `return.reminder` | renter | Day before end. Directly reduces overdue returns. |
| `deposit.released` / `deducted` | renter | Money. A silent deduction is a dispute. |
| `payout.sent` | supplier | Money. |
| `booking.cancelled` | both | |
| `delivery.in_transit` / `delivered` | renter | Nice, not load-bearing. |
| `dispute.opened` / `resolved` | both | |

### 4.3 Where the triggers go

This is the part that touches other modules, and the module boundaries are already
nominal — `PaymentsService` injects `BookingDbContext` directly today.

**Do not add a `INotificationsService` dependency to every service.** That spreads
the coupling further and makes each service responsible for remembering to notify.

Prefer: raise a domain event at the point of state change and have a single handler
per event decide what to send. The state transitions already exist and are already
recorded — `booking_status_history` is written on every transition, which is the
natural trigger point.

Minimum viable version of that idea: one `NotificationDispatcher` that the booking
and payment services call with an event name and a booking id, and which owns all
the routing. One place to read, one place to change, no notification logic inside
business services.

### 4.4 Status must tell the truth

- Set `sent` only on a provider 2xx, and record the provider's message id.
- Set `failed` with `failed_reason` on anything else, and let Hangfire retry.
- Wire the provider's bounce/complaint webhook to set `bounced`. The status is
  already in the schema; nothing populates it.
- Persist the rendered subject and body on the notification row. Without it you
  cannot answer "what exactly did we send this customer", which is the first
  question in any dispute.

### 4.5 Tests

This is a money-adjacent path in a codebase with no backend tests at all. At
minimum: idempotency (queue the same key twice, assert one row and one send),
and authorization on both endpoints from §1.1 and §1.2.

---

## 5. Messaging (defer if taking the §3 cut)

### 5.1 Scope

**Booking-scoped threads.** Every conversation belongs to exactly one booking,
with exactly two participants plus admin. Pre-booking enquiries — contacting a
supplier about an item before reserving it — are a materially bigger feature with
their own abuse surface. Out of scope.

### 5.2 Schema

```
messaging.threads
  id, booking_id (FK, UNIQUE), created_at,
  renter_last_read_at, supplier_last_read_at

messaging.messages
  id, thread_id (FK), sender_id (FK identity.users),
  body, created_at
```

Read state denormalised onto the thread because there are exactly two participants.
Unread count is one indexed comparison, no join. Admin reads do not mark anything.

### 5.3 Authorization

One rule, enforced server-side on every endpoint: **a caller may access a thread
only if they are the booking's renter, the booking's supplier, or an admin.**

Given §1.2 shipped in this codebase already, write the test for this before the
feature. A leaked private conversation is worse than a leaked notification list.

### 5.4 Admin access is privileged, and must be audited

Admins need to read threads to adjudicate disputes. Reading a private conversation
is exactly the kind of action the audit log exists for, and the staged-audit helper
in `AdminService` already does this correctly for other actions. Reuse it.

### 5.5 Surfaces

- Renter: on the booking, from `/dashboard`
- Supplier: on `/supplier/bookings`
- Admin: on the dispute detail view
- Unread badge in each nav

### 5.6 Integration with §4

A new message raises `message.received`, which notifies the other party by email
if they have not read the thread within a few minutes. Without that, in-product
messaging is a box nobody opens.

### 5.7 Known gaps, deliberately unbuilt

- **Disintermediation.** Users will swap phone numbers to take the deal off
  platform. Every marketplace has this. Not worth solving before it happens.
- **Abuse and harassment.** No filtering, no blocking. Store everything, make it
  admin-visible, handle it manually at this volume.
- **Attachments.** Photos of damage would genuinely help disputes. The upload
  pipeline already exists from listing photos, so this is cheap to add later.

---

## 6. Effort

| | Full | MVP cut (§3) |
|---|---|---|
| Authorization fixes | 2h | 2h |
| Sender + provider + config | 4h | 4h |
| Templates | 6h (12 events) | 2h (4 events) |
| Wiring triggers | 8h | 3h |
| Status truthfulness + bounce webhook | 4h | 2h |
| Messaging (schema → UI) | 24h | — |
| Tests | 6h | 3h |
| **Total** | **~7 days** | **~2 days** |

Estimates assume the domain is already verified. They exclude writing email HTML
that renders correctly across clients, which is its own tax — use the provider's
templates rather than hand-rolling table layouts.

---

## 7. Sequencing

1. Buy the domain (also unblocks Day 3 deploy). Start DNS verification.
2. Fix §1.1 and §1.2. These are live defects and do not depend on anything.
3. Connect the sender, fix §1.4 and §1.6.
4. Seed the four MVP templates and wire their triggers.
5. Set `Reply-To` to a monitored inbox. **Launch.**
6. Build §5 when the inbox becomes the bottleneck.
