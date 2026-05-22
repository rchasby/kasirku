-- Migration 010: link resellers to users table
-- Allows resellers to login via existing auth system

ALTER TABLE resellers
  ADD COLUMN user_id UUID UNIQUE REFERENCES users(id) ON DELETE SET NULL;

CREATE INDEX idx_resellers_user_id ON resellers(user_id);
