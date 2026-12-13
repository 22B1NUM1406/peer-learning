import { query } from '../../db.js';
import { helperCountSql } from '../../lib/learning.js';

// Сорилын модуль: баталгаажсан хариултаас зохиосон сорил, оролдлого, үнэлгээ, ахиц.
// Хүндрэлийн статистикт оюутан бүрийн ЭХНИЙ оролдлогыг л тооцно: дахин бодож зөв хариулсан нь
// асуултыг хялбар болгохгүй. Сорил зохиогчийн оролдлого статистикт орохгүй (тэр хариуг мэднэ).

// Эх хариулт: сорил зохиохын өмнө харуулах, баталгаажсан эсэхийг шалгах
export async function findSource(answerId) {
  const { rows } = await query(
    `SELECT a.id AS answer_id, a.body AS answer_body, a.is_hidden AS answer_hidden,
            q.id AS question_id, q.title AS question_title, q.is_hidden AS question_hidden,
            q.subject_id, s.name AS subject_name, q.topic_id, t.name AS topic_name,
            (SELECT COUNT(*)::int FROM answer_verifications av WHERE av.answer_id = a.id) AS verify_count,
            ${helperCountSql('q.subject_id')} AS subject_helpers
       FROM answers a
       JOIN questions q ON q.id = a.question_id
       JOIN subjects s ON s.id = q.subject_id
       LEFT JOIN topics t ON t.id = q.topic_id
      WHERE a.id = $1`,
    [answerId],
  );
  return rows[0] ?? null;
}

