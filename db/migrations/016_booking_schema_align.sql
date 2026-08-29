-- Align booking.bookings to what the application layer expects.
-- Adds subtotal column (split out from total_rental_amount for fee breakdown)
-- and delivery text fields (hotel + address captured at checkout).

ALTER TABLE booking.bookings
    ADD COLUMN IF NOT EXISTS subtotal              NUMERIC(10,2),
    ADD COLUMN IF NOT EXISTS delivery_hotel_name   TEXT,
    ADD COLUMN IF NOT EXISTS delivery_address      TEXT;
