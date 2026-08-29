-- Notification templates (multi-channel, multi-locale) and outbound notification log.

CREATE TABLE IF NOT EXISTS notifications.templates (
    id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type  TEXT        NOT NULL,   -- e.g. 'booking.confirmed', 'delivery.in_transit'
    channel     TEXT        NOT NULL,
    locale      CHAR(5)     NOT NULL DEFAULT 'en-US',
    subject     TEXT,                   -- email only
    body_html   TEXT,                   -- email only
    body_text   TEXT,                   -- sms / push / email plain-text fallback
    is_active   BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_notifications_templates_channel
        CHECK (channel IN ('email', 'sms', 'push'))
);

CREATE UNIQUE INDEX IF NOT EXISTS uix_notifications_templates_event_channel_locale
    ON notifications.templates (event_type, channel, locale);

-- -----------------------------------------------------------------------
-- Outbound notification log. idempotency_key prevents duplicate sends
-- when Hangfire retries or webhooks fire the same event twice.

CREATE TABLE IF NOT EXISTS notifications.notifications (
    id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          UUID        NOT NULL REFERENCES identity.users (id),
    booking_id       UUID        REFERENCES booking.bookings (id),
    event_type       TEXT        NOT NULL,
    channel          TEXT        NOT NULL,
    payload          JSONB       NOT NULL DEFAULT '{}',
    status           TEXT        NOT NULL DEFAULT 'pending',
    sent_at          TIMESTAMPTZ,
    failed_reason    TEXT,
    idempotency_key  TEXT        NOT NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_notifications_channel
        CHECK (channel IN ('email', 'sms', 'push')),
    CONSTRAINT chk_notifications_status
        CHECK (status IN ('pending', 'sent', 'failed', 'bounced'))
);

CREATE UNIQUE INDEX IF NOT EXISTS uix_notifications_idempotency_key
    ON notifications.notifications (idempotency_key);

CREATE INDEX IF NOT EXISTS ix_notifications_user_created
    ON notifications.notifications (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS ix_notifications_status_pending
    ON notifications.notifications (status)
    WHERE status = 'pending';
