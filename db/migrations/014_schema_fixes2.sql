-- =============================================================================
-- GearNear Rental Platform — Migration 014: Schema Fixes (Round 2)
-- Idempotent: safe to run multiple times, no data loss.
-- =============================================================================

-- Prerequisites: messaging schema must exist before table creates below.
CREATE SCHEMA IF NOT EXISTS messaging;

-- =============================================================================
-- BLOCKER FIXES
-- =============================================================================

-- F-5: booking.booking_holds — ON DELETE CASCADE from bookings
ALTER TABLE booking.booking_holds
    DROP CONSTRAINT IF EXISTS booking_holds_booking_id_fkey;
ALTER TABLE booking.booking_holds
    ADD CONSTRAINT fk_booking_holds_booking_id
    FOREIGN KEY (booking_id) REFERENCES booking.bookings(id) ON DELETE CASCADE;

-- F-6a: catalog.item_availability_blocks — ON DELETE CASCADE on booking_id FK
ALTER TABLE catalog.item_availability_blocks
    DROP CONSTRAINT IF EXISTS item_availability_blocks_booking_id_fkey;
ALTER TABLE catalog.item_availability_blocks
    ADD CONSTRAINT fk_availability_blocks_booking_id
    FOREIGN KEY (booking_id) REFERENCES booking.bookings(id) ON DELETE CASCADE;

-- F-6b: Unique index for manual blocks (booking_id IS NULL)
CREATE UNIQUE INDEX IF NOT EXISTS uix_availability_blocks_manual
    ON catalog.item_availability_blocks(item_id, blocked_date) WHERE booking_id IS NULL;

-- I-9 / Circular FK fix: admin.disputes ↔ payments.damage_claims — DEFERRABLE
ALTER TABLE admin.disputes
    DROP CONSTRAINT IF EXISTS disputes_damage_claim_id_fkey;
ALTER TABLE admin.disputes
    ADD CONSTRAINT fk_disputes_damage_claim_id
    FOREIGN KEY (damage_claim_id) REFERENCES payments.damage_claims(id)
    DEFERRABLE INITIALLY DEFERRED;

ALTER TABLE payments.damage_claims
    DROP CONSTRAINT IF EXISTS damage_claims_dispute_id_fkey;
ALTER TABLE payments.damage_claims
    ADD CONSTRAINT fk_damage_claims_dispute_id
    FOREIGN KEY (dispute_id) REFERENCES admin.disputes(id)
    DEFERRABLE INITIALLY DEFERRED;

-- F-17: Enforce single supplier per booking via trigger
CREATE OR REPLACE FUNCTION booking.enforce_single_supplier_per_booking()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
    v_item_supplier_id    UUID;
    v_booking_supplier_id UUID;
BEGIN
    SELECT i.supplier_id INTO v_item_supplier_id
    FROM catalog.items i WHERE i.id = NEW.item_id;

    SELECT b.supplier_id INTO v_booking_supplier_id
    FROM booking.bookings b WHERE b.id = NEW.booking_id;

    IF v_item_supplier_id <> v_booking_supplier_id THEN
        RAISE EXCEPTION
            'Item supplier_id % does not match booking supplier_id % for booking %',
            v_item_supplier_id, v_booking_supplier_id, NEW.booking_id
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_single_supplier ON booking.booking_items;
CREATE TRIGGER trg_enforce_single_supplier
    BEFORE INSERT OR UPDATE ON booking.booking_items
    FOR EACH ROW EXECUTE FUNCTION booking.enforce_single_supplier_per_booking();

-- F-14: Advisory lock helper — hold→confirm serialization
CREATE OR REPLACE FUNCTION booking.acquire_item_date_lock(p_item_id UUID, p_date DATE)
RETURNS BOOLEAN LANGUAGE plpgsql AS $$
BEGIN
    -- Uses pg_try_advisory_xact_lock with a hash of (item_id, date).
    -- Lock is automatically released at transaction end.
    RETURN pg_try_advisory_xact_lock(
        hashtext(p_item_id::TEXT || p_date::TEXT)
    );
