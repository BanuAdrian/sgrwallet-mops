ALTER TABLE audit_logs
    ADD COLUMN target_user_email VARCHAR(254);

ALTER TABLE audit_logs
    ADD COLUMN admin_user_email VARCHAR(254);

UPDATE audit_logs al
SET target_user_email = target_user.email
FROM users target_user
WHERE al.target_user_id = target_user.user_id;

UPDATE audit_logs al
SET admin_user_email = admin_user.email
FROM users admin_user
WHERE al.admin_user_id = admin_user.user_id;
