-- Migration 012: dynamic module types table
-- Replaces hardcoded MODULE_REGISTRY + tenants.module_type CHECK constraint

CREATE TABLE module_types (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug             VARCHAR(50) UNIQUE NOT NULL,
  label            VARCHAR(100) NOT NULL,
  icon             VARCHAR(10) DEFAULT '🏪',
  description      TEXT,
  order_statuses   JSONB NOT NULL DEFAULT '["new","in_progress","done"]',
  pricing_types    JSONB NOT NULL DEFAULT '["flat","per_item"]',
  default_services JSONB NOT NULL DEFAULT '[]',
  is_active        BOOLEAN DEFAULT TRUE,
  sort_order       INTEGER DEFAULT 0,
  created_at       TIMESTAMP DEFAULT NOW(),
  updated_at       TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_module_types_slug     ON module_types(slug);
CREATE INDEX idx_module_types_active   ON module_types(is_active);

-- Remove old static CHECK constraint
ALTER TABLE tenants DROP CONSTRAINT IF EXISTS tenants_module_type_check;
ALTER TABLE tenants DROP CONSTRAINT IF EXISTS tenants_module_type_check1;

-- Seed existing module types
INSERT INTO module_types (slug, label, icon, description, order_statuses, pricing_types, default_services, sort_order) VALUES
(
  'laundry', 'Laundry', '🧺', 'Cuci kiloan, express, sepatu',
  '["new","received","washing","drying","folding","ready","picked_up"]',
  '["per_kg","per_item","flat"]',
  '[
    {"name":"Cuci Kiloan",  "pricing_type":"per_kg",   "base_price":5000,  "unit_label":"kg",     "duration_minutes":1440},
    {"name":"Cuci Express", "pricing_type":"per_kg",   "base_price":8000,  "unit_label":"kg",     "duration_minutes":360},
    {"name":"Cuci Sepatu",  "pricing_type":"per_item", "base_price":25000, "unit_label":"pasang", "duration_minutes":2880},
    {"name":"Antar-jemput", "pricing_type":"flat",     "base_price":10000, "unit_label":null,     "duration_minutes":null}
  ]',
  1
),
(
  'bengkel', 'Bengkel Motor', '🔧', 'Servis, ganti oli, sparepart',
  '["new","received","diagnosing","repairing","test_drive","ready","picked_up"]',
  '["flat","per_item"]',
  '[
    {"name":"Ganti Oli",     "pricing_type":"flat", "base_price":50000,  "unit_label":null, "duration_minutes":30},
    {"name":"Servis Ringan", "pricing_type":"flat", "base_price":80000,  "unit_label":null, "duration_minutes":90},
    {"name":"Servis Besar",  "pricing_type":"flat", "base_price":200000, "unit_label":null, "duration_minutes":240},
    {"name":"Tambal Ban",    "pricing_type":"flat", "base_price":25000,  "unit_label":null, "duration_minutes":30}
  ]',
  2
),
(
  'salon', 'Salon / Barbershop', '✂️', 'Potong rambut, perawatan',
  '["booked","confirmed","in_service","done","paid"]',
  '["flat","per_hour"]',
  '[
    {"name":"Potong Rambut", "pricing_type":"flat", "base_price":35000,  "unit_label":null, "duration_minutes":30},
    {"name":"Keramas",       "pricing_type":"flat", "base_price":25000,  "unit_label":null, "duration_minutes":20},
    {"name":"Creambath",     "pricing_type":"flat", "base_price":65000,  "unit_label":null, "duration_minutes":60},
    {"name":"Pewarnaan",     "pricing_type":"flat", "base_price":150000, "unit_label":null, "duration_minutes":90}
  ]',
  3
),
(
  'kafe', 'Kafe / Warung Makan', '☕', 'Minuman, makanan, kasir meja',
  '["new","preparing","ready","done"]',
  '["flat","per_item"]',
  '[
    {"name":"Kopi Manual",    "pricing_type":"flat", "base_price":25000, "unit_label":null, "duration_minutes":10},
    {"name":"Kopi Susu",      "pricing_type":"flat", "base_price":20000, "unit_label":null, "duration_minutes":5},
    {"name":"Makanan Ringan", "pricing_type":"flat", "base_price":15000, "unit_label":null, "duration_minutes":10},
    {"name":"Paket Nasi",     "pricing_type":"flat", "base_price":35000, "unit_label":null, "duration_minutes":15}
  ]',
  4
);
