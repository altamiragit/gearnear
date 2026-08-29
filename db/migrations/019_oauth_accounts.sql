-- Google/Apple sign-in links. IdentityDbContext has always mapped this table but
-- it was never created, so any OAuth login failed with 42P01.

CREATE TABLE IF NOT EXISTS identity.oauth_accounts (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          UUID        NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
    provider         TEXT        NOT NULL,
    provider_user_id TEXT        NOT NULL,
    provider_email   TEXT,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_oauth_accounts_provider CHECK (provider IN ('google', 'apple'))
);

-- One local account per provider identity; also the lookup path on sign-in.
CREATE UNIQUE INDEX IF NOT EXISTS ix_oauth_accounts_provider_user
    ON identity.oauth_accounts (provider, provider_user_id);

CREATE INDEX IF NOT EXISTS ix_oauth_accounts_user_id
    ON identity.oauth_accounts (user_id);
