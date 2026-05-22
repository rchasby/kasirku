-- Migration 009: website_config

CREATE TABLE website_config (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID REFERENCES tenants(id) ON DELETE CASCADE UNIQUE,
  tagline         VARCHAR(200),
  hero_image_url  TEXT,
  about_text      TEXT,
  operating_hours JSONB,
  social_links    JSONB,
  seo_title       VARCHAR(160),
  seo_description VARCHAR(320),
  is_published    BOOLEAN DEFAULT TRUE,
  custom_domain   VARCHAR(150),
  updated_at      TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_website_config_tenant ON website_config(tenant_id);
CREATE INDEX idx_website_config_domain ON website_config(custom_domain);
