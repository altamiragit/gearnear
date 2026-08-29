-- Supplier and driver profiles, serviceable cities, and saved delivery addresses.
-- catalog.cities is created here (before catalog items) so that supplier_profiles
-- can FK into it; catalog.items FKs back the same table.

CREATE TABLE IF NOT EXISTS catalog.cities (
    id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    name           TEXT        NOT NULL,
    country_code   CHAR(2)     NOT NULL,
    timezone       TEXT        NOT NULL,   -- IANA tz, e.g. 'America/New_York'
    is_serviceable BOOLEAN     NOT NULL DEFAULT FALSE,
    lat            NUMERIC(9,6),
    lng            NUMERIC(9,6),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_cities_is_serviceable ON catalog.cities (is_serviceable);

-- -----------------------------------------------------------------------
-- Supplier business profiles (one per user with the 'supplier' role).

CREATE TABLE IF NOT EXISTS identity.supplier_profiles (
    id                          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                     UUID        NOT NULL REFERENCES identity.users (id) ON DELETE CASCADE,
    business_name               TEXT        NOT NULL,
    description                 TEXT,
    logo_url                    TEXT,
    city_id                     UUID        REFERENCES catalog.cities (id),
    currency_code               CHAR(3)     NOT NULL DEFAULT 'USD',
    stripe_connect_account_id   TEXT,       -- Stripe Connect express/standard account
    verification_level          TEXT        NOT NULL DEFAULT 'basic',
    cancellation_policy         JSONB,      -- snapshot of policy terms at signup
    service_radius_km           INT         NOT NULL DEFAULT 25,
    response_time_minutes       INT,        -- average response time, shown on listing
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_supplier_profiles_verification_level
        CHECK (verification_level IN ('basic', 'standard', 'premium'))
);

CREATE UNIQUE INDEX IF NOT EXISTS uix_supplier_profiles_user_id
    ON identity.supplier_profiles (user_id);

CREATE INDEX IF NOT EXISTS ix_supplier_profiles_city_id
    ON identity.supplier_profiles (city_id);

-- -----------------------------------------------------------------------
-- Driver profiles. A driver is always associated with one supplier.

CREATE TABLE IF NOT EXISTS identity.driver_profiles (
    id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID        NOT NULL REFERENCES identity.users (id) ON DELETE CASCADE,
    supplier_id UUID        NOT NULL REFERENCES identity.supplier_profiles (id),
    phone       TEXT        NOT NULL,
    is_active   BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uix_driver_profiles_user_id
    ON identity.driver_profiles (user_id);

CREATE INDEX IF NOT EXISTS ix_driver_profiles_supplier_id
    ON identity.driver_profiles (supplier_id);

-- -----------------------------------------------------------------------
-- Saved delivery addresses (hotels, serviced apartments, conference venues, etc.)
-- Renters can save multiple addresses; each booking references one.

CREATE TABLE IF NOT EXISTS catalog.delivery_addresses (
    id                   UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    renter_id            UUID        NOT NULL REFERENCES identity.users (id) ON DELETE CASCADE,
    name                 TEXT        NOT NULL,   -- hotel/venue display name
    address_line1        TEXT        NOT NULL,
    address_line2        TEXT,
    city                 TEXT        NOT NULL,
    country_code         CHAR(2),
    postcode             TEXT,
    lat                  NUMERIC(9,6),
    lng                  NUMERIC(9,6),
    special_instructions TEXT,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_delivery_addresses_renter_id
    ON catalog.delivery_addresses (renter_id);
