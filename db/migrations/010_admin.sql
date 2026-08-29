-- Admin tooling: dispute resolution, append-only audit log, platform config, feature flags.

CREATE TABLE IF NOT EXISTS admin.disputes (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id      UUID        NOT NULL REFERENCES booking.bookings (id),
    opened_by       UUID        NOT NULL REFERENCES identity.users (id),
    reason          TEXT        NOT NULL,
    status          TEXT        NOT NULL DEFAULT 'open',
    resolution_note TEXT,
    resolved_by     UUID        REFERENCES identity.users (id),
    resolved_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_disputes_status
        CHECK (status IN (
            'open', 'under_review', 'resolved_renter',
            'resolved_supplier', 'resolved_split', 'escalated'
        ))
);

CREATE INDEX IF NOT EXISTS ix_disputes_booking_id ON admin.disputes (booking_id);
CREATE INDEX IF NOT EXISTS ix_disputes_status
    ON admin.disputes (status)
    WHERE status NOT IN ('resolved_renter', 'resolved_supplier', 'resolved_split');

-- -----------------------------------------------------------------------
-- Immutable audit log. Never UPDATE or DELETE rows.
-- old_value / new_value: full JSON snapshots for point-in-time forensics.

CREATE TABLE IF NOT EXISTS admin.audit_log (
    id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id     UUID        REFERENCES identity.users (id),  -- NULL = system/cron job
    action       TEXT        NOT NULL,       -- e.g. 'booking.status_changed', 'user.suspended'
    entity_type  TEXT        NOT NULL,       -- e.g. 'booking', 'user', 'item'
    entity_id    UUID,
    old_value    JSONB,
    new_value    JSONB,
    ip_address   INET,
    user_agent   TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_audit_log_actor_created
    ON admin.audit_log (actor_id, created_at DESC)
    WHERE actor_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS ix_audit_log_entity
    ON admin.audit_log (entity_type, entity_id, created_at DESC);

-- -----------------------------------------------------------------------
-- Runtime-adjustable key/value config. Use feature_flags for boolean toggles.

CREATE TABLE IF NOT EXISTS admin.platform_config (
    key         TEXT        PRIMARY KEY,
    value       JSONB       NOT NULL,
    description TEXT,
    updated_by  UUID        REFERENCES identity.users (id),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin.feature_flags (
    key         TEXT        PRIMARY KEY,
    is_enabled  BOOLEAN     NOT NULL DEFAULT FALSE,
    description TEXT,
    updated_by  UUID        REFERENCES identity.users (id),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
