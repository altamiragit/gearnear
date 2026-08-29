-- Seed test accounts + a full booking→delivery chain for the driver portal.
-- Idempotent (fixed UUIDs + ON CONFLICT DO NOTHING). Safe to re-run.
--
-- Test logins (real bcrypt hashes via pgcrypto):
--   driver@test.com  / DriverPass123!   (driver, owned by the test supplier)
--   renter@test.com  / RenterPass123!   (renter — books the gear below)
--
-- Attaches to the seeded supplier 11111111-1111-0000-0000-000000000001 and its
-- 11 catalog items. Deliveries cover in_transit / assigned / completed /
-- unassigned so every tab in /driver/deliveries has content.

-- -----------------------------------------------------------------------
-- 1. Users (renter + driver) and their roles.

INSERT INTO identity.users (id, email, password_hash, full_name, phone, locale, timezone) VALUES
    ('33333333-0000-0000-0000-000000000001', 'renter@test.com',
     crypt('RenterPass123!', gen_salt('bf')), 'Riley Renter', '+1-555-0199', 'en-US', 'America/New_York'),
    ('22222222-0000-0000-0000-000000000001', 'driver@test.com',
     crypt('DriverPass123!', gen_salt('bf')), 'Dana Driver', '+1-555-0142', 'en-US', 'America/New_York')
ON CONFLICT (id) DO NOTHING;

INSERT INTO identity.user_role_assignments (user_id, role_id) VALUES
    ('33333333-0000-0000-0000-000000000001', 1),   -- renter
    ('22222222-0000-0000-0000-000000000001', 3)    -- driver
ON CONFLICT DO NOTHING;

-- 2. Driver profile, owned by the seeded supplier.
INSERT INTO identity.driver_profiles (id, user_id, supplier_id, phone, is_active)
SELECT '22222222-1111-0000-0000-000000000001',
       '22222222-0000-0000-0000-000000000001',
       '11111111-1111-0000-0000-000000000001',
       '+1-555-0142', TRUE
WHERE EXISTS (SELECT 1 FROM identity.supplier_profiles WHERE id = '11111111-1111-0000-0000-000000000001')
ON CONFLICT (id) DO NOTHING;

-- -----------------------------------------------------------------------
-- 3. Bookings from the renter to the supplier (New York), one item each.

INSERT INTO booking.bookings
    (id, renter_id, supplier_id, city_id, status, rental_start, rental_end,
     total_rental_amount, deposit_amount, delivery_fee)
VALUES
    ('bbbbbbbb-0000-0000-0000-000000000001', '33333333-0000-0000-0000-000000000001',
     '11111111-1111-0000-0000-000000000001', '00000000-0010-0000-0000-000000000001',
     'in_transit', CURRENT_DATE, CURRENT_DATE + 3, 96.00, 200.00, 0),
    ('bbbbbbbb-0000-0000-0000-000000000002', '33333333-0000-0000-0000-000000000001',
     '11111111-1111-0000-0000-000000000001', '00000000-0010-0000-0000-000000000001',
     'confirmed', CURRENT_DATE, CURRENT_DATE + 3, 135.00, 300.00, 0),
    ('bbbbbbbb-0000-0000-0000-000000000003', '33333333-0000-0000-0000-000000000001',
     '11111111-1111-0000-0000-000000000001', '00000000-0010-0000-0000-000000000001',
     'confirmed', CURRENT_DATE + 1, CURRENT_DATE + 4, 36.00, 50.00, 0),
    ('bbbbbbbb-0000-0000-0000-000000000004', '33333333-0000-0000-0000-000000000001',
     '11111111-1111-0000-0000-000000000001', '00000000-0010-0000-0000-000000000001',
     'active', CURRENT_DATE - 1, CURRENT_DATE + 2, 54.00, 120.00, 0),
    ('bbbbbbbb-0000-0000-0000-000000000005', '33333333-0000-0000-0000-000000000001',
     '11111111-1111-0000-0000-000000000001', '00000000-0010-0000-0000-000000000001',
     'active', CURRENT_DATE - 2, CURRENT_DATE + 2, 112.00, 150.00, 0)
ON CONFLICT (id) DO NOTHING;

INSERT INTO booking.booking_items
    (id, booking_id, item_id, item_title_snapshot, quantity, unit_daily_rate,
     rental_days, subtotal, unit_deposit_amount, category_id, created_at, updated_at)
