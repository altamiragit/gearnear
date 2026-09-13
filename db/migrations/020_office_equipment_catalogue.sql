-- Office equipment becomes the launch category. Baby gear is deactivated, not deleted:
-- the category and its items stay for a later reintroduction.
-- Adds three more suppliers so the catalogue reads as a marketplace rather than one
-- shop, and spreads stock across all four cities. Idempotent (fixed ids).

-- ── Cities: all four are live ────────────────────────────────────────────────
UPDATE catalog.cities SET is_serviceable = TRUE
WHERE name IN ('New York', 'London', 'Toronto', 'Sydney');

-- ── Sub-categories for the office lines that had none ────────────────────────
INSERT INTO catalog.categories (id, parent_id, name, slug) VALUES
  ('00000000-0002-0000-0000-000000000010',
   (SELECT id FROM catalog.categories WHERE name = 'Ergonomics & Furniture'), 'Desks',        'desks'),
  ('00000000-0002-0000-0000-000000000011',
   (SELECT id FROM catalog.categories WHERE name = 'Ergonomics & Furniture'), 'Chairs',       'chairs'),
  ('00000000-0002-0000-0000-000000000012',
   (SELECT id FROM catalog.categories WHERE name = 'Audio & Presentation'),   'Headsets',     'headsets'),
  ('00000000-0002-0000-0000-000000000013',
   (SELECT id FROM catalog.categories WHERE name = 'Audio & Presentation'),   'Projectors',   'projectors'),
  ('00000000-0002-0000-0000-000000000014',
   (SELECT id FROM catalog.categories WHERE name = 'Photography & Video'),    'Webcams & Lighting', 'webcams-lighting')
ON CONFLICT (id) DO NOTHING;

