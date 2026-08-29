-- Bidirectional reviews: renters review items/suppliers; suppliers review renters.
-- Polymorphic reviewee_id: points to catalog.items, identity.supplier_profiles,
-- or identity.users depending on reviewee_type. Not a typed FK by design.

CREATE TABLE IF NOT EXISTS reviews.reviews (
    id                    UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id            UUID        NOT NULL REFERENCES booking.bookings (id),
    reviewer_id           UUID        NOT NULL REFERENCES identity.users (id),
    reviewee_type         TEXT        NOT NULL,
    reviewee_id           UUID        NOT NULL,
    rating_overall        SMALLINT    NOT NULL,
    rating_description    SMALLINT,   -- item accuracy; meaningful for item reviews
    rating_condition      SMALLINT,   -- physical condition on arrival
    rating_delivery       SMALLINT,   -- punctuality; meaningful for supplier/item reviews
    rating_communication  SMALLINT,   -- applies to supplier and renter reviews
    body                  TEXT,
    supplier_response     TEXT,       -- public supplier reply (one response per review)
    supplier_responded_at TIMESTAMPTZ,
    is_visible            BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_reviews_reviewee_type
        CHECK (reviewee_type IN ('item', 'supplier', 'renter')),
    CONSTRAINT chk_reviews_rating_overall
        CHECK (rating_overall BETWEEN 1 AND 5),
    CONSTRAINT chk_reviews_rating_description
        CHECK (rating_description IS NULL OR rating_description BETWEEN 1 AND 5),
    CONSTRAINT chk_reviews_rating_condition
        CHECK (rating_condition IS NULL OR rating_condition BETWEEN 1 AND 5),
    CONSTRAINT chk_reviews_rating_delivery
        CHECK (rating_delivery IS NULL OR rating_delivery BETWEEN 1 AND 5),
    CONSTRAINT chk_reviews_rating_communication
        CHECK (rating_communication IS NULL OR rating_communication BETWEEN 1 AND 5)
);

-- One review per booking per reviewer per direction
CREATE UNIQUE INDEX IF NOT EXISTS uix_reviews_booking_reviewer_type
    ON reviews.reviews (booking_id, reviewer_id, reviewee_type);

-- Fast lookup for item/supplier review lists
CREATE INDEX IF NOT EXISTS ix_reviews_reviewee
    ON reviews.reviews (reviewee_id, reviewee_type, is_visible)
    WHERE is_visible = TRUE;

CREATE INDEX IF NOT EXISTS ix_reviews_reviewer_id ON reviews.reviews (reviewer_id);
