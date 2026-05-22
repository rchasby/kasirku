-- Migration 003: services

CREATE TABLE services (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id        UUID REFERENCES tenants(id) ON DELETE CASCADE,
  name             VARCHAR(150) NOT NULL,
  description      TEXT,
  pricing_type     VARCHAR(20) NOT NULL CHECK (pricing_type IN ('per_kg', 'per_item', 'flat', 'per_hour')),
  base_price       NUMERIC(12,2) NOT NULL,
  unit_label       VARCHAR(30),
  duration_minutes INT,
  is_active        BOOLEAN DEFAULT TRUE,
  sort_order       INT DEFAULT 0,
  created_at       TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_services_tenant ON services(tenant_id);
CREATE INDEX idx_services_active ON services(tenant_id, is_active);
