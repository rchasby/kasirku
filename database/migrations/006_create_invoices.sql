-- Migration 006: invoices

CREATE TABLE invoices (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id      UUID REFERENCES tenants(id),
  invoice_number VARCHAR(50) UNIQUE NOT NULL,
  period_start   DATE NOT NULL,
  period_end     DATE NOT NULL,
  amount         NUMERIC(12,2) NOT NULL,
  status         VARCHAR(20) DEFAULT 'unpaid' CHECK (status IN ('unpaid', 'paid', 'expired')),
  midtrans_token VARCHAR(255),
  paid_at        TIMESTAMP,
  created_at     TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_invoices_tenant ON invoices(tenant_id);
CREATE INDEX idx_invoices_status ON invoices(tenant_id, status);
