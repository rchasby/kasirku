-- Migration 001: tenants
-- NOTE: reseller_id FK constraint added in migration 007 after resellers table is created

CREATE TABLE tenants (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            VARCHAR(150) NOT NULL,
  slug            VARCHAR(100) UNIQUE NOT NULL,
  module_type     VARCHAR(50) NOT NULL CHECK (module_type IN ('laundry', 'bengkel', 'salon')),
  tier            VARCHAR(20) DEFAULT 'basic' CHECK (tier IN ('basic', 'pro', 'business')),
  status          VARCHAR(20) DEFAULT 'trial' CHECK (status IN ('trial', 'active', 'suspended', 'expired')),
  trial_ends_at   TIMESTAMP,
  phone           VARCHAR(20),
  address         TEXT,
  city            VARCHAR(100),
  province        VARCHAR(100),
  google_maps_url TEXT,
  logo_url        TEXT,
  reseller_id     UUID,
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_tenants_slug ON tenants(slug);
CREATE INDEX idx_tenants_status ON tenants(status);