export async function createQuiz(db, { authorId, source, prompt, explanation, options, correctIndex }) {
  const { rows } = await db.query(
    `INSERT INTO quiz_questions (author_id, source_question_id, source_answer_id, subject_id, topic_id, prompt, explanation)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
    [authorId, source.question_id, source.answer_id, source.subject_id, source.topic_id, prompt, explanation],
  );
  const id = rows[0].id;
  for (let i = 0; i < options.length; i += 1) {
    await db.query(
      'INSERT INTO quiz_options (quiz_question_id, position, body, is_correct) VALUES ($1, $2, $3, $4)',
      [id, i + 1, options[i], i === correctIndex],
    );
  }
  return id;
}

// Сорилын эх хариулт нуугдсан эсвэл устсан бол сорил ч харагдахгүй: буруу хариулт сорилд тархахаас сэргийлнэ
const SOURCE_ANSWER_OK = 'EXISTS (SELECT 1 FROM answers sa WHERE sa.id = qq.source_answer_id AND NOT sa.is_hidden)';

// Харагдах сорил: өөрөө, эх асуулт, эх хариулт нь нуугдаагүй
const VISIBLE = `NOT qq.is_hidden AND NOT sq.is_hidden AND ${SOURCE_ANSWER_OK}`;

// Оюутан бүрийн эхний оролдлого (зохиогчийнхыг хасна)
const FIRST_ATTEMPTS = `(
  SELECT DISTINCT ON (at.user_id, at.quiz_question_id) at.user_id, at.quiz_question_id, at.is_correct
    FROM quiz_attempts at JOIN quiz_questions q0 ON q0.id = at.quiz_question_id
   WHERE at.user_id <> q0.author_id
   ORDER BY at.user_id, at.quiz_question_id, at.created_at, at.id)`;

export async function listQuizzes({ subjectId, topicId, sort, viewerId, limit, offset }) {
  const order = sort === 'helpful'
    ? '(helpful_count - not_helpful_count) DESC, qq.created_at DESC'
    : 'qq.created_at DESC';
  const { rows } = await query(
    `SELECT qq.id, qq.prompt, qq.created_at, qq.author_id, u.name AS author_name, u.reputation AS author_reputation,
            s.id AS subject_id, s.name AS subject_name, t.id AS topic_id, t.name AS topic_name,
            (SELECT COUNT(*)::int FROM ${FIRST_ATTEMPTS} fa WHERE fa.quiz_question_id = qq.id) AS attempt_count,
            (SELECT COUNT(*)::int FROM quiz_ratings r WHERE r.quiz_question_id = qq.id AND r.helpful) AS helpful_count,
            (SELECT COUNT(*)::int FROM quiz_ratings r WHERE r.quiz_question_id = qq.id AND NOT r.helpful) AS not_helpful_count,
            (SELECT at.is_correct FROM quiz_attempts at WHERE at.quiz_question_id = qq.id AND at.user_id = $3
              ORDER BY at.created_at DESC, at.id DESC LIMIT 1) AS my_last_correct,
            COUNT(*) OVER()::int AS total
       FROM quiz_questions qq
       JOIN questions sq ON sq.id = qq.source_question_id
       JOIN users u ON u.id = qq.author_id
       JOIN subjects s ON s.id = qq.subject_id
       LEFT JOIN topics t ON t.id = qq.topic_id
      WHERE ${VISIBLE}
        AND ($1::int IS NULL OR qq.subject_id = $1)
        AND ($2::int IS NULL OR qq.topic_id = $2)
      ORDER BY ${order}
      LIMIT $4 OFFSET $5`,
    [subjectId ?? null, topicId ?? null, viewerId, limit, offset],
  );
  return rows;
}

export async function findQuiz(id) {
  const { rows } = await query(
    `SELECT qq.id, qq.prompt, qq.explanation, qq.created_at, qq.is_hidden, (sq.is_hidden OR NOT ${SOURCE_ANSWER_OK}) AS source_hidden,
            qq.author_id, u.name AS author_name, u.reputation AS author_reputation,
            qq.source_question_id, sq.title AS source_title, qq.source_answer_id,
            s.id AS subject_id, s.name AS subject_name, t.id AS topic_id, t.name AS topic_name
       FROM quiz_questions qq
       JOIN questions sq ON sq.id = qq.source_question_id
       JOIN users u ON u.id = qq.author_id
       JOIN subjects s ON s.id = qq.subject_id
       LEFT JOIN topics t ON t.id = qq.topic_id
      WHERE qq.id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function listOptions(quizId) {
  const { rows } = await query(
    'SELECT id, position, body, is_correct FROM quiz_options WHERE quiz_question_id = $1 ORDER BY position',
    [quizId],
  );
  return rows;
}

export async function lastAttempt(quizId, userId) {
  const { rows } = await query(
    `SELECT option_id AS "optionId", is_correct AS "isCorrect", created_at AS "createdAt"
       FROM quiz_attempts WHERE quiz_question_id = $1 AND user_id = $2
      ORDER BY created_at DESC, id DESC LIMIT 1`,
    [quizId, userId],
  );
  return rows[0] ?? null;
}

export async function quizStats(quizId) {
  const { rows } = await query(
    `SELECT COUNT(*)::int AS attempts, COUNT(*) FILTER (WHERE NOT fa.is_correct)::int AS wrong
       FROM ${FIRST_ATTEMPTS} fa WHERE fa.quiz_question_id = $1`,
    [quizId],
  );
  const r = await query(
    `SELECT COUNT(*) FILTER (WHERE helpful)::int AS helpful, COUNT(*) FILTER (WHERE NOT helpful)::int AS "notHelpful"
       FROM quiz_ratings WHERE quiz_question_id = $1`,
    [quizId],
  );
  return { ...rows[0], ...r.rows[0] };
}

export async function myRating(quizId, userId) {
  const { rows } = await query('SELECT helpful FROM quiz_ratings WHERE quiz_question_id = $1 AND user_id = $2', [quizId, userId]);
  return rows[0] ? rows[0].helpful : null;
}

export async function insertAttempt({ userId, quizId, optionId, isCorrect, durationMs }) {
  const { rows } = await query(
    `INSERT INTO quiz_attempts (user_id, quiz_question_id, option_id, is_correct, duration_ms)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING (SELECT COUNT(*)::int FROM quiz_attempts WHERE user_id = $1 AND quiz_question_id = $2) = 0 AS first`,
    [userId, quizId, optionId, isCorrect, durationMs ?? null],
  );
  return rows[0].first;
}

export async function hasAttempted(quizId, userId) {
  const r = await query('SELECT 1 FROM quiz_attempts WHERE quiz_question_id = $1 AND user_id = $2 LIMIT 1', [quizId, userId]);
  return r.rowCount > 0;
}

export async function upsertRating(quizId, userId, helpful) {
  await query(
    `INSERT INTO quiz_ratings (user_id, quiz_question_id, helpful) VALUES ($1, $2, $3)
     ON CONFLICT (user_id, quiz_question_id) DO UPDATE SET helpful = EXCLUDED.helpful, created_at = now()`,
    [userId, quizId, helpful],
  );
}

export async function deleteQuiz(id) {
  await query('DELETE FROM quiz_questions WHERE id = $1', [id]);
}

// Давтлагын багц: бодоогүй сорил эхэнд, дараа нь сүүлд алдсан, дараа нь эртхэн бодсон.
// review = true бол зөвхөн сүүлд буруу хариулсан сорилууд. Өөрийн зохиосныг оруулахгүй.
export async function practiceIds({ userId, subjectId, topicId, review, size }) {
  const { rows } = await query(
    `SELECT qq.id
       FROM quiz_questions qq
       JOIN questions sq ON sq.id = qq.source_question_id
       LEFT JOIN LATERAL (
         SELECT at.is_correct, at.created_at FROM quiz_attempts at
          WHERE at.user_id = $1 AND at.quiz_question_id = qq.id
          ORDER BY at.created_at DESC, at.id DESC LIMIT 1) l ON TRUE
      WHERE ${VISIBLE} AND qq.author_id <> $1
        AND ($2::int IS NULL OR qq.subject_id = $2)
        AND ($3::int IS NULL OR qq.topic_id = $3)
        AND (NOT $4 OR l.is_correct = FALSE)
      ORDER BY CASE WHEN l.is_correct IS NULL THEN 0 WHEN NOT l.is_correct THEN 1 ELSE 2 END,
               l.created_at NULLS FIRST, random()
      LIMIT $5`,
    [userId, subjectId ?? null, topicId ?? null, review, size],
  );
  return rows.map((r) => r.id);
}

// ------------------------------------------------------------------- Ахиц

// Зөвхөн тухайн оюутанд харагдана (GET /api/me/progress)
export async function progressSummary(userId) {
  const { rows } = await query(
    `WITH mine AS (
       SELECT DISTINCT ON (at.quiz_question_id) at.quiz_question_id, at.is_correct
         FROM quiz_attempts at
         JOIN quiz_questions qq ON qq.id = at.quiz_question_id
         JOIN questions sq ON sq.id = qq.source_question_id
        WHERE at.user_id = $1 AND ${VISIBLE}
        ORDER BY at.quiz_question_id, at.created_at, at.id)
     SELECT COUNT(*)::int AS attempted,
            COUNT(*) FILTER (WHERE is_correct)::int AS first_correct,
            (SELECT COUNT(*)::int FROM quiz_attempts WHERE user_id = $1) AS total_attempts,
            (SELECT COUNT(*)::int FROM quiz_questions WHERE author_id = $1 AND NOT is_hidden) AS created
       FROM mine`,
    [userId],
  );
  return rows[0];
}

export async function progressBySubject(userId) {
  const { rows } = await query(
    `WITH first AS (
       SELECT DISTINCT ON (at.quiz_question_id) at.quiz_question_id, at.is_correct
         FROM quiz_attempts at WHERE at.user_id = $1
        ORDER BY at.quiz_question_id, at.created_at, at.id)
     SELECT s.id, s.name, COUNT(*)::int AS attempted, COUNT(*) FILTER (WHERE f.is_correct)::int AS correct
       FROM first f
       JOIN quiz_questions qq ON qq.id = f.quiz_question_id
       JOIN questions sq ON sq.id = qq.source_question_id
       JOIN subjects s ON s.id = qq.subject_id
      WHERE ${VISIBLE}
      GROUP BY s.id ORDER BY attempted DESC, s.name`,
    [userId],
  );
  return rows;
}

// Хамгийн сүүлийн оролдлого нь буруу байгаа сорилууд: дахин давтах жагсаалт
export async function toReview(userId, limit = 20) {
  const { rows } = await query(
    `WITH last AS (
       SELECT DISTINCT ON (at.quiz_question_id) at.quiz_question_id, at.is_correct, at.created_at
         FROM quiz_attempts at WHERE at.user_id = $1
        ORDER BY at.quiz_question_id, at.created_at DESC, at.id DESC)
     SELECT qq.id, qq.prompt, s.id AS "subjectId", s.name AS "subjectName",
            t.id AS "topicId", t.name AS "topicName", l.created_at AS "attemptedAt"
       FROM last l
       JOIN quiz_questions qq ON qq.id = l.quiz_question_id
       JOIN questions sq ON sq.id = qq.source_question_id
       JOIN subjects s ON s.id = qq.subject_id
       LEFT JOIN topics t ON t.id = qq.topic_id
      WHERE NOT l.is_correct AND ${VISIBLE}
      ORDER BY l.created_at DESC LIMIT $2`,
    [userId, limit],
  );
  return rows;
}

// Хичээлийн хамгийн их алдагдсан сорилууд. Оюутны нэр орохгүй, зөвхөн тоо.
export async function hardQuizzes(subjectId, minAttempts, limit = 5) {
  const { rows } = await query(
    `SELECT qq.id, qq.prompt, t.id AS "topicId", t.name AS "topicName",
            COUNT(*)::int AS attempts, COUNT(*) FILTER (WHERE NOT fa.is_correct)::int AS wrong,
            round(100.0 * COUNT(*) FILTER (WHERE NOT fa.is_correct) / COUNT(*))::int AS "wrongRate"
       FROM ${FIRST_ATTEMPTS} fa
       JOIN quiz_questions qq ON qq.id = fa.quiz_question_id
       JOIN questions sq ON sq.id = qq.source_question_id
       LEFT JOIN topics t ON t.id = qq.topic_id
      WHERE qq.subject_id = $1 AND ${VISIBLE}
      GROUP BY qq.id, t.id
     HAVING COUNT(*) >= $2 AND COUNT(*) FILTER (WHERE NOT fa.is_correct) > 0
      ORDER BY "wrongRate" DESC, attempts DESC, qq.id
      LIMIT $3`,
    [subjectId, minAttempts, limit],
  );
  return rows;
}