-- ── Three more supplier accounts, so stock is not all from one shop ──────────
INSERT INTO identity.users (id, email, password_hash, full_name, locale, timezone, email_verified_at, created_at, updated_at) VALUES
  ('55555555-0000-0000-0000-000000000001', 'deskdrop.london@example.com', crypt('SupplierPass123!', gen_salt('bf')), 'Priya Raman',  'en', 'Europe/London',   NOW(), NOW(), NOW()),
  ('55555555-0000-0000-0000-000000000002', 'northloop.to@example.com',    crypt('SupplierPass123!', gen_salt('bf')), 'Marc Lefebvre','en', 'America/Toronto', NOW(), NOW(), NOW()),
  ('55555555-0000-0000-0000-000000000003', 'harbourdesk.syd@example.com', crypt('SupplierPass123!', gen_salt('bf')), 'Alice Nguyen', 'en', 'Australia/Sydney',NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO identity.user_role_assignments (user_id, role_id, granted_at)
SELECT u.id, r.id, NOW()
FROM identity.users u CROSS JOIN identity.roles r
WHERE u.id IN ('55555555-0000-0000-0000-000000000001',
               '55555555-0000-0000-0000-000000000002',
               '55555555-0000-0000-0000-000000000003')
  AND r.name = 'supplier'
ON CONFLICT (user_id, role_id) DO NOTHING;

INSERT INTO identity.supplier_profiles (id, user_id, business_name, description, city_id, verification_level, service_radius_km, created_at, updated_at) VALUES
  ('55555555-1111-0000-0000-000000000001', '55555555-0000-0000-0000-000000000001', 'DeskDrop London',
   'Same-day desk setups delivered across central London. Monitors, docks and seating.',
   '00000000-0010-0000-0000-000000000002', 'premium', 30, NOW(), NOW()),
  ('55555555-1111-0000-0000-000000000002', '55555555-0000-0000-0000-000000000002', 'North Loop Supply',
   'Toronto-based rentals for remote workers and film crews on location.',
   '00000000-0010-0000-0000-000000000004', 'standard', 40, NOW(), NOW()),
  ('55555555-1111-0000-0000-000000000003', '55555555-0000-0000-0000-000000000003', 'Harbour Desk Co.',
   'Sydney CBD and northern beaches. Workstation kit for extended stays.',
   '00000000-0010-0000-0000-000000000003', 'basic', 25, NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- Gear Depot is an existing registered supplier with no stock; give it London.
UPDATE identity.supplier_profiles
SET city_id = '00000000-0010-0000-0000-000000000002',
    description = COALESCE(description, 'Boutique workstation rentals for long stays.')
WHERE business_name = 'Gear Depot';

-- ── The office catalogue ─────────────────────────────────────────────────────
INSERT INTO catalog.items
  (id, supplier_id, category_id, city_id, title, description, condition, quantity,
   daily_rate, weekly_rate, deposit_amount, delivery_fee, min_rental_days, max_rental_days,
   buffer_days, booking_type, requires_id_verify, specs, is_active, created_at, updated_at)
VALUES
  -- TechRent NYC ── New York
  ('bbbb0001-0000-0000-0000-000000000001','11111111-1111-0000-0000-000000000001','00000000-0002-0000-0000-000000000001','00000000-0010-0000-0000-000000000001',
   'Dell UltraSharp U2723QE 27" 4K','Colour-accurate 4K IPS with a built-in USB-C hub. One cable for power, video and peripherals.','like_new',4,
   26.00,140.00,150.00,15.00,1,30,1,'instant',false,'{"panel":"IPS Black","resolution":"3840x2160","ports":["USB-C 90W","HDMI","DisplayPort","RJ45"]}',true,NOW(),NOW()),
  ('bbbb0001-0000-0000-0000-000000000002','11111111-1111-0000-0000-000000000001','00000000-0002-0000-0000-000000000001','00000000-0010-0000-0000-000000000001',
   'LG 34" UltraWide Curved','A 21:9 curved panel that replaces a dual-monitor setup without the bezel down the middle.','good',3,
   34.00,185.00,200.00,15.00,1,30,1,'instant',false,'{"resolution":"3440x1440","curvature":"1800R","refresh":"75Hz"}',true,NOW(),NOW()),
  ('bbbb0001-0000-0000-0000-000000000003','11111111-1111-0000-0000-000000000001','00000000-0002-0000-0000-000000000011','00000000-0010-0000-0000-000000000001',
   'Herman Miller Aeron (Size B)','The office chair worth renting. Fully adjustable, PostureFit lumbar support.','good',2,
   35.00,190.00,200.00,25.00,2,60,1,'request',false,'{"size":"B","tilt":"Tilt limiter","lumbar":"PostureFit SL"}',true,NOW(),NOW()),
  ('bbbb0001-0000-0000-0000-000000000004','11111111-1111-0000-0000-000000000001','00000000-0002-0000-0000-000000000002','00000000-0010-0000-0000-000000000001',
   'CalDigit TS4 Thunderbolt 4 Dock','18 ports, 98W charging. Turns a laptop into a full workstation instantly.','like_new',5,
   18.00,95.00,120.00,10.00,1,30,0,'instant',false,'{"ports":18,"power_delivery":"98W","displays":"Up to 2x 6K"}',true,NOW(),NOW()),
  ('bbbb0001-0000-0000-0000-000000000005','11111111-1111-0000-0000-000000000001','00000000-0002-0000-0000-000000000014','00000000-0010-0000-0000-000000000001',
   'Elgato Key Light + Sony ZV-1 Kit','Broadcast-quality lighting and camera for client calls, keynotes and recorded sessions.','like_new',2,
   42.00,230.00,350.00,20.00,1,21,1,'request',true,'{"camera":"Sony ZV-1","light":"Elgato Key Light 2800 lumen","mount":"Desk clamp"}',true,NOW(),NOW()),
  ('bbbb0001-0000-0000-0000-000000000006','11111111-1111-0000-0000-000000000001','00000000-0002-0000-0000-000000000012','00000000-0010-0000-0000-000000000001',
   'Bose NC 700 Headset','Noise cancelling with a dedicated mic array. For open-plan rentals and noisy hotels.','good',6,
   11.00,58.00,60.00,8.00,1,30,0,'instant',false,'{"anc":true,"battery":"20h","mics":8}',true,NOW(),NOW()),
  ('bbbb0001-0000-0000-0000-000000000007','11111111-1111-0000-0000-000000000001','00000000-0002-0000-0000-000000000010','00000000-0010-0000-0000-000000000001',
   'FlexiSpot E7 Standing Desk','Electric sit-stand frame with a 48" top. Assembled on delivery, collected flat.','good',2,
   28.00,150.00,150.00,35.00,3,90,2,'request',false,'{"height_range":"58-123cm","capacity":"125kg","presets":4}',true,NOW(),NOW()),

  -- DeskDrop London ── London
  ('bbbb0002-0000-0000-0000-000000000001','55555555-1111-0000-0000-000000000001','00000000-0002-0000-0000-000000000001','00000000-0010-0000-0000-000000000002',
   'Dell UltraSharp 27" 4K (London)','Colour-accurate 4K IPS with USB-C. Delivered anywhere inside the North/South Circular.','like_new',5,
   22.00,120.00,120.00,12.00,1,30,1,'instant',false,'{"resolution":"3840x2160","ports":["USB-C 90W","HDMI"]}',true,NOW(),NOW()),
  ('bbbb0002-0000-0000-0000-000000000002','55555555-1111-0000-0000-000000000001','00000000-0002-0000-0000-000000000001','00000000-0010-0000-0000-000000000002',
   'Dual 27" Monitor Setup','Two matched 27" QHD panels on a single dual arm. The full desk, delivered.','good',3,
   40.00,215.00,260.00,20.00,2,45,1,'instant',false,'{"count":2,"resolution":"2560x1440","mount":"Dual gas-spring arm"}',true,NOW(),NOW()),
  ('bbbb0002-0000-0000-0000-000000000003','55555555-1111-0000-0000-000000000001','00000000-0002-0000-0000-000000000011','00000000-0010-0000-0000-000000000002',
   'Steelcase Series 2','Lighter and cheaper than an Aeron, with most of the adjustment. Good for month-long stays.','good',4,
   24.00,130.00,140.00,20.00,2,60,1,'instant',false,'{"lumbar":"Adjustable","arms":"4D","weight_capacity":"136kg"}',true,NOW(),NOW()),
  ('bbbb0002-0000-0000-0000-000000000004','55555555-1111-0000-0000-000000000001','00000000-0002-0000-0000-000000000003','00000000-0010-0000-0000-000000000002',
   'Logitech MX Keys + MX Master 3S','The default upgrade. Multi-device pairing, quiet switches, USB-C.','like_new',8,
   9.00,48.00,45.00,6.00,1,60,0,'instant',false,'{"layout":"UK ISO","connection":"Bluetooth + Bolt","backlit":true}',true,NOW(),NOW()),
  ('bbbb0002-0000-0000-0000-000000000005','55555555-1111-0000-0000-000000000001','00000000-0002-0000-0000-000000000002','00000000-0010-0000-0000-000000000002',
   'Anker 575 USB-C Docking Station','12-in-1 dock with dual 4K output and 85W pass-through charging.','new',4,
   14.00,75.00,90.00,8.00,1,30,0,'instant',false,'{"ports":12,"power_delivery":"85W","displays":"Dual 4K 60Hz"}',true,NOW(),NOW()),
  ('bbbb0002-0000-0000-0000-000000000006','55555555-1111-0000-0000-000000000001','00000000-0002-0000-0000-000000000013','00000000-0010-0000-0000-000000000002',
   'Epson EF-12 Laser Projector','Compact 1080p laser projector with Android TV. For pitches and offsites.','good',2,
   38.00,205.00,300.00,18.00,1,14,1,'request',true,'{"resolution":"1920x1080","brightness":"1000 lumen","throw":"Short"}',true,NOW(),NOW()),

  -- North Loop Supply ── Toronto
  ('bbbb0003-0000-0000-0000-000000000001','55555555-1111-0000-0000-000000000002','00000000-0002-0000-0000-000000000001','00000000-0010-0000-0000-000000000004',
   'ASUS ProArt 27" 4K','Factory-calibrated for colour work. Popular with editors on location.','like_new',3,
   30.00,165.00,180.00,15.00,1,30,1,'instant',false,'{"colour":"100% sRGB, 99% Adobe RGB","calibration":"Factory","resolution":"3840x2160"}',true,NOW(),NOW()),
  ('bbbb0003-0000-0000-0000-000000000002','55555555-1111-0000-0000-000000000002','00000000-0002-0000-0000-000000000010','00000000-0010-0000-0000-000000000004',
   'Compact Standing Desk Converter','Sits on an existing table. No assembly, fits in a hatchback, ideal for short stays.','good',6,
   12.00,65.00,60.00,10.00,1,30,0,'instant',false,'{"footprint":"89x40cm","lift":"Gas spring","max_load":"15kg"}',true,NOW(),NOW()),
  ('bbbb0003-0000-0000-0000-000000000003','55555555-1111-0000-0000-000000000002','00000000-0002-0000-0000-000000000014','00000000-0010-0000-0000-000000000004',
   'Logitech Brio 4K Webcam','4K webcam with HDR. A noticeable step up from any laptop camera.','like_new',7,
   8.00,42.00,50.00,6.00,1,45,0,'instant',false,'{"resolution":"4K30","hdr":true,"fov":"90°"}',true,NOW(),NOW()),
  ('bbbb0003-0000-0000-0000-000000000004','55555555-1111-0000-0000-000000000002','00000000-0002-0000-0000-000000000011','00000000-0010-0000-0000-000000000004',
   'Humanscale Freedom Chair','Self-adjusting recline, no levers to learn. Delivered assembled.','good',2,
   27.00,145.00,160.00,22.00,2,60,1,'request',false,'{"recline":"Weight-sensitive","headrest":true}',true,NOW(),NOW()),
  ('bbbb0003-0000-0000-0000-000000000005','55555555-1111-0000-0000-000000000002','00000000-0002-0000-0000-000000000012','00000000-0010-0000-0000-000000000004',
   'Jabra Evolve2 65 Headset','Certified for Teams and Zoom, with a charging stand. Two-day battery.','new',10,
   7.00,38.00,40.00,5.00,1,60,0,'instant',false,'{"anc":false,"battery":"37h","certified":["Teams","Zoom"]}',true,NOW(),NOW()),

  -- Harbour Desk Co. ── Sydney
  ('bbbb0004-0000-0000-0000-000000000001','55555555-1111-0000-0000-000000000003','00000000-0002-0000-0000-000000000001','00000000-0010-0000-0000-000000000003',
   'Samsung 32" 4K Smart Monitor','Doubles as a TV for the evenings. Popular with long-stay apartment rentals.','good',4,
   25.00,135.00,150.00,14.00,2,60,1,'instant',false,'{"resolution":"3840x2160","smart_tv":true,"remote":true}',true,NOW(),NOW()),
  ('bbbb0004-0000-0000-0000-000000000002','55555555-1111-0000-0000-000000000003','00000000-0002-0000-0000-000000000002','00000000-0010-0000-0000-000000000003',
   'Dell WD19TBS Thunderbolt Dock','Reliable workhorse dock. 180W adapter, dual 4K output.','good',5,
   13.00,70.00,85.00,9.00,1,45,0,'instant',false,'{"power_delivery":"130W","displays":"Dual 4K","ports":11}',true,NOW(),NOW()),
  ('bbbb0004-0000-0000-0000-000000000003','55555555-1111-0000-0000-000000000003','00000000-0002-0000-0000-000000000003','00000000-0010-0000-0000-000000000003',
   'Keychron K3 Low-Profile Keyboard','Mechanical but quiet and slim. Mac and Windows layouts available.','like_new',6,
   7.00,38.00,35.00,5.00,1,60,0,'instant',false,'{"switches":"Low-profile brown","layout":"75%","wireless":true}',true,NOW(),NOW()),
  ('bbbb0004-0000-0000-0000-000000000004','55555555-1111-0000-0000-000000000003','00000000-0002-0000-0000-000000000011','00000000-0010-0000-0000-000000000003',
   'ErgoTune Supreme V3','Highly adjustable mesh chair. The best value seating we stock.','good',3,
   19.00,100.00,110.00,18.00,2,90,1,'instant',false,'{"arms":"7D","lumbar":"Dynamic","headrest":true}',true,NOW(),NOW()),
  ('bbbb0004-0000-0000-0000-000000000005','55555555-1111-0000-0000-000000000003','00000000-0002-0000-0000-000000000010','00000000-0010-0000-0000-000000000003',
   'Omnidesk Pro Standing Desk','Premium sit-stand with a bamboo top and cable management included.','like_new',2,
   32.00,170.00,180.00,40.00,7,120,2,'request',false,'{"top":"Bamboo 150x75cm","presets":4,"cable_tray":true}',true,NOW(),NOW())
ON CONFLICT (id) DO NOTHING;

-- ── Photos ───────────────────────────────────────────────────────────────────
INSERT INTO catalog.item_photos (id, item_id, url, display_order, is_primary, created_at)
SELECT
  md5(i.id::text || p.ord::text)::uuid, i.id, p.url, p.ord, p.ord = 0, NOW()
FROM catalog.items i
JOIN LATERAL (VALUES
  ('https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=1200&q=80', 0),
  ('https://images.unsplash.com/photo-1547082299-de196ea013d6?w=1200&q=80',    1)
) AS p(url, ord) ON TRUE
WHERE i.id::text LIKE 'bbbb%'
ON CONFLICT (id) DO NOTHING;

-- Give each category a more fitting lead image than the generic desk shot.
UPDATE catalog.item_photos p SET url = v.url
FROM catalog.items i
JOIN LATERAL (SELECT CASE
    WHEN i.category_id = '00000000-0002-0000-0000-000000000001' THEN 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=1200&q=80'
    WHEN i.category_id = '00000000-0002-0000-0000-000000000011' THEN 'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=1200&q=80'
    WHEN i.category_id = '00000000-0002-0000-0000-000000000010' THEN 'https://images.unsplash.com/photo-1593062096033-9a26b09da705?w=1200&q=80'
    WHEN i.category_id = '00000000-0002-0000-0000-000000000002' THEN 'https://images.unsplash.com/photo-1625842268584-8f3296236761?w=1200&q=80'
    WHEN i.category_id = '00000000-0002-0000-0000-000000000003' THEN 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=1200&q=80'
    WHEN i.category_id = '00000000-0002-0000-0000-000000000012' THEN 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1200&q=80'
    WHEN i.category_id = '00000000-0002-0000-0000-000000000013' THEN 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=1200&q=80'
    WHEN i.category_id = '00000000-0002-0000-0000-000000000014' THEN 'https://images.unsplash.com/photo-1598550476439-6847785fcea6?w=1200&q=80'
    ELSE 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=1200&q=80'
  END AS url) v ON TRUE
WHERE p.item_id = i.id AND p.is_primary AND i.id::text LIKE 'bbbb%';

-- Two pre-existing items hung off a top-level category, which leaves them out of
-- any sub-category filter. Move them under the sub-categories added above.
UPDATE catalog.items SET category_id = '00000000-0002-0000-0000-000000000011', updated_at = NOW()
WHERE title = 'Herman Miller Aeron Chair';
UPDATE catalog.items SET category_id = '00000000-0002-0000-0000-000000000010', updated_at = NOW()
WHERE title = 'FlexiSpot Electric Standing Desk';

-- ── Park the baby gear ───────────────────────────────────────────────────────
-- Deactivated rather than deleted: bookings reference these rows, and the category
-- returns when the range expands.
UPDATE catalog.items SET is_active = FALSE, updated_at = NOW()
WHERE category_id IN (
  SELECT id FROM catalog.categories
  WHERE parent_id = (SELECT id FROM catalog.categories WHERE name = 'Baby & Family')
);

-- The categories too, or the browse filter and the landing pills still advertise a
-- branch with nothing in it. GetCategoriesAsync filters on is_active.
UPDATE catalog.categories SET is_active = FALSE
WHERE name = 'Baby & Family'
   OR parent_id = (SELECT id FROM catalog.categories WHERE name = 'Baby & Family');

-- Kitchen and Sports & Outdoor have no stock. Sports is the planned next expansion,
-- but an empty category is a dead end for a visitor — switch it on with the stock.
UPDATE catalog.categories SET is_active = FALSE WHERE name IN ('Kitchen', 'Sports & Outdoor');
