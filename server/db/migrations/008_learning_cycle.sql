-- 008: Суралцахуйн мөчлөг: ойлгох, хэлэлцэх; мэдлэг бүтээх, сорих; ахиц хэмжих, дахин суралцах.

-- (1) Хичээл доторх сэдэв. Оюутан асуухдаа сонгоно эсвэл шинээр нэмнэ.
CREATE TABLE topics (
  id          SERIAL PRIMARY KEY,
  subject_id  INTEGER      NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  name        VARCHAR(80)  NOT NULL,
  created_by  INTEGER      REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX topics_subject_name_key ON topics (subject_id, lower(name));

ALTER TABLE questions ADD COLUMN topic_id INTEGER REFERENCES topics(id) ON DELETE SET NULL;
CREATE INDEX questions_topic_idx ON questions (topic_id);

-- (2) "Юуг оролдсон бэ": оюутны өөрийн оролдлого. Хиймэл оюун ухааны сэжүүр авахад шаардлагатай.
ALTER TABLE questions ADD COLUMN attempt TEXT;

-- (3) Хиймэл оюун ухааны сэжүүр. Бэлэн хариулт биш, дараагийн алхмыг чиглүүлнэ. Баталгаажаагүй гэж харагдана.
CREATE TABLE ai_hints (
  id            SERIAL PRIMARY KEY,
  question_id   INTEGER      NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  requested_by  INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body          TEXT         NOT NULL,
  model         VARCHAR(80),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX ai_hints_question_idx ON ai_hints (question_id, created_at);
CREATE INDEX ai_hints_user_idx ON ai_hints (requested_by, created_at);

-- (4) Туслагчдын баталгаажуулалт. Тухайн хичээлийн туслагч оюутан хариултыг зөв гэж үнэлнэ.
--     Хоёроос доошгүй үнэлгээтэй хариулт "Баталгаажсан" болно (тоог Service тооцно).
CREATE TABLE answer_verifications (
  user_id     INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  answer_id   INTEGER     NOT NULL REFERENCES answers(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, answer_id)
);
CREATE INDEX answer_verifications_answer_idx ON answer_verifications (answer_id);

-- (5) Сорилын асуулт: баталгаажсан хариултаас оюутан зохионо. Хичээл, сэдвийг эх асуултаас өвлөнө.
CREATE TABLE quiz_questions (
  id                  SERIAL PRIMARY KEY,
  author_id           INTEGER      NOT NULL REFERENCES users(id),
  source_question_id  INTEGER      NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  source_answer_id    INTEGER      REFERENCES answers(id) ON DELETE SET NULL,
  subject_id          INTEGER      NOT NULL REFERENCES subjects(id),
  topic_id            INTEGER      REFERENCES topics(id) ON DELETE SET NULL,
  prompt              TEXT         NOT NULL,
  explanation         TEXT         NOT NULL,
  is_hidden           BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at          TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX quiz_questions_subject_idx ON quiz_questions (subject_id, created_at DESC);
CREATE INDEX quiz_questions_source_idx ON quiz_questions (source_question_id);

-- Дөрвөн хувилбар, яг нэг нь зөв
CREATE TABLE quiz_options (
  id                SERIAL PRIMARY KEY,
  quiz_question_id  INTEGER      NOT NULL REFERENCES quiz_questions(id) ON DELETE CASCADE,
  position          SMALLINT     NOT NULL CHECK (position BETWEEN 1 AND 4),
  body              VARCHAR(300) NOT NULL,
  is_correct        BOOLEAN      NOT NULL DEFAULT FALSE,
  UNIQUE (quiz_question_id, position)
);
CREATE UNIQUE INDEX quiz_options_one_correct ON quiz_options (quiz_question_id) WHERE is_correct;

-- Оролдлого бүрийг хадгална. Хүндрэлийн статистикт оюутан бүрийн эхний оролдлогыг л тооцно.
CREATE TABLE quiz_attempts (
  id                SERIAL PRIMARY KEY,
  user_id           INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  quiz_question_id  INTEGER     NOT NULL REFERENCES quiz_questions(id) ON DELETE CASCADE,
  option_id         INTEGER     NOT NULL REFERENCES quiz_options(id) ON DELETE CASCADE,
  is_correct        BOOLEAN     NOT NULL,
  duration_ms       INTEGER     CHECK (duration_ms IS NULL OR duration_ms BETWEEN 0 AND 3600000),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX quiz_attempts_question_idx ON quiz_attempts (quiz_question_id, user_id, created_at);
CREATE INDEX quiz_attempts_user_idx ON quiz_attempts (user_id, created_at DESC);

-- "Тустай / тусгүй" үнэлгээ
CREATE TABLE quiz_ratings (
  user_id           INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  quiz_question_id  INTEGER     NOT NULL REFERENCES quiz_questions(id) ON DELETE CASCADE,
  helpful           BOOLEAN     NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, quiz_question_id)
);

-- (6) Мэдэгдэл: хариулт баталгаажсан, хариултаас сорил зохиогдсон
ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE notifications ADD CONSTRAINT notifications_type_check
  CHECK (type IN ('new_answer', 'accepted', 'new_question', 'vote', 'followed_answer', 'verified', 'quiz_created'));