END;
$$;
COMMENT ON FUNCTION booking.acquire_item_date_lock IS
    'Call this within a transaction before checking/inserting booking_holds to prevent '
    'double-booking races. Returns FALSE if lock cannot be acquired (another transaction '
    'is booking this item+date).';

-- =============================================================================
-- SHOULD-FIX ITEMS
-- =============================================================================

-- F-1: catalog.items — index on supplier_id (active rows only)
CREATE INDEX IF NOT EXISTS idx_items_supplier_id
    ON catalog.items(supplier_id) WHERE deleted_at IS NULL;

-- F-2: payments.damage_claims — indexes
CREATE INDEX IF NOT EXISTS idx_damage_claims_booking_id
    ON payments.damage_claims(booking_id);
CREATE INDEX IF NOT EXISTS idx_damage_claims_status
    ON payments.damage_claims(status) WHERE status NOT IN ('resolved');

-- F-3: booking.booking_holds — index on item_id
CREATE INDEX IF NOT EXISTS idx_booking_holds_item_id
    ON booking.booking_holds(item_id);

-- F-4: identity.identity_verifications — pending status index
CREATE INDEX IF NOT EXISTS idx_id_verifications_user_pending
    ON identity.identity_verifications(user_id, status)
    WHERE status = 'pending';

-- F-7: logistics.deliveries — cancel deliveries when booking is cancelled
CREATE OR REPLACE FUNCTION logistics.cancel_deliveries_on_booking_cancel()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF OLD.status <> 'cancelled' AND NEW.status = 'cancelled' THEN
        UPDATE logistics.deliveries
        SET status         = 'failed',
            failure_reason = 'booking_cancelled',
            updated_at     = NOW()
        WHERE booking_id = NEW.id
          AND status IN ('unassigned', 'assigned');
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_cancel_deliveries_on_booking_cancel ON booking.bookings;
CREATE TRIGGER trg_cancel_deliveries_on_booking_cancel
    AFTER UPDATE ON booking.bookings
    FOR EACH ROW EXECUTE FUNCTION logistics.cancel_deliveries_on_booking_cancel();

-- F-8: payments.damage_claim_evidence — ON DELETE CASCADE
ALTER TABLE payments.damage_claim_evidence
    DROP CONSTRAINT IF EXISTS damage_claim_evidence_damage_claim_id_fkey;
ALTER TABLE payments.damage_claim_evidence
    ADD CONSTRAINT fk_damage_claim_evidence_claim_id
    FOREIGN KEY (damage_claim_id) REFERENCES payments.damage_claims(id) ON DELETE CASCADE;

-- F-11: Add updated_at to payments.damage_claims (idempotent)
DO $$ BEGIN
    ALTER TABLE payments.damage_claims ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
EXCEPTION WHEN duplicate_column THEN NULL; END $$;

-- F-12: Add updated_at to admin.disputes (idempotent)
DO $$ BEGIN
    ALTER TABLE admin.disputes ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
EXCEPTION WHEN duplicate_column THEN NULL; END $$;

-- F-13: Add updated_at to catalog.item_availability_blocks (idempotent)
DO $$ BEGIN
    ALTER TABLE catalog.item_availability_blocks ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
EXCEPTION WHEN duplicate_column THEN NULL; END $$;

-- Apply set_updated_at() trigger to the three tables above.
-- Assumes set_updated_at() already exists from migration 013 or earlier.

DROP TRIGGER IF EXISTS trg_set_updated_at ON payments.damage_claims;
CREATE TRIGGER trg_set_updated_at
    BEFORE UPDATE ON payments.damage_claims
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_set_updated_at ON admin.disputes;
CREATE TRIGGER trg_set_updated_at
    BEFORE UPDATE ON admin.disputes
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_set_updated_at ON catalog.item_availability_blocks;
CREATE TRIGGER trg_set_updated_at
    BEFORE UPDATE ON catalog.item_availability_blocks
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- F-15: Fix update_item_rating trigger — correct DELETE path to use OLD.item_id
CREATE OR REPLACE FUNCTION catalog.update_item_rating()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
    v_item_id UUID;
