-- Migration 004: orders, order_items, order_status_logs
-- NOTE: customer_id FK added in migration 005 after customers table is created

CREATE TABLE orders (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID REFERENCES tenants(id) ON DELETE CASCADE,
  order_number    VARCHAR(30) NOT NULL,
  tracking_token  VARCHAR(64) UNIQUE NOT NULL,
  customer_id     UUID,
  kasir_id        UUID REFERENCES users(id),
  status          VARCHAR(30) DEFAULT 'new',
  total_amount    NUMERIC(12,2) NOT NULL DEFAULT 0,
  paid_amount     NUMERIC(12,2) DEFAULT 0,
  payment_method  VARCHAR(30) CHECK (payment_method IN ('cash', 'transfer', 'qris')),
  payment_status  VARCHAR(20) DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'partial', 'paid')),
  notes           TEXT,
  metadata        JSONB DEFAULT '{}',
  scheduled_at    TIMESTAMP,
  completed_at    TIMESTAMP,
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_orders_tenant ON orders(tenant_id);
CREATE INDEX idx_orders_status ON orders(tenant_id, status);
CREATE INDEX idx_orders_token ON orders(tracking_token);
CREATE INDEX idx_orders_date ON orders(tenant_id, created_at DESC);
CREATE INDEX idx_orders_customer ON orders(customer_id);

-- ─────────────────────────────────────────

CREATE TABLE order_items (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id      UUID REFERENCES orders(id) ON DELETE CASCADE,
  tenant_id     UUID REFERENCES tenants(id),
  service_id    UUID REFERENCES services(id),
  service_name  VARCHAR(150) NOT NULL,
  pricing_type  VARCHAR(20) NOT NULL,
  unit_price    NUMERIC(12,2) NOT NULL,
  quantity      NUMERIC(8,2) NOT NULL DEFAULT 1,
  subtotal      NUMERIC(12,2) NOT NULL,
  notes         TEXT
);

CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_items_tenant ON order_items(tenant_id);

-- ─────────────────────────────────────────

CREATE TABLE order_status_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id    UUID REFERENCES orders(id) ON DELETE CASCADE,
  tenant_id   UUID,
  from_status VARCHAR(30),
  to_status   VARCHAR(30) NOT NULL,
  changed_by  UUID REFERENCES users(id),
  note        TEXT,
  notif_sent  BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_status_logs_order ON order_status_logs(order_id);
CREATE INDEX idx_status_logs_tenant ON order_status_logs(tenant_id);
