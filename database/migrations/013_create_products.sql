-- Product categories
CREATE TABLE product_categories (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id  UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name       VARCHAR(100) NOT NULL,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_product_categories_tenant ON product_categories(tenant_id);

-- Products
CREATE TABLE products (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  category_id UUID REFERENCES product_categories(id) ON DELETE SET NULL,
  name        VARCHAR(200) NOT NULL,
  sku         VARCHAR(100),
  barcode     VARCHAR(100),
  price       NUMERIC(12,2) NOT NULL DEFAULT 0,
  unit        VARCHAR(30) NOT NULL DEFAULT 'pcs',
  stock_qty   NUMERIC(12,2) NOT NULL DEFAULT 0,
  min_stock   NUMERIC(12,2) NOT NULL DEFAULT 0,
  image_url   TEXT,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_products_tenant    ON products(tenant_id);
CREATE INDEX idx_products_category  ON products(category_id);
CREATE INDEX idx_products_barcode   ON products(tenant_id, barcode) WHERE barcode IS NOT NULL;

-- Stock movements
CREATE TABLE stock_movements (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id    UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  product_id   UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  type         VARCHAR(15) NOT NULL CHECK (type IN ('in','out','adjustment')),
  qty          NUMERIC(12,2) NOT NULL,
  stock_before NUMERIC(12,2) NOT NULL,
  stock_after  NUMERIC(12,2) NOT NULL,
  note         TEXT,
  reference_id UUID,
  created_by   UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_stock_movements_tenant  ON stock_movements(tenant_id);
CREATE INDEX idx_stock_movements_product ON stock_movements(product_id);

-- Add product_id to order_items (nullable — services use service_id, products use product_id)
ALTER TABLE order_items ADD COLUMN product_id UUID REFERENCES products(id) ON DELETE SET NULL;