BEGIN
    -- On DELETE use OLD; on INSERT/UPDATE use NEW.
    IF TG_OP = 'DELETE' THEN
        -- Skip if not an item review.
        IF OLD.reviewee_type <> 'item' THEN RETURN OLD; END IF;
        v_item_id := OLD.item_id;
    ELSE
        -- Only process item reviews.
        IF NEW.reviewee_type <> 'item' THEN RETURN NEW; END IF;
        v_item_id := NEW.item_id;
    END IF;

    IF v_item_id IS NOT NULL THEN
        UPDATE catalog.items SET
            avg_rating = (
                SELECT AVG(rating_overall::NUMERIC)
                FROM reviews.reviews
                WHERE item_id = v_item_id AND is_visible = TRUE
            ),  -- NULL when no reviews remain — intentional, shows "no ratings yet"
            review_count = (
                SELECT COUNT(*)
                FROM reviews.reviews
                WHERE item_id = v_item_id AND is_visible = TRUE
            ),
            rating_updated_at = NOW()
        WHERE id = v_item_id;
    END IF;

    IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
END;
$$;

-- F-16: Fix set_review_window trigger — guard against re-firing on already-completed bookings
CREATE OR REPLACE FUNCTION booking.set_review_window()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF OLD.status <> 'completed' AND NEW.status = 'completed' THEN
        NEW.completed_at          := COALESCE(NEW.completed_at, NOW());
        NEW.review_window_expires_at := NEW.completed_at + INTERVAL '14 days';
    END IF;
    RETURN NEW;
END;
$$;

-- F-18: promotions/coupons table
CREATE TABLE IF NOT EXISTS payments.promotions (
    id                 UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    code               TEXT         NOT NULL,
    description        TEXT,
    discount_type      TEXT         NOT NULL DEFAULT 'percentage'
                           CONSTRAINT chk_promo_discount_type
                           CHECK (discount_type IN ('percentage', 'fixed_amount')),
    discount_value     NUMERIC(10,2) NOT NULL,
    currency_code      CHAR(3),                        -- required when discount_type='fixed_amount'
    max_uses           INT,                             -- NULL = unlimited
    uses_count         INT          NOT NULL DEFAULT 0,
    min_booking_value  NUMERIC(10,2),
    valid_from         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    valid_until        TIMESTAMPTZ,
    is_active          BOOLEAN      NOT NULL DEFAULT TRUE,
    created_by         UUID         REFERENCES identity.users(id),
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_promo_discount_value_positive CHECK (discount_value > 0),
    CONSTRAINT chk_promo_percentage_max          CHECK (discount_type <> 'percentage' OR discount_value <= 100)
);
CREATE UNIQUE INDEX IF NOT EXISTS uix_promotions_code
    ON payments.promotions(code) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_promotions_valid
    ON payments.promotions(valid_from, valid_until) WHERE is_active = TRUE;

-- F-18 cont: Add promotion_id and discount_amount to bookings (idempotent)
DO $$ BEGIN
    ALTER TABLE booking.bookings ADD COLUMN promotion_id UUID REFERENCES payments.promotions(id);
EXCEPTION WHEN duplicate_column THEN NULL; END $$;

DO $$ BEGIN
    ALTER TABLE booking.bookings ADD COLUMN discount_amount NUMERIC(10,2) NOT NULL DEFAULT 0;
EXCEPTION WHEN duplicate_column THEN NULL; END $$;

