-- Migration 015: Modul Kost (rooms, residents, kost_invoices)

-- Kamar kost
CREATE TABLE rooms (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id      UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  number         VARCHAR(20) NOT NULL,
  type           VARCHAR(50) NOT NULL DEFAULT 'Standar',
  floor          SMALLINT,
  price_monthly  NUMERIC(12,2) NOT NULL DEFAULT 0,
  facilities     TEXT,
  status         VARCHAR(20) NOT NULL DEFAULT 'available'
                   CHECK (status IN ('available','occupied','maintenance')),
  notes          TEXT,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(tenant_id, number)
);
CREATE INDEX idx_rooms_tenant ON rooms(tenant_id);

-- Penghuni kost
CREATE TABLE residents (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id      UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  room_id        UUID REFERENCES rooms(id) ON DELETE SET NULL,
  name           VARCHAR(255) NOT NULL,
  phone          VARCHAR(20),
  id_card        VARCHAR(50),
  check_in       DATE NOT NULL,
  check_out      DATE,
  monthly_price  NUMERIC(12,2) NOT NULL,
  due_day        SMALLINT NOT NULL DEFAULT 1 CHECK (due_day BETWEEN 1 AND 28),
  deposit        NUMERIC(12,2) NOT NULL DEFAULT 0,
  notes          TEXT,
  is_active      BOOLEAN NOT NULL DEFAULT TRUE,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_residents_tenant ON residents(tenant_id);
CREATE INDEX idx_residents_room   ON residents(room_id);

-- Tagihan sewa bulanan
CREATE TABLE kost_invoices (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  resident_id     UUID NOT NULL REFERENCES residents(id) ON DELETE CASCADE,
  room_id         UUID NOT NULL REFERENCES rooms(id),
  invoice_number  VARCHAR(50) NOT NULL,
  period_month    SMALLINT NOT NULL CHECK (period_month BETWEEN 1 AND 12),
  period_year     SMALLINT NOT NULL,
  amount          NUMERIC(12,2) NOT NULL,
  extra_charges   NUMERIC(12,2) NOT NULL DEFAULT 0,
  extra_notes     TEXT,
  discount        NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_amount    NUMERIC(12,2) NOT NULL,
  status          VARCHAR(20) NOT NULL DEFAULT 'unpaid'
                    CHECK (status IN ('unpaid','paid','overdue')),
  due_date        DATE NOT NULL,
  paid_at         TIMESTAMPTZ,
  paid_by         UUID REFERENCES users(id) ON DELETE SET NULL,
  payment_method  VARCHAR(20),
  notes           TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(tenant_id, invoice_number)
);
CREATE INDEX idx_kost_invoices_tenant   ON kost_invoices(tenant_id);
CREATE INDEX idx_kost_invoices_resident ON kost_invoices(resident_id);
CREATE INDEX idx_kost_invoices_status   ON kost_invoices(tenant_id, status);
