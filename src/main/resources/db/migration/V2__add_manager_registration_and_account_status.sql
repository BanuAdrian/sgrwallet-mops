ALTER TABLE users
    ADD COLUMN representative_name VARCHAR(120),
    ADD COLUMN requested_store_name VARCHAR(160),
    ADD COLUMN phone VARCHAR(32);

ALTER TABLE users
    ALTER COLUMN status SET DEFAULT 'ACTIVE';

UPDATE users
SET status = UPPER(status);

INSERT INTO roles (role_name)
SELECT 'MANAGER'
WHERE NOT EXISTS (
    SELECT 1 FROM roles WHERE LOWER(role_name) = LOWER('MANAGER')
);