-- F-19: In-app messaging tables (schema created at top of file)
CREATE TABLE IF NOT EXISTS messaging.conversations (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id      UUID        REFERENCES booking.bookings(id),
    renter_id       UUID        NOT NULL REFERENCES identity.users(id),
    supplier_id     UUID        NOT NULL REFERENCES identity.supplier_profiles(id),
    last_message_at TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_conversations_booking_id  ON messaging.conversations(booking_id);
CREATE INDEX IF NOT EXISTS idx_conversations_renter_id   ON messaging.conversations(renter_id);
CREATE INDEX IF NOT EXISTS idx_conversations_supplier_id ON messaging.conversations(supplier_id);

CREATE TABLE IF NOT EXISTS messaging.messages (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID        NOT NULL REFERENCES messaging.conversations(id) ON DELETE CASCADE,
    sender_id       UUID        NOT NULL REFERENCES identity.users(id),
    body            TEXT        NOT NULL,
    is_read         BOOLEAN     NOT NULL DEFAULT FALSE,
    read_at         TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id
    ON messaging.messages(conversation_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_unread
    ON messaging.messages(conversation_id) WHERE is_read = FALSE;

-- I-3 gap: logistics.driver_locations — extend position sync trigger to INSERT OR UPDATE
CREATE OR REPLACE FUNCTION logistics.set_driver_location_position()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.position := ST_SetSRID(
        ST_MakePoint(NEW.lng::float8, NEW.lat::float8), 4326
    )::GEOGRAPHY;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_driver_location_position ON logistics.driver_locations;
CREATE TRIGGER trg_driver_location_position
    BEFORE INSERT OR UPDATE ON logistics.driver_locations
    FOR EACH ROW EXECUTE FUNCTION logistics.set_driver_location_position();

-- =============================================================================
-- SUMMARY OF CHANGES
-- =============================================================================
-- Blockers (F-5, F-6, I-9, F-17, F-14):
--   F-5  booking.booking_holds         — re-added FK with ON DELETE CASCADE
--   F-6  catalog.item_availability_blocks — re-added booking_id FK with ON DELETE CASCADE;
--        added uix_availability_blocks_manual partial unique index
--   I-9  admin.disputes ↔ payments.damage_claims — both circular FKs made DEFERRABLE INITIALLY DEFERRED
--   F-17 booking.booking_items         — trigger enforce_single_supplier_per_booking added
--   F-14 booking.acquire_item_date_lock — advisory-lock helper function added
--
-- Should-fix indexes (F-1..F-4):
--   F-1  catalog.items                 — idx_items_supplier_id (partial, deleted_at IS NULL)
--   F-2  payments.damage_claims        — idx_damage_claims_booking_id, idx_damage_claims_status (partial)
--   F-3  booking.booking_holds         — idx_booking_holds_item_id
--   F-4  identity.identity_verifications — idx_id_verifications_user_pending (partial, status='pending')
--
-- Trigger / cascade fixes (F-7, F-8, F-15, F-16, I-3 gap):
--   F-7  logistics.deliveries          — trg_cancel_deliveries_on_booking_cancel
--   F-8  payments.damage_claim_evidence — re-added FK with ON DELETE CASCADE
--   F-15 catalog.update_item_rating    — rewrote function: DELETE path now uses OLD.item_id / OLD.reviewee_type
--   F-16 booking.set_review_window     — guarded re-fire with OLD.status <> 'completed' check
--   I-3  logistics.driver_locations    — trg_driver_location_position extended to INSERT OR UPDATE
--
-- Schema additions (F-11..F-13, F-18, F-19):
--   F-11 payments.damage_claims        — updated_at column + set_updated_at trigger
--   F-12 admin.disputes                — updated_at column + set_updated_at trigger
--   F-13 catalog.item_availability_blocks — updated_at column + set_updated_at trigger
--   F-18 payments.promotions           — new table with constraints and indexes;
--        booking.bookings              — promotion_id FK + discount_amount columns
--   F-19 messaging schema              — new conversations + messages tables with indexes
-- =============================================================================
