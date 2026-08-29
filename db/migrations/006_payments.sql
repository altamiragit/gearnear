-- Payments, damage claims, and supplier payouts.
-- All monetary values: NUMERIC(10,2). Currency codes: CHAR(3) ISO 4217.

-- -----------------------------------------------------------------------
-- Append-only fee config history. Never UPDATE rows; always INSERT a new row.
-- Active rate = SELECT ... WHERE effective_from <= NOW() ORDER BY effective_from DESC LIMIT 1.

CREATE TABLE IF NOT EXISTS payments.platform_fee_config (
    id               UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
    fee_percentage   NUMERIC(5,4)   NOT NULL,   -- e.g. 0.1500 = 15%
    effective_from   TIMESTAMPTZ    NOT NULL,
    created_by       UUID           REFERENCES identity.users (id),
    created_at       TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_platform_fee_config_percentage_range
        CHECK (fee_percentage > 0 AND fee_percentage < 1)
);

-- -----------------------------------------------------------------------
-- Immutable payment event ledger. One row per Stripe intent / transaction action.
-- Do not UPDATE rows; append new rows for refunds, captures, releases.

CREATE TABLE IF NOT EXISTS payments.payments (
    id               UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id       UUID           NOT NULL REFERENCES booking.bookings (id),
    type             TEXT           NOT NULL,
    stripe_intent_id TEXT,
    amount           NUMERIC(10,2)  NOT NULL,
    currency         CHAR(3)        NOT NULL DEFAULT 'USD',
    status           TEXT           NOT NULL DEFAULT 'pending',
    failure_reason   TEXT,
    captured_at      TIMESTAMPTZ,
    refunded_at      TIMESTAMPTZ,
    created_at       TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_payments_type
        CHECK (type IN (
            'rental_charge', 'delivery_charge', 'deposit_hold',
            'deposit_capture', 'deposit_release', 'damage_charge',
            'refund', 'platform_fee'
        )),
    CONSTRAINT chk_payments_status
        CHECK (status IN ('pending', 'succeeded', 'failed', 'refunded', 'cancelled')),
    CONSTRAINT chk_payments_amount_non_negative
        CHECK (amount >= 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS uix_payments_stripe_intent_id
    ON payments.payments (stripe_intent_id)
    WHERE stripe_intent_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS ix_payments_booking_id   ON payments.payments (booking_id);
CREATE INDEX IF NOT EXISTS ix_payments_status_created ON payments.payments (status, created_at);

-- -----------------------------------------------------------------------
-- Damage claims raised by supplier after return. 48-hour window enforced by app.
-- evidence_photos: JSONB array of {url, uploaded_at}.

CREATE TABLE IF NOT EXISTS payments.damage_claims (
    id                   UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id           UUID           NOT NULL REFERENCES booking.bookings (id),
    opened_by            UUID           NOT NULL REFERENCES identity.users (id),
    description          TEXT           NOT NULL,
    evidence_photos      JSONB          NOT NULL DEFAULT '[]',
    claimed_amount       NUMERIC(10,2)  NOT NULL,
    status               TEXT           NOT NULL DEFAULT 'open',
    renter_response      TEXT,
    admin_ruling_amount  NUMERIC(10,2),
    admin_ruling_note    TEXT,
    ruled_by             UUID           REFERENCES identity.users (id),
    resolved_at          TIMESTAMPTZ,
    claim_deadline       TIMESTAMPTZ,
    created_at           TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_damage_claims_status
        CHECK (status IN ('open', 'renter_responded', 'admin_ruling', 'resolved')),
    CONSTRAINT chk_damage_claims_claimed_amount_positive
        CHECK (claimed_amount > 0),
    CONSTRAINT chk_damage_claims_ruling_amount_non_negative
        CHECK (admin_ruling_amount IS NULL OR admin_ruling_amount >= 0)
);

CREATE INDEX IF NOT EXISTS ix_damage_claims_booking_id ON payments.damage_claims (booking_id);
CREATE INDEX IF NOT EXISTS ix_damage_claims_status
    ON payments.damage_claims (status)
    WHERE status NOT IN ('resolved');

-- -----------------------------------------------------------------------
-- Supplier payouts via Stripe Connect transfers.
-- net_amount = gross_amount - platform_fee (enforced by DB constraint + app layer).

CREATE TABLE IF NOT EXISTS payments.payouts (
    id                 UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id        UUID           NOT NULL REFERENCES identity.supplier_profiles (id),
    booking_id         UUID           NOT NULL REFERENCES booking.bookings (id),
    gross_amount       NUMERIC(10,2)  NOT NULL,
    platform_fee       NUMERIC(10,2)  NOT NULL,
    net_amount         NUMERIC(10,2)  NOT NULL,
    stripe_transfer_id TEXT,
    status             TEXT           NOT NULL DEFAULT 'pending',
    paid_at            TIMESTAMPTZ,
    created_at         TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_payouts_status
        CHECK (status IN ('pending', 'processing', 'paid', 'failed', 'on_hold')),
    CONSTRAINT chk_payouts_amounts_non_negative
        CHECK (gross_amount >= 0 AND platform_fee >= 0 AND net_amount >= 0),
    CONSTRAINT chk_payouts_net_equals_gross_minus_fee
        CHECK (net_amount = gross_amount - platform_fee)
);

CREATE INDEX IF NOT EXISTS ix_payouts_supplier_id ON payments.payouts (supplier_id, status);
CREATE INDEX IF NOT EXISTS ix_payouts_booking_id  ON payments.payouts (booking_id);
