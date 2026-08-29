-- Booking lifecycle, line items, status history, and short-lived inventory holds.

-- -----------------------------------------------------------------------
-- Status stored as TEXT + CHECK instead of a PG enum so that adding new
-- states never requires a non-concurrent ALTER TYPE ... ADD VALUE.

CREATE TABLE IF NOT EXISTS booking.bookings (
    id                           UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Human-readable reference generated at insert time.
    reference                    TEXT           NOT NULL DEFAULT (
                                     'GN-' || TO_CHAR(NOW(), 'YYYY') || '-' ||
                                     LPAD(FLOOR(RANDOM() * 999999)::TEXT, 6, '0')
                                 ),
    renter_id                    UUID           NOT NULL REFERENCES identity.users (id),
    supplier_id                  UUID           NOT NULL REFERENCES identity.supplier_profiles (id),
    city_id                      UUID           NOT NULL REFERENCES catalog.cities (id),
    status                       TEXT           NOT NULL DEFAULT 'draft',
    delivery_address_id          UUID           REFERENCES catalog.delivery_addresses (id),
    room_number                  TEXT,
    delivery_notes               TEXT,
    rental_start                 DATE           NOT NULL,
    rental_end                   DATE           NOT NULL,
    total_rental_amount          NUMERIC(10,2),
    delivery_fee                 NUMERIC(10,2),
    deposit_amount               NUMERIC(10,2),
    platform_fee_amount          NUMERIC(10,2),
    stripe_payment_intent_id     TEXT,
    stripe_deposit_intent_id     TEXT,
    -- Policy snapshot captured at booking creation; future policy edits don't affect existing bookings.
    cancellation_policy_snapshot JSONB,
    cancelled_at                 TIMESTAMPTZ,
    cancellation_reason          TEXT,
    -- hold_expires_at: when pending_payment bookings auto-expire and release inventory holds.
    hold_expires_at              TIMESTAMPTZ,
    confirmed_at                 TIMESTAMPTZ,
    completed_at                 TIMESTAMPTZ,
    created_at                   TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at                   TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_bookings_status
        CHECK (status IN (
            'draft', 'pending_payment', 'confirmed', 'delivery_scheduled',
            'in_transit', 'delivered', 'active', 'pickup_scheduled',
            'returned', 'completed', 'cancelled', 'disputed'
        )),
    CONSTRAINT chk_bookings_rental_dates_valid
        CHECK (rental_end >= rental_start),
    CONSTRAINT chk_bookings_total_non_negative
        CHECK (total_rental_amount IS NULL OR total_rental_amount >= 0),
    CONSTRAINT chk_bookings_deposit_non_negative
        CHECK (deposit_amount IS NULL OR deposit_amount >= 0),
    CONSTRAINT chk_bookings_platform_fee_non_negative
        CHECK (platform_fee_amount IS NULL OR platform_fee_amount >= 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS uix_bookings_reference ON booking.bookings (reference);

CREATE INDEX IF NOT EXISTS ix_bookings_renter_status
    ON booking.bookings (renter_id, status);

CREATE INDEX IF NOT EXISTS ix_bookings_supplier_status
    ON booking.bookings (supplier_id, status);

CREATE INDEX IF NOT EXISTS ix_bookings_rental_dates
    ON booking.bookings (rental_start, rental_end);

CREATE INDEX IF NOT EXISTS ix_bookings_stripe_payment_intent
    ON booking.bookings (stripe_payment_intent_id)
    WHERE stripe_payment_intent_id IS NOT NULL;

-- -----------------------------------------------------------------------
-- Line items snapshot item title and rates at booking time so catalog edits
-- don't mutate historical records.

CREATE TABLE IF NOT EXISTS booking.booking_items (
    id                   UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id           UUID           NOT NULL REFERENCES booking.bookings (id) ON DELETE CASCADE,
    item_id              UUID           NOT NULL REFERENCES catalog.items (id),
    item_title_snapshot  TEXT           NOT NULL,
    quantity             INT            NOT NULL DEFAULT 1,
    unit_daily_rate      NUMERIC(10,2)  NOT NULL,
    rental_days          INT            NOT NULL,
    subtotal             NUMERIC(10,2)  NOT NULL,
    created_at           TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_booking_items_quantity_positive    CHECK (quantity > 0),
    CONSTRAINT chk_booking_items_rental_days_positive CHECK (rental_days > 0),
    CONSTRAINT chk_booking_items_subtotal_non_negative CHECK (subtotal >= 0)
);

CREATE INDEX IF NOT EXISTS ix_booking_items_booking_id ON booking.booking_items (booking_id);
CREATE INDEX IF NOT EXISTS ix_booking_items_item_id    ON booking.booking_items (item_id);

-- -----------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS booking.booking_status_history (
    id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id  UUID        NOT NULL REFERENCES booking.bookings (id) ON DELETE CASCADE,
    from_status TEXT,                                   -- NULL for initial 'draft' creation
    to_status   TEXT        NOT NULL,
    changed_by  UUID        REFERENCES identity.users (id),  -- NULL = system/webhook
    note        TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_booking_status_history_booking_id
    ON booking.booking_status_history (booking_id, created_at);

-- -----------------------------------------------------------------------
-- Short-lived inventory holds. booking_id in PK allows concurrent holds
-- from multiple in-flight carts; only one converts to confirmed.
-- Background job sweeps rows WHERE expires_at < NOW() every 60 seconds.

CREATE TABLE IF NOT EXISTS booking.booking_holds (
    item_id        UUID        NOT NULL REFERENCES catalog.items (id),
    booking_date   DATE        NOT NULL,
    quantity_held  INT         NOT NULL DEFAULT 1,
    booking_id     UUID        NOT NULL REFERENCES booking.bookings (id) ON DELETE CASCADE,
    expires_at     TIMESTAMPTZ NOT NULL,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (item_id, booking_date, booking_id),
    CONSTRAINT chk_booking_holds_quantity_positive CHECK (quantity_held > 0)
);

CREATE INDEX IF NOT EXISTS ix_booking_holds_expires_at ON booking.booking_holds (expires_at);
CREATE INDEX IF NOT EXISTS ix_booking_holds_booking_id ON booking.booking_holds (booking_id);
