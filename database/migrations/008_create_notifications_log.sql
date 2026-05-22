-- Migration 008: notifications_log

CREATE TABLE notifications_log (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id    UUID REFERENCES tenants(id),
  order_id     UUID REFERENCES orders(id),
  channel      VARCHAR(20) NOT NULL CHECK (channel IN ('whatsapp', 'email')),
  recipient    VARCHAR(100) NOT NULL,
  message      TEXT NOT NULL,
  status       VARCHAR(20) DEFAULT 'sent' CHECK (status IN ('sent', 'failed')),
  provider_ref VARCHAR(100),
  sent_at      TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_notif_log_tenant ON notifications_log(tenant_id);
CREATE INDEX idx_notif_log_order ON notifications_log(order_id);
CREATE INDEX idx_notif_log_sent_at ON notifications_log(tenant_id, sent_at DESC);
