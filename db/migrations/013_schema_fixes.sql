-- =============================================================================
-- Migration: 013_schema_fixes.sql
-- Platform:  GearNear
-- Purpose:   Schema review fixes — 28 issues (6 Critical, 12 Important, 10 Minor)
-- Safety:    Fully idempotent — safe to run against an existing database twice.
--            All changes are additive or safe alterations; no data loss.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- C-1: booking.booking_holds — add status column + covering index
-- ---------------------------------------------------------------------------

DO $$ BEGIN
    ALTER TABLE booking.booking_holds
        ADD COLUMN status TEXT NOT NULL DEFAULT 'active'
            CONSTRAINT chk_booking_holds_status
                CHECK (status IN ('active', 'expired', 'consumed'));
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS idx_booking_holds_item_date_expires
    ON booking.booking_holds(item_id, booking_date, expires_at)
    WHERE status = 'active';

-- ---------------------------------------------------------------------------
-- C-2: catalog.item_availability_blocks — drop bad UNIQUE, add booking_id FK,
--       new partial unique index
-- ---------------------------------------------------------------------------

ALTER TABLE catalog.item_availability_blocks
    DROP CONSTRAINT IF EXISTS uix_item_availability_blocks_item_date;

DO $$ BEGIN
    ALTER TABLE catalog.item_availability_blocks
        ADD COLUMN booking_id UUID
            REFERENCES booking.bookings(id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

-- Unique only for booking-driven blocks; manual maintenance blocks (booking_id IS NULL)
-- are intentionally not unique — multiple maintenance windows on the same date are allowed.
CREATE UNIQUE INDEX IF NOT EXISTS uix_availability_blocks_source
    ON catalog.item_availability_blocks(item_id, blocked_date, booking_id)
    WHERE booking_id IS NOT NULL;

-- ---------------------------------------------------------------------------
-- C-3: booking.bookings — replace RANDOM() reference with a proper SEQUENCE
-- ---------------------------------------------------------------------------

CREATE SEQUENCE IF NOT EXISTS booking.booking_ref_seq
    START 100000
    INCREMENT 1;

ALTER TABLE booking.bookings
    ALTER COLUMN reference
        SET DEFAULT (
            'GN-'
            || TO_CHAR(NOW(), 'YYYY')
            || '-'
            || LPAD(NEXTVAL('booking.booking_ref_seq')::TEXT, 8, '0')
        );

-- ---------------------------------------------------------------------------
-- C-4: payments.payouts — add damage claim clearance tracking
-- ---------------------------------------------------------------------------

DO $$ BEGIN
    ALTER TABLE payments.payouts
        ADD COLUMN damage_claim_cleared_at TIMESTAMPTZ;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE payments.payouts
        ADD COLUMN hold_reason TEXT;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

-- ---------------------------------------------------------------------------
-- C-5: booking.bookings — enforce delivery address is present at confirmation
--       via BEFORE UPDATE trigger
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION booking.enforce_delivery_address_on_confirm()
    RETURNS TRIGGER
    LANGUAGE plpgsql
AS $$
BEGIN
    IF OLD.status = 'pending_payment'
       AND NEW.status = 'confirmed'
       AND NEW.delivery_address_id IS NULL
    THEN
        RAISE EXCEPTION
            'Cannot confirm booking % without a delivery_address_id',
            NEW.id
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

DO $$ BEGIN
    CREATE TRIGGER trg_enforce_delivery_address_on_confirm
        BEFORE UPDATE ON booking.bookings
        FOR EACH ROW
        EXECUTE FUNCTION booking.enforce_delivery_address_on_confirm();
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ---------------------------------------------------------------------------
-- C-6: catalog.items — add rating_updated_at + trigger to keep avg_rating /
--       review_count fresh from reviews.reviews
-- ---------------------------------------------------------------------------

DO $$ BEGIN
    ALTER TABLE catalog.items
        ADD COLUMN rating_updated_at TIMESTAMPTZ;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

CREATE OR REPLACE FUNCTION catalog.update_item_rating()
    RETURNS TRIGGER
    LANGUAGE plpgsql
AS $$
DECLARE
    v_item_id UUID;
BEGIN
    -- Determine the affected item_id regardless of INSERT / UPDATE / DELETE
    IF TG_OP = 'DELETE' THEN
        v_item_id := OLD.reviewee_id;
    ELSE
        v_item_id := NEW.reviewee_id;
    END IF;

    -- Only act for item reviews
    IF (TG_OP = 'DELETE' AND OLD.reviewee_type <> 'item')
       OR (TG_OP <> 'DELETE' AND NEW.reviewee_type <> 'item')
    THEN
        RETURN NULL;
    END IF;

    UPDATE catalog.items
    SET
        avg_rating       = sub.avg_r,
        review_count     = sub.cnt,
        rating_updated_at = NOW()
    FROM (
        SELECT
            AVG(rating)::NUMERIC(3,2) AS avg_r,
            COUNT(*)                  AS cnt
        FROM reviews.reviews
        WHERE reviewee_type = 'item'
          AND reviewee_id   = v_item_id
    ) sub
    WHERE id = v_item_id;

    RETURN NULL;
END;
$$;

DO $$ BEGIN
    CREATE TRIGGER trg_update_item_rating
        AFTER INSERT OR UPDATE OR DELETE ON reviews.reviews
        FOR EACH ROW
        EXECUTE FUNCTION catalog.update_item_rating();
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ---------------------------------------------------------------------------
-- I-1: reviews.reviews — add item_id column + indexes
-- ---------------------------------------------------------------------------

DO $$ BEGIN
    ALTER TABLE reviews.reviews
        ADD COLUMN item_id UUID
            REFERENCES catalog.items(id);
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS idx_reviews_reviewee
    ON reviews.reviews(reviewee_type, reviewee_id);

CREATE INDEX IF NOT EXISTS idx_reviews_reviewer
    ON reviews.reviews(reviewer_id);

-- ---------------------------------------------------------------------------
-- I-2: booking.bookings — add missing indexes
-- ---------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_bookings_renter_id
    ON booking.bookings(renter_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_bookings_supplier_id
    ON booking.bookings(supplier_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_bookings_status
    ON booking.bookings(status)
    WHERE status NOT IN ('completed', 'cancelled');

-- ---------------------------------------------------------------------------
-- I-3: logistics.driver_locations — PostGIS geography column + spatial index
--       catalog.delivery_addresses — geography column + spatial index
-- ---------------------------------------------------------------------------

-- driver_locations: position column
DO $$ BEGIN
    ALTER TABLE logistics.driver_locations
        ADD COLUMN position GEOGRAPHY(POINT, 4326);
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

CREATE OR REPLACE FUNCTION logistics.set_driver_location_position()
    RETURNS TRIGGER
    LANGUAGE plpgsql
AS $$
BEGIN
    NEW.position := ST_SetSRID(ST_MakePoint(NEW.lng, NEW.lat), 4326)::GEOGRAPHY;
    RETURN NEW;
END;
$$;

DO $$ BEGIN
    CREATE TRIGGER trg_set_driver_location_position
        BEFORE INSERT ON logistics.driver_locations
        FOR EACH ROW
        EXECUTE FUNCTION logistics.set_driver_location_position();
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS idx_driver_locations_position
    ON logistics.driver_locations USING GIST(position);

-- delivery_addresses: location column (populated from lat/lng)
DO $$ BEGIN
    ALTER TABLE catalog.delivery_addresses
        ADD COLUMN location GEOGRAPHY(POINT, 4326);
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS idx_delivery_addresses_location
    ON catalog.delivery_addresses USING GIST(location);

-- ---------------------------------------------------------------------------
-- I-4: booking.bookings — snapshot fee config
-- ---------------------------------------------------------------------------

DO $$ BEGIN
    ALTER TABLE booking.bookings
        ADD COLUMN fee_config_id UUID
            REFERENCES payments.platform_fee_config(id);
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE booking.bookings
        ADD COLUMN platform_fee_percentage NUMERIC(5,4);
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

-- ---------------------------------------------------------------------------
-- I-5: booking.bookings — add currency_code
-- ---------------------------------------------------------------------------

DO $$ BEGIN
    ALTER TABLE booking.bookings
        ADD COLUMN currency_code CHAR(3) NOT NULL DEFAULT 'USD';
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

-- ---------------------------------------------------------------------------
-- I-6: catalog.delivery_addresses — add city_id FK
-- ---------------------------------------------------------------------------

DO $$ BEGIN
    ALTER TABLE catalog.delivery_addresses
        ADD COLUMN city_id UUID
            REFERENCES catalog.cities(id);
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

-- ---------------------------------------------------------------------------
-- I-7: logistics.deliveries — add missing indexes
-- ---------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_deliveries_booking_id
    ON logistics.deliveries(booking_id);

CREATE INDEX IF NOT EXISTS idx_deliveries_driver_id
    ON logistics.deliveries(driver_id, scheduled_date);

CREATE INDEX IF NOT EXISTS idx_deliveries_status
    ON logistics.deliveries(status)
    WHERE status IN ('unassigned', 'assigned', 'in_transit');

-- ---------------------------------------------------------------------------
-- I-8: payments.damage_claims — add structured evidence table
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS payments.damage_claim_evidence (
    id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    damage_claim_id  UUID        NOT NULL REFERENCES payments.damage_claims(id) ON DELETE CASCADE,
    submitted_by     UUID        NOT NULL REFERENCES identity.users(id),
    photo_url        TEXT        NOT NULL,
    caption          TEXT,
    submitted_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_damage_evidence_claim
    ON payments.damage_claim_evidence(damage_claim_id);

-- ---------------------------------------------------------------------------
-- I-9: Link admin.disputes ↔ payments.damage_claims
-- ---------------------------------------------------------------------------

DO $$ BEGIN
    ALTER TABLE admin.disputes
        ADD COLUMN damage_claim_id UUID
            REFERENCES payments.damage_claims(id);
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE payments.damage_claims
        ADD COLUMN dispute_id UUID
            REFERENCES admin.disputes(id);
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

-- ---------------------------------------------------------------------------
-- I-10: booking.booking_items — add per-item deposit snapshot + category_id
-- ---------------------------------------------------------------------------

DO $$ BEGIN
    ALTER TABLE booking.booking_items
        ADD COLUMN unit_deposit_amount NUMERIC(10,2) NOT NULL DEFAULT 0;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE booking.booking_items
        ADD COLUMN category_id UUID
            REFERENCES catalog.categories(id);
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

-- ---------------------------------------------------------------------------
-- I-11: notifications.notifications — add missing indexes
-- ---------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_notifications_user_id
    ON notifications.notifications(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_status_pending
    ON notifications.notifications(status)
    WHERE status = 'pending';

-- ---------------------------------------------------------------------------
-- I-12: identity.identity_verifications — add covering index
-- ---------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_id_verifications_user_status
    ON identity.identity_verifications(user_id, status, expires_at)
    WHERE status = 'approved';

-- ---------------------------------------------------------------------------
-- M-1: catalog.categories — add deposit_currency_code
-- ---------------------------------------------------------------------------

DO $$ BEGIN
    ALTER TABLE catalog.categories
        ADD COLUMN deposit_currency_code CHAR(3) NOT NULL DEFAULT 'USD';
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

-- ---------------------------------------------------------------------------
-- M-2: catalog.items — partial index for active items
-- ---------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_items_active_city_category
    ON catalog.items(city_id, category_id, daily_rate)
    WHERE is_active = true AND deleted_at IS NULL;

-- ---------------------------------------------------------------------------
-- M-3: identity.supplier_profiles + booking.bookings — cancellation policy versioning
-- ---------------------------------------------------------------------------

DO $$ BEGIN
    ALTER TABLE identity.supplier_profiles
        ADD COLUMN cancellation_policy_version INT NOT NULL DEFAULT 1;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE booking.bookings
        ADD COLUMN cancellation_policy_version INT;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

-- ---------------------------------------------------------------------------
-- M-4: logistics.delivery_slot_templates — clarify day_offset semantics
-- ---------------------------------------------------------------------------

DO $$ BEGIN
    ALTER TABLE logistics.delivery_slot_templates
        ADD COLUMN offset_reference TEXT NOT NULL DEFAULT 'booking_start'
            CONSTRAINT chk_slot_offset_reference
                CHECK (offset_reference IN ('booking_start', 'booking_end', 'confirmation'));
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

COMMENT ON COLUMN logistics.delivery_slot_templates.day_offset IS
    'Number of days relative to offset_reference date (negative = before, 0 = same day, positive = after)';

-- ---------------------------------------------------------------------------
-- M-5: payments.payments — add booking_item_id for item-level partial refunds
-- ---------------------------------------------------------------------------

DO $$ BEGIN
    ALTER TABLE payments.payments
        ADD COLUMN booking_item_id UUID
            REFERENCES booking.booking_items(id);
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

-- ---------------------------------------------------------------------------
-- M-6: booking.bookings — add review_window_expires_at + trigger
-- ---------------------------------------------------------------------------

DO $$ BEGIN
    ALTER TABLE booking.bookings
        ADD COLUMN review_window_expires_at TIMESTAMPTZ;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

CREATE OR REPLACE FUNCTION booking.set_review_window()
    RETURNS TRIGGER
    LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.status = 'completed' AND OLD.status <> 'completed' THEN
        NEW.review_window_expires_at := NOW() + INTERVAL '14 days';
    END IF;
    RETURN NEW;
END;
$$;

DO $$ BEGIN
    CREATE TRIGGER trg_set_review_window
        BEFORE UPDATE ON booking.bookings
        FOR EACH ROW
        EXECUTE FUNCTION booking.set_review_window();
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ---------------------------------------------------------------------------
-- M-7: admin.audit_log — add entity_key for text-PK entities
-- ---------------------------------------------------------------------------

DO $$ BEGIN
    ALTER TABLE admin.audit_log
        ADD COLUMN entity_key TEXT;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

-- ---------------------------------------------------------------------------
-- M-8: identity.driver_profiles — remove NOT NULL from phone + deprecation comment
-- ---------------------------------------------------------------------------

ALTER TABLE identity.driver_profiles
    ALTER COLUMN phone DROP NOT NULL;

COMMENT ON COLUMN identity.driver_profiles.phone IS
    'DEPRECATED: use identity.users.phone. Will be removed in migration 020.';

-- ---------------------------------------------------------------------------
-- M-9: booking.booking_items — add updated_at + trigger
-- ---------------------------------------------------------------------------

DO $$ BEGIN
    ALTER TABLE booking.booking_items
        ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TRIGGER trg_booking_items_set_updated_at
        BEFORE UPDATE ON booking.booking_items
        FOR EACH ROW
        EXECUTE FUNCTION set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ---------------------------------------------------------------------------
-- M-10: notifications.templates — add version + is_current, replace unique index
-- ---------------------------------------------------------------------------

DO $$ BEGIN
    ALTER TABLE notifications.templates
        ADD COLUMN version INT NOT NULL DEFAULT 1;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE notifications.templates
        ADD COLUMN is_current BOOLEAN NOT NULL DEFAULT TRUE;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DROP INDEX IF EXISTS uix_notifications_templates_event_channel_locale;

CREATE UNIQUE INDEX IF NOT EXISTS uix_notifications_templates_versioned
    ON notifications.templates(event_type, channel, locale, version);

CREATE INDEX IF NOT EXISTS idx_notifications_templates_current
    ON notifications.templates(event_type, channel, locale)
    WHERE is_current = TRUE;

-- =============================================================================
-- Summary of all changes applied by 013_schema_fixes.sql
-- =============================================================================
--
-- CRITICAL (6)
--   C-1  booking.booking_holds          : added status column (active/expired/consumed)
--                                          + covering partial index on (item_id, booking_date, expires_at)
--   C-2  catalog.item_availability_blocks: dropped uix_item_availability_blocks_item_date,
--                                          added booking_id FK (ON DELETE CASCADE),
--                                          added partial unique index uix_availability_blocks_source
--   C-3  booking.bookings               : created sequence booking.booking_ref_seq,
--                                          altered reference DEFAULT to 8-digit zero-padded GN-YYYY-XXXXXXXX
--   C-4  payments.payouts               : added damage_claim_cleared_at TIMESTAMPTZ,
--                                          added hold_reason TEXT
--   C-5  booking.bookings               : added BEFORE UPDATE trigger
--                                          enforce_delivery_address_on_confirm() — blocks
--                                          pending_payment→confirmed without delivery_address_id
--   C-6  catalog.items                  : added rating_updated_at TIMESTAMPTZ,
--                                          added AFTER INSERT/UPDATE/DELETE trigger on reviews.reviews
--                                          to recalculate avg_rating + review_count
--
-- IMPORTANT (12)
--   I-1  reviews.reviews                : added item_id UUID FK, indexes on reviewee + reviewer
--   I-2  booking.bookings               : indexes on (renter_id, created_at), (supplier_id, created_at),
--                                          partial index on active statuses
--   I-3  logistics.driver_locations     : added position GEOGRAPHY(POINT,4326),
--                                          BEFORE INSERT trigger set_driver_location_position(),
--                                          GIST index; catalog.delivery_addresses: added location
--                                          GEOGRAPHY(POINT,4326) + GIST index
--   I-4  booking.bookings               : added fee_config_id FK + platform_fee_percentage NUMERIC(5,4)
--   I-5  booking.bookings               : added currency_code CHAR(3) NOT NULL DEFAULT 'USD'
--   I-6  catalog.delivery_addresses     : added city_id FK → catalog.cities
--   I-7  logistics.deliveries           : indexes on booking_id, (driver_id, scheduled_date),
--                                          partial index on active statuses
--   I-8  payments.damage_claim_evidence : new table (id, damage_claim_id, submitted_by,
--                                          photo_url, caption, submitted_at) + index
--   I-9  admin.disputes / payments.damage_claims: cross-linked dispute_id / damage_claim_id FKs
--   I-10 booking.booking_items          : added unit_deposit_amount NUMERIC(10,2) DEFAULT 0,
--                                          added category_id FK → catalog.categories
--   I-11 notifications.notifications    : indexes on (user_id, created_at), partial on pending
--   I-12 identity.identity_verifications: covering partial index on (user_id, status, expires_at)
--                                          WHERE status = 'approved'
--
-- MINOR (10)
--   M-1  catalog.categories             : added deposit_currency_code CHAR(3) DEFAULT 'USD'
--   M-2  catalog.items                  : partial index idx_items_active_city_category
--   M-3  identity.supplier_profiles     : added cancellation_policy_version INT DEFAULT 1;
--          booking.bookings             : added cancellation_policy_version INT (snapshot)
--   M-4  logistics.delivery_slot_templates: added offset_reference TEXT with CHECK constraint,
--                                          added descriptive COMMENT on day_offset
--   M-5  payments.payments              : added booking_item_id FK → booking.booking_items
--   M-6  booking.bookings               : added review_window_expires_at TIMESTAMPTZ,
--                                          BEFORE UPDATE trigger set_review_window()
--   M-7  admin.audit_log                : added entity_key TEXT
--   M-8  identity.driver_profiles       : dropped NOT NULL from phone, added deprecation COMMENT
--   M-9  booking.booking_items          : added updated_at TIMESTAMPTZ DEFAULT NOW(),
--                                          wired existing set_updated_at() trigger
--   M-10 notifications.templates        : added version INT DEFAULT 1, is_current BOOLEAN DEFAULT TRUE,
--                                          dropped old unique index, new versioned unique index,
--                                          partial index for is_current lookups
--
-- Total: 28 issues addressed. File is idempotent — all DDL uses IF NOT EXISTS / IF EXISTS /
-- DO $$ EXCEPTION WHEN duplicate_* THEN NULL END $$ guards.
-- =============================================================================
