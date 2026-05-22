-- Template layanan per modul industri
-- Digunakan saat tenant baru register → auto-populate services berdasarkan module_type
-- Ini adalah reference data, bukan data per tenant

-- Tidak di-insert ke tabel services langsung.
-- Digunakan oleh auth.service.js saat createTenant() untuk seed layanan awal.

-- LAUNDRY templates
-- { name, pricing_type, base_price, unit_label, duration_minutes }
-- ('Cuci Kiloan',   'per_kg',   5000,  'kg',    1440)
-- ('Cuci Express',  'per_kg',   8000,  'kg',    360)
-- ('Cuci Sepatu',   'per_item', 25000, 'pasang', 2880)
-- ('Antar-jemput',  'flat',     10000, null,    null)

-- BENGKEL templates
-- ('Ganti Oli',    'flat',     50000,  null,  30)
-- ('Servis Ringan','flat',     80000,  null,  90)
-- ('Servis Besar', 'flat',     200000, null,  240)
-- ('Tambal Ban',   'flat',     25000,  null,  30)
-- ('Ganti Busi',   'per_item', 30000,  'biji', 20)

-- SALON templates
-- ('Potong Rambut', 'flat',    35000, null, 30)
-- ('Keramas',       'flat',    25000, null, 20)
-- ('Creambath',     'flat',    65000, null, 60)
-- ('Pewarnaan',     'flat',    150000,null, 90)
-- ('Blow Dry',      'flat',    30000, null, 30)
