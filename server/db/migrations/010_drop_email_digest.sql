-- 010: Имэйл мэдэгдлийг хэрэгжүүлэхгүй болсон тул 009-ийн нэмсэн багануудыг хасна.
DROP INDEX IF EXISTS notifications_email_pending_idx;
ALTER TABLE notifications DROP COLUMN IF EXISTS emailed_at;
ALTER TABLE users DROP COLUMN IF EXISTS last_emailed_at;
ALTER TABLE users DROP COLUMN IF EXISTS notify_email;
