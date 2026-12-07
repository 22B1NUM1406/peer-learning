-- 009: Имэйл мэдэгдэл. Хэрэглэгч сайтаа нээгээгүй үед уншаагүй мэдэгдлийг нэгтгэн имэйлээр илгээнэ.
ALTER TABLE users ADD COLUMN IF NOT EXISTS notify_email BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_emailed_at TIMESTAMPTZ;
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS emailed_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS notifications_email_pending_idx ON notifications (created_at) WHERE NOT is_read AND emailed_at IS NULL;
