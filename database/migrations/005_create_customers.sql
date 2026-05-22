-- Migration 005: customers
-- Also adds FK constraint from orders.customer_id → customers.id

CREATE TABLE customers (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id    UUID REFERENCES tenants(id) ON DELETE CASCADE,
  name         VARCHAR(150) NOT NULL,
  phone        VARCHAR(20) NOT NULL,
  address      TEXT,
  notes        TEXT,
  total_orders INT DEFAULT 0,
  total_spend  NUMERIC(14,2) DEFAULT 0,
  created_at   TIMESTAMP DEFAULT NOW(),
  UNIQUE(tenant_id, phone)
);

CREATE INDEX idx_customers_tenant ON customers(tenant_id);
CREATE INDEX idx_customers_phone ON customers(tenant_id, phone);
CREATE INDEX idx_customers_name ON customers(tenant_id, name);

ALTER TABLE orders
  ADD CONSTRAINT fk_orders_customer
  FOREIGN KEY (customer_id) REFERENCES customers(id);
