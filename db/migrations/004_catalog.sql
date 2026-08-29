-- Item catalog: categories (self-referential tree), items, photos, and availability blocks.

-- -----------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS catalog.categories (
    id                        UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_id                 UUID           REFERENCES catalog.categories (id),  -- NULL = top-level
    name                      TEXT           NOT NULL,
    slug                      TEXT           NOT NULL,
    icon_url                  TEXT,
    display_order             INT            NOT NULL DEFAULT 0,
    deposit_minimum           NUMERIC(10,2)  NOT NULL DEFAULT 0,
    -- Items in this category require ID verification when deposit exceeds this threshold.
    -- NULL means no threshold (verification always required if item.requires_id_verify=true).
    requires_id_verify_above  NUMERIC(10,2),
    is_active                 BOOLEAN        NOT NULL DEFAULT TRUE,
    created_at                TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uix_categories_slug ON catalog.categories (slug);
CREATE INDEX IF NOT EXISTS ix_categories_parent_id ON catalog.categories (parent_id);

-- -----------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS catalog.items (
    id                  UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id         UUID           NOT NULL REFERENCES identity.supplier_profiles (id),
    category_id         UUID           NOT NULL REFERENCES catalog.categories (id),
    city_id             UUID           NOT NULL REFERENCES catalog.cities (id),
    title               TEXT           NOT NULL,
    description         TEXT,
    condition           TEXT           NOT NULL DEFAULT 'good',
    quantity            INT            NOT NULL DEFAULT 1,
    daily_rate          NUMERIC(10,2)  NOT NULL,
    weekly_rate         NUMERIC(10,2),   -- if NULL, system calculates as daily_rate * 7
    monthly_rate        NUMERIC(10,2),   -- if NULL, system calculates as daily_rate * 30
    delivery_fee        NUMERIC(10,2)  NOT NULL DEFAULT 0,
    deposit_amount      NUMERIC(10,2)  NOT NULL DEFAULT 0,
    min_rental_days     INT            NOT NULL DEFAULT 1,
    max_rental_days     INT,             -- NULL = unlimited
    -- buffer_days: enforced gap between bookings for cleaning / transport
    buffer_days         INT            NOT NULL DEFAULT 0,
    booking_type        TEXT           NOT NULL DEFAULT 'instant',
    requires_id_verify  BOOLEAN        NOT NULL DEFAULT FALSE,
    -- specs: heterogeneous per-category attributes (screen size, weight, safety cert, etc.)
    -- GIN index below supports efficient @> containment queries
    specs               JSONB          NOT NULL DEFAULT '{}',
    avg_rating          NUMERIC(3,2),   -- denormalised; updated after each review submission
    review_count        INT            NOT NULL DEFAULT 0,
    is_active           BOOLEAN        NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    deleted_at          TIMESTAMPTZ,
    CONSTRAINT chk_items_condition
        CHECK (condition IN ('new', 'like_new', 'good', 'fair')),
    CONSTRAINT chk_items_booking_type
        CHECK (booking_type IN ('instant', 'request')),
    CONSTRAINT chk_items_quantity_positive
        CHECK (quantity > 0),
    CONSTRAINT chk_items_daily_rate_positive
        CHECK (daily_rate > 0),
    CONSTRAINT chk_items_deposit_non_negative
        CHECK (deposit_amount >= 0),
    CONSTRAINT chk_items_delivery_fee_non_negative
        CHECK (delivery_fee >= 0),
    CONSTRAINT chk_items_avg_rating_range
        CHECK (avg_rating IS NULL OR (avg_rating >= 1 AND avg_rating <= 5))
);

CREATE INDEX IF NOT EXISTS ix_items_city_active
    ON catalog.items (city_id, is_active)
    WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS ix_items_category_id
    ON catalog.items (category_id)
    WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS ix_items_supplier_id
    ON catalog.items (supplier_id)
    WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS ix_items_specs_gin
    ON catalog.items USING GIN (specs);

CREATE INDEX IF NOT EXISTS ix_items_title_trgm
    ON catalog.items USING GIN (title gin_trgm_ops)
    WHERE deleted_at IS NULL;

-- -----------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS catalog.item_photos (
    id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id       UUID        NOT NULL REFERENCES catalog.items (id) ON DELETE CASCADE,
    url           TEXT        NOT NULL,
    display_order SMALLINT    NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_item_photos_item_id
    ON catalog.item_photos (item_id, display_order);

-- -----------------------------------------------------------------------
-- Manual availability blocks: maintenance windows, supplier holidays, etc.
-- Booking-driven holds live in booking.booking_holds instead.

CREATE TABLE IF NOT EXISTS catalog.item_availability_blocks (
    id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id          UUID        NOT NULL REFERENCES catalog.items (id) ON DELETE CASCADE,
    blocked_date     DATE        NOT NULL,
    quantity_blocked INT         NOT NULL DEFAULT 1,
    reason           TEXT        NOT NULL DEFAULT 'maintenance',
    created_by       UUID        REFERENCES identity.users (id),
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uix_item_availability_blocks_item_date UNIQUE (item_id, blocked_date)
);

CREATE INDEX IF NOT EXISTS ix_item_availability_blocks_item_id
    ON catalog.item_availability_blocks (item_id, blocked_date);
