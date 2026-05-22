-- Migration 007: resellers + commissions
-- Also adds FK constraint from tenants.reseller_id → resellers.id

CREATE TABLE resellers (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            VARCHAR(150) NOT NULL,
  phone           VARCHAR(20) UNIQUE NOT NULL,
  level           VARCHAR(30) DEFAULT 'pemula' CHECK (level IN ('pemula', 'silver', 'gold', 'master')),
  commission_rate NUMERIC(5,2) DEFAULT 20.00,
  city            VARCHAR(100),
  bank_name       VARCHAR(50),
  bank_account    VARCHAR(50),
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_resellers_phone ON resellers(phone);
CREATE INDEX idx_resellers_active ON resellers(is_active);

-- ─────────────────────────────────────────

CREATE TABLE commissions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reseller_id UUID REFERENCES resellers(id),
  tenant_id   UUID REFERENCES tenants(id),
  invoice_id  UUID REFERENCES invoices(id),
  amount      NUMERIC(12,2) NOT NULL,
  status      VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'paid')),
  paid_at     TIMESTAMP,
  created_at  TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_commissions_reseller ON commissions(reseller_id);
CREATE INDEX idx_commissions_status ON commissions(reseller_id, status);

ALTER TABLE tenants
  ADD CONSTRAINT fk_tenants_reseller
  FOREIGN KEY (reseller_id) REFERENCES resellers(id);
