-- Seed data for GearNear. All INSERTs use ON CONFLICT DO NOTHING for idempotency.

-- Roles
INSERT INTO identity.roles (id, name) VALUES
    (1, 'renter'),
    (2, 'supplier'),
    (3, 'driver'),
    (4, 'admin')
ON CONFLICT DO NOTHING;

-- Top-level categories
INSERT INTO catalog.categories (id, name, slug, display_order, deposit_minimum, is_active) VALUES
    ('00000000-0001-0000-0000-000000000001', 'Baby & Family',          'baby-family',        1,  0,   TRUE),
    ('00000000-0001-0000-0000-000000000002', 'Work & Productivity',    'work-productivity',  2,  0,   TRUE),
    ('00000000-0001-0000-0000-000000000003', 'Ergonomics & Furniture', 'ergonomics',         3,  50,  TRUE),
    ('00000000-0001-0000-0000-000000000004', 'Photography & Video',    'photography',        4,  100, TRUE),
    ('00000000-0001-0000-0000-000000000005', 'Sports & Outdoor',       'sports-outdoor',     5,  25,  TRUE),
    ('00000000-0001-0000-0000-000000000006', 'Audio & Presentation',   'audio-presentation', 6,  50,  TRUE),
    ('00000000-0001-0000-0000-000000000007', 'Kitchen',                'kitchen',            7,  0,   TRUE)
ON CONFLICT DO NOTHING;

-- Sub-categories: Work & Productivity
INSERT INTO catalog.categories (id, parent_id, name, slug, display_order, deposit_minimum, is_active) VALUES
    ('00000000-0002-0000-0000-000000000001', '00000000-0001-0000-0000-000000000002', 'Monitors',         'monitors',        1, 50, TRUE),
    ('00000000-0002-0000-0000-000000000002', '00000000-0001-0000-0000-000000000002', 'Docking Stations', 'docking-stations',2, 25, TRUE),
    ('00000000-0002-0000-0000-000000000003', '00000000-0001-0000-0000-000000000002', 'Keyboards & Mice', 'keyboards-mice',  3, 10, TRUE)
ON CONFLICT DO NOTHING;

-- Sub-categories: Baby & Family
INSERT INTO catalog.categories (id, parent_id, name, slug, display_order, deposit_minimum, requires_id_verify_above, is_active) VALUES
    ('00000000-0002-0000-0000-000000000004', '00000000-0001-0000-0000-000000000001', 'Strollers',   'strollers',  1, 50,  200, TRUE),
    ('00000000-0002-0000-0000-000000000005', '00000000-0001-0000-0000-000000000001', 'High Chairs', 'high-chairs',2, 25, NULL, TRUE),
    ('00000000-0002-0000-0000-000000000006', '00000000-0001-0000-0000-000000000001', 'Car Seats',   'car-seats',  3, 75,  100, TRUE),
    ('00000000-0002-0000-0000-000000000007', '00000000-0001-0000-0000-000000000001', 'Cots & Cribs','cots-cribs', 4, 50,  150, TRUE)
ON CONFLICT DO NOTHING;

-- Cities
INSERT INTO catalog.cities (id, name, country_code, timezone, is_serviceable, lat, lng) VALUES
    ('00000000-0010-0000-0000-000000000001', 'New York', 'US', 'America/New_York',   TRUE,  40.712776, -74.005974),
    ('00000000-0010-0000-0000-000000000002', 'London',   'GB', 'Europe/London',      TRUE,  51.507351,  -0.127758),
    ('00000000-0010-0000-0000-000000000003', 'Sydney',   'AU', 'Australia/Sydney',   FALSE,-33.868820, 151.209290),
    ('00000000-0010-0000-0000-000000000004', 'Toronto',  'CA', 'America/Toronto',    FALSE, 43.653226, -79.383184)
ON CONFLICT DO NOTHING;

-- Platform config
INSERT INTO admin.platform_config (key, value, description) VALUES
    ('platform_fee_percentage',        '0.15', 'Fraction of rental total retained as platform fee (0.15 = 15%)'),
    ('cancellation_free_window_hours', '72',   'Hours before rental_start within which free cancellation is permitted'),
    ('damage_claim_window_hours',      '48',   'Hours after return within which supplier can open a damage claim'),
    ('deposit_release_days',           '5',    'Business days after completion before unchallenged deposit is released')
ON CONFLICT DO NOTHING;

-- Initial platform fee config row (append-only ledger)
INSERT INTO payments.platform_fee_config (fee_percentage, effective_from)
SELECT 0.1500, NOW()
WHERE NOT EXISTS (SELECT 1 FROM payments.platform_fee_config);
