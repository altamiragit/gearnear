-- Delivery slot configuration, individual delivery tasks, and live driver location.

-- -----------------------------------------------------------------------
-- Slot templates define the time windows a supplier offers for delivery/pickup.
-- day_offset: 0 = day of rental_start, -1 = eve of rental_start, 1 = day after rental_end.

CREATE TABLE IF NOT EXISTS logistics.delivery_slot_templates (
    id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id   UUID        NOT NULL REFERENCES identity.supplier_profiles (id),
    label         TEXT        NOT NULL,       -- e.g. 'Morning (8am-12pm)'
    slot_start    TIME        NOT NULL,
    slot_end      TIME        NOT NULL,
    day_offset    SMALLINT    NOT NULL DEFAULT 0,
    max_bookings  INT         NOT NULL DEFAULT 5,
    is_active     BOOLEAN     NOT NULL DEFAULT TRUE,
    CONSTRAINT chk_delivery_slot_templates_window
        CHECK (slot_end > slot_start),
    CONSTRAINT chk_delivery_slot_templates_max_bookings_positive
        CHECK (max_bookings > 0)
);

CREATE INDEX IF NOT EXISTS ix_delivery_slot_templates_supplier_id
    ON logistics.delivery_slot_templates (supplier_id, is_active);

-- -----------------------------------------------------------------------
-- One row per direction (delivery + pickup) per booking.
-- address_snapshot captures the full address at dispatch time so that
-- renter edits afterwards don't affect in-flight deliveries.

CREATE TABLE IF NOT EXISTS logistics.deliveries (
    id                     UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id             UUID        NOT NULL REFERENCES booking.bookings (id),
    driver_id              UUID        REFERENCES identity.driver_profiles (id),
    slot_template_id       UUID        REFERENCES logistics.delivery_slot_templates (id),
    type                   TEXT        NOT NULL,
    status                 TEXT        NOT NULL DEFAULT 'unassigned',
    scheduled_date         DATE,
    scheduled_window_start TIME,
    scheduled_window_end   TIME,
    -- Full address captured at dispatch; immutable after driver assignment
    address_snapshot       JSONB       NOT NULL,
    proof_photo_url        TEXT,
    driver_notes           TEXT,
    failure_reason         TEXT,
    completed_at           TIMESTAMPTZ,
    created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_deliveries_type
        CHECK (type IN ('delivery', 'pickup')),
    CONSTRAINT chk_deliveries_status
        CHECK (status IN ('unassigned', 'assigned', 'in_transit', 'completed', 'failed')),
    CONSTRAINT chk_deliveries_window
        CHECK (
            (scheduled_window_start IS NULL AND scheduled_window_end IS NULL)
            OR scheduled_window_end > scheduled_window_start
        )
);

CREATE INDEX IF NOT EXISTS ix_deliveries_booking_id  ON logistics.deliveries (booking_id);
CREATE INDEX IF NOT EXISTS ix_deliveries_driver_date
    ON logistics.deliveries (driver_id, scheduled_date)
    WHERE driver_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS ix_deliveries_status
    ON logistics.deliveries (status)
    WHERE status NOT IN ('completed', 'failed');

-- -----------------------------------------------------------------------
-- Append-only GPS ping log. PK includes recorded_at to avoid conflicts on
-- high-frequency mobile updates.
-- Production note: partition by recorded_at (monthly range) and retain
-- only last 90 days hot. ~100 active drivers @ 1 ping/min = ~144k rows/day.

CREATE TABLE IF NOT EXISTS logistics.driver_locations (
    driver_id   UUID           NOT NULL REFERENCES identity.driver_profiles (id),
    lat         NUMERIC(9,6)   NOT NULL,
    lng         NUMERIC(9,6)   NOT NULL,
    recorded_at TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    PRIMARY KEY (driver_id, recorded_at)
);

CREATE INDEX IF NOT EXISTS ix_driver_locations_driver_recent
    ON logistics.driver_locations (driver_id, recorded_at DESC);
