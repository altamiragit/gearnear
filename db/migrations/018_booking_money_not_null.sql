-- Booking money columns were nullable while the entity maps them as non-nullable
-- decimal, so any row with a NULL threw InvalidCastException on read.
-- Backfill from real data, then make the NULL impossible.

UPDATE booking.bookings b
SET subtotal = COALESCE(
    (SELECT SUM(bi.subtotal) FROM booking.booking_items bi WHERE bi.booking_id = b.id),
    b.total_rental_amount,
    0)
WHERE b.subtotal IS NULL;

UPDATE booking.bookings b
SET platform_fee_amount = ROUND(
    COALESCE(b.subtotal, 0) * COALESCE(
        (SELECT fee_percentage FROM payments.platform_fee_config ORDER BY effective_from DESC LIMIT 1),
        0),
    2)
WHERE b.platform_fee_amount IS NULL;

UPDATE booking.bookings SET total_rental_amount = 0 WHERE total_rental_amount IS NULL;
UPDATE booking.bookings SET deposit_amount      = 0 WHERE deposit_amount      IS NULL;

ALTER TABLE booking.bookings
    ALTER COLUMN subtotal            SET DEFAULT 0,
    ALTER COLUMN total_rental_amount SET DEFAULT 0,
    ALTER COLUMN deposit_amount      SET DEFAULT 0,
    ALTER COLUMN platform_fee_amount SET DEFAULT 0;

ALTER TABLE booking.bookings
    ALTER COLUMN subtotal            SET NOT NULL,
    ALTER COLUMN total_rental_amount SET NOT NULL,
    ALTER COLUMN deposit_amount      SET NOT NULL,
    ALTER COLUMN platform_fee_amount SET NOT NULL;
