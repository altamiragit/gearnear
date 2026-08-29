-- Payout release date. Written from Payments:DepositReleaseDays at capture time;
-- the column was missing so the payout insert could never succeed.

ALTER TABLE payments.payouts
    ADD COLUMN IF NOT EXISTS scheduled_for TIMESTAMPTZ;
