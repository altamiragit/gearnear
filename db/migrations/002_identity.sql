-- Core user identity, roles, auth tokens, and ID verification.
-- All timestamps are TIMESTAMPTZ (UTC). PKs are UUID via gen_random_uuid().

CREATE TABLE IF NOT EXISTS identity.users (
    id                   UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    email                TEXT        NOT NULL,
    password_hash        TEXT,                          -- NULL for OAuth-only accounts
    full_name            TEXT        NOT NULL,
    phone                TEXT,
    profile_photo_url    TEXT,
    stripe_customer_id   TEXT,                          -- Stripe customer object ID
    locale               CHAR(5)     NOT NULL DEFAULT 'en-US',
    timezone             TEXT        NOT NULL DEFAULT 'UTC',
    sms_opt_in           BOOLEAN     NOT NULL DEFAULT FALSE,
    email_verified_at    TIMESTAMPTZ,
    phone_verified_at    TIMESTAMPTZ,
    suspended_at         TIMESTAMPTZ,
    suspension_reason    TEXT,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at           TIMESTAMPTZ                    -- soft delete
);

CREATE UNIQUE INDEX IF NOT EXISTS uix_users_email
    ON identity.users (email)
    WHERE deleted_at IS NULL;   -- allows re-registration of a soft-deleted email

-- -----------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS identity.roles (
    id   SMALLINT PRIMARY KEY,
    name TEXT     NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS uix_roles_name ON identity.roles (name);

-- -----------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS identity.user_role_assignments (
    user_id    UUID        NOT NULL REFERENCES identity.users (id) ON DELETE CASCADE,
    role_id    SMALLINT    NOT NULL REFERENCES identity.roles (id),
    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    granted_by UUID        REFERENCES identity.users (id),   -- NULL = system/seed
    PRIMARY KEY (user_id, role_id)
);

CREATE INDEX IF NOT EXISTS ix_user_role_assignments_user_id
    ON identity.user_role_assignments (user_id);

-- -----------------------------------------------------------------------
-- Refresh tokens: store hash only, never plaintext.

CREATE TABLE IF NOT EXISTS identity.refresh_tokens (
    id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID        NOT NULL REFERENCES identity.users (id) ON DELETE CASCADE,
    token_hash TEXT        NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uix_refresh_tokens_token_hash
    ON identity.refresh_tokens (token_hash);

CREATE INDEX IF NOT EXISTS ix_refresh_tokens_user_id
    ON identity.refresh_tokens (user_id);

-- -----------------------------------------------------------------------
-- Identity document verification (Stripe Identity, Persona, etc.)
-- status is stored as TEXT with a CHECK rather than a PG enum so that
-- adding new states is a non-locking migration (no ALTER TYPE ... ADD VALUE).

CREATE TABLE IF NOT EXISTS identity.identity_verifications (
    id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID        NOT NULL REFERENCES identity.users (id) ON DELETE CASCADE,
    status       TEXT        NOT NULL DEFAULT 'pending',
    provider     TEXT,                   -- e.g. 'stripe_identity', 'persona'
    provider_ref TEXT,                   -- provider's session/report ID
    id_type      TEXT,                   -- 'passport', 'driving_license', etc.
    verified_at  TIMESTAMPTZ,
    expires_at   TIMESTAMPTZ,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_identity_verifications_status
        CHECK (status IN ('pending', 'approved', 'rejected', 'expired'))
);

CREATE INDEX IF NOT EXISTS ix_identity_verifications_user_id
    ON identity.identity_verifications (user_id);