VALUES
    ('bcbcbcbc-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001',
     'aaaaaaaa-0000-0000-0000-000000000003', 'LG 32" Ultrawide Monitor', 1, 32.00, 3, 96.00, 200.00,
     '00000000-0002-0000-0000-000000000001', NOW(), NOW()),
    ('bcbcbcbc-0000-0000-0000-000000000002', 'bbbbbbbb-0000-0000-0000-000000000002',
     'aaaaaaaa-0000-0000-0000-000000000004', 'Dual Monitor Setup (2x 27")', 1, 45.00, 3, 135.00, 300.00,
     '00000000-0002-0000-0000-000000000001', NOW(), NOW()),
    ('bcbcbcbc-0000-0000-0000-000000000003', 'bbbbbbbb-0000-0000-0000-000000000003',
     'aaaaaaaa-0000-0000-0000-000000000005', 'Ergonomic Keyboard + Mouse Bundle', 1, 12.00, 3, 36.00, 50.00,
     '00000000-0002-0000-0000-000000000003', NOW(), NOW()),
    ('bcbcbcbc-0000-0000-0000-000000000004', 'bbbbbbbb-0000-0000-0000-000000000004',
     'aaaaaaaa-0000-0000-0000-000000000006', 'Caldigit TS4 Thunderbolt 4 Dock', 1, 18.00, 3, 54.00, 120.00,
     '00000000-0002-0000-0000-000000000002', NOW(), NOW()),
    ('bcbcbcbc-0000-0000-0000-000000000005', 'bbbbbbbb-0000-0000-0000-000000000005',
     'aaaaaaaa-0000-0000-0000-000000000007', 'FlexiSpot Electric Standing Desk', 1, 28.00, 4, 112.00, 150.00,
     '00000000-0001-0000-0000-000000000003', NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- -----------------------------------------------------------------------
-- 4. One delivery/pickup per booking, spanning the driver-queue statuses.
--    address_snapshot keys match LogisticsService.QueryDeliveriesAsync.

INSERT INTO logistics.deliveries
    (id, booking_id, driver_id, type, status,
     scheduled_date, scheduled_window_start, scheduled_window_end,
     address_snapshot, completed_at, driver_notes)
VALUES
    ('dddddddd-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001',
     '22222222-1111-0000-0000-000000000001', 'delivery', 'in_transit',
     CURRENT_DATE, TIME '09:00', TIME '12:00',
     jsonb_build_object('name','The Standard High Line','line1','848 Washington St','line2','Room 1204',
                        'city','New York','postcode','10014','lat',40.7409,'lng',-74.0079,
                        'instructions','Guest checking in at 3pm — leave with the bell desk.'), NULL, NULL),
    ('dddddddd-0000-0000-0000-000000000002', 'bbbbbbbb-0000-0000-0000-000000000002',
     '22222222-1111-0000-0000-000000000001', 'delivery', 'assigned',
     CURRENT_DATE, TIME '12:00', TIME '15:00',
     jsonb_build_object('name','Ace Hotel New York','line1','20 W 29th St','line2','Suite 908',
                        'city','New York','postcode','10001','lat',40.7457,'lng',-73.9887,
                        'instructions','Ask for guest Marcus K. at the front desk.'), NULL, NULL),
    ('dddddddd-0000-0000-0000-000000000003', 'bbbbbbbb-0000-0000-0000-000000000003',
     '22222222-1111-0000-0000-000000000001', 'delivery', 'assigned',
     CURRENT_DATE + 1, TIME '09:00', TIME '12:00',
     jsonb_build_object('name','The Beekman','line1','123 Nassau St','line2','Room 502',
                        'city','New York','postcode','10038','lat',40.7113,'lng',-74.0065,
                        'instructions','Concierge will hold.'), NULL, NULL),
    ('dddddddd-0000-0000-0000-000000000004', 'bbbbbbbb-0000-0000-0000-000000000004',
     '22222222-1111-0000-0000-000000000001', 'delivery', 'completed',
     CURRENT_DATE - 1, TIME '09:00', TIME '12:00',
     jsonb_build_object('name','Pod Times Square','line1','400 W 42nd St','line2','Room 1710',
                        'city','New York','postcode','10036','lat',40.7580,'lng',-73.9925,
                        'instructions','Left with concierge.'), NOW() - INTERVAL '20 hours',
     'Delivered to front desk, signed for by concierge.'),
    ('dddddddd-0000-0000-0000-000000000005', 'bbbbbbbb-0000-0000-0000-000000000005',
     NULL, 'pickup', 'unassigned',
     CURRENT_DATE + 2, TIME '15:00', TIME '18:00',
     jsonb_build_object('name','citizenM New York Times Square','line1','218 W 50th St','line2','Room 730',
                        'city','New York','postcode','10019','lat',40.7614,'lng',-73.9845,
                        'instructions','Collect standing desk from room — guest checks out at noon.'), NULL, NULL)
ON CONFLICT (id) DO NOTHING;
