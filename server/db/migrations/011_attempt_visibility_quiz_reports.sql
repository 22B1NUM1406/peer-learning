-- Шүүмжийн дагуух өөрчлөлт:
-- (1) FR-37: оролдлого заавал болсон тул асуугч оролдлогоо бусдад харуулах эсэхээ сонгоно.
--     FALSE бол оролдлого зөвхөн асуугч, админ болон хиймэл оюун ухааны сэжүүрт ашиглагдана.
--     Өмнөх асуултууд харагддаг хэвээр (TRUE).
ALTER TABLE questions ADD COLUMN attempt_public BOOLEAN NOT NULL DEFAULT TRUE;

-- (2) FR-15: сорилыг мэдээлэх боломж. Буруу хариулт сорилд тархахаас сэргийлнэ.
ALTER TABLE reports DROP CONSTRAINT IF EXISTS reports_target_type_check;
ALTER TABLE reports ADD CONSTRAINT reports_target_type_check
  CHECK (target_type IN ('question', 'answer', 'comment', 'resource', 'message', 'quiz'));
