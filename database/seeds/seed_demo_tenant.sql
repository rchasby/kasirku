-- Demo tenant seed untuk development
-- Jalankan SETELAH semua migrations selesai
-- Usage: psql $DATABASE_URL -f database/seeds/seed_demo_tenant.sql

BEGIN;

-- Demo tenant: laundry
INSERT INTO tenants (id, name, slug, module_type, tier, status, trial_ends_at, phone, address, city, province)
VALUES (
  'aaaaaaaa-0000-0000-0000-000000000001',
  'Laundry Bersih Jaya',
  'laundry-bersih-jaya',
  'laundry',
  'basic',
  'trial',
  NOW() + INTERVAL '14 days',
  '08123456789',
  'Jl. Merdeka No. 10',
  'Surabaya',
  'Jawa Timur'
);

-- Owner untuk demo tenant
INSERT INTO users (id, tenant_id, name, phone, password_hash, role)
VALUES (
  'bbbbbbbb-0000-0000-0000-000000000001',
  'aaaaaaaa-0000-0000-0000-000000000001',
  'Pak Budi (Owner)',
  '08111111111',
  -- password: demo1234
  '$2a$10$2zyczSo7pAek7/144PxPTucdGbDfLLJFmhBuKf/VGHwF/MA9Q5766',
  'owner'
);

-- Kasir untuk demo tenant
INSERT INTO users (id, tenant_id, name, phone, password_hash, role)
VALUES (
  'cccccccc-0000-0000-0000-000000000001',
  'aaaaaaaa-0000-0000-0000-000000000001',
  'Siti (Kasir)',
  '08222222222',
  '$2a$10$2zyczSo7pAek7/144PxPTucdGbDfLLJFmhBuKf/VGHwF/MA9Q5766',
  'kasir'
);

-- Superadmin platform
INSERT INTO users (id, tenant_id, name, phone, password_hash, role)
VALUES (
  'dddddddd-0000-0000-0000-000000000001',
  NULL,
  'Admin KasirKu',
  '08000000000',
  '$2a$10$2zyczSo7pAek7/144PxPTucdGbDfLLJFmhBuKf/VGHwF/MA9Q5766',
  'superadmin'
);

-- Layanan demo
INSERT INTO services (tenant_id, name, description, pricing_type, base_price, unit_label, duration_minutes, sort_order)
VALUES
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Cuci Kiloan',    'Cuci + kering standar',  'per_kg',   5000,  'kg',   1440, 1),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Cuci Express',   'Selesai dalam 6 jam',    'per_kg',   8000,  'kg',   360,  2),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Cuci Sepatu',    'Cuci + sikat + kering',  'per_item', 25000, 'pasang', 2880, 3),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Antar-jemput',   'Ongkir radius 3km',      'flat',     10000, NULL,   NULL, 4);

COMMIT;

-- Login credentials untuk testing:
-- Owner  : phone=08111111111, password=demo1234
-- Kasir  : phone=08222222222, password=demo1234
-- Admin  : phone=08000000000, password=demo1234
