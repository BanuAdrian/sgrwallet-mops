ALTER TABLE vouchers
    ADD COLUMN is_expired BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE vouchers
SET is_expired = TRUE
WHERE is_used = FALSE
  AND expiry_date <= CURRENT_TIMESTAMP;

CREATE INDEX idx_vouchers_is_expired_expiry_date
    ON vouchers (is_expired, expiry_date);
