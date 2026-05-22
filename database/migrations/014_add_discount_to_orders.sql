-- Migration 014: add discount fields to orders

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS discount_type   VARCHAR(10) CHECK (discount_type IN ('fixed', 'percent')),
  ADD COLUMN IF NOT EXISTS discount_value  NUMERIC(8,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS subtotal_amount NUMERIC(12,2) NOT NULL DEFAULT 0;

-- Backfill subtotal_amount for existing orders
UPDATE orders SET subtotal_amount = total_amount WHERE subtotal_amount = 0;
