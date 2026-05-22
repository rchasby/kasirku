-- Migration 011: tambah jenis usaha baru
-- Ganti constraint module_type agar bisa ditambah tanpa drop-recreate

ALTER TABLE tenants
  DROP CONSTRAINT IF EXISTS tenants_module_type_check;

ALTER TABLE tenants
  ADD CONSTRAINT tenants_module_type_check
  CHECK (module_type IN ('laundry', 'bengkel', 'salon', 'kafe'));
