-- Recipient timezone used by notification quiet hours and scheduled delivery.
-- Apply manually after 050_user_notification_preferences.sql.
ALTER TABLE user_notification_preferences
  ADD COLUMN IF NOT EXISTS timezone_name VARCHAR(100) NOT NULL DEFAULT 'Asia/Kolkata';
