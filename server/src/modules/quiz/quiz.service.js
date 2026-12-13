import { withTransaction } from '../../db.js';
import { badRequest, forbidden, notFound } from '../../lib/errors.js';
import { authorFor } from '../../lib/authors.js';
import { MIN_ATTEMPTS_FOR_STATS, verifyThresholdFor } from '../../lib/learning.js';
import { findSubjectById } from '../subjects/subjects.repo.js';
import { notify } from '../messages/messages.service.js';
import * as repo from './quiz.repo.js';

// 2-р шат: мэдлэг бүтээх, сорих. 3-р шат: ахиц хэмжих, дахин суралцах.

const isAdmin = (u) => u.role === 'admin';

// Сорил зохиох эх сурвалж: зөвхөн баталгаажсан хариулт. Хиймэл оюун ухаан сорил зохиохгүй.
export async function getSource(user, answerId) {
  const s = await repo.findSource(answerId);
  if (!s || s.answer_hidden || s.question_hidden) throw notFound('Хариулт олдсонгүй');
  return {
    answerId: s.answer_id,
    answerBody: s.answer_body,
    question: { id: s.question_id, title: s.question_title },
    subject: { id: s.subject_id, name: s.subject_name },
    topic: s.topic_id ? { id: s.topic_id, name: s.topic_name } : null,
    verifyCount: s.verify_count,
    verifyThreshold: verifyThresholdFor(s.subject_helpers),
    isVerified: s.verify_count >= verifyThresholdFor(s.subject_helpers),
  };
}

export async function createQuiz(user, { sourceAnswerId, prompt, options, correctIndex, explanation }) {
  const source = await repo.findSource(sourceAnswerId);
  if (!source || source.answer_hidden || source.question_hidden) throw notFound('Эх хариулт олдсонгүй');
  if (source.verify_count < verifyThresholdFor(source.subject_helpers)) {
    throw badRequest('Сорилыг зөвхөн туслагчид зөв гэж үнэлсэн хариултаас зохионо');
  }
  const id = await withTransaction(async (db) => {
    const quizId = await repo.createQuiz(db, { authorId: user.id, source, prompt, explanation, options, correctIndex });
    // Хариултын зохиогчид: түүний тайлбараас сорил зохиогдсоныг мэдэгдэнэ
    const { rows } = await db.query('SELECT author_id FROM answers WHERE id = $1', [source.answer_id]);
    if (rows[0] && rows[0].author_id !== user.id) {
      await notify({ userId: rows[0].author_id, type: 'quiz_created', questionId: source.question_id }, db);
    }
    return quizId;
  });
  return id;
}

const toListItem = (r, viewer) => ({
  id: r.id,
  prompt: r.prompt,
  createdAt: r.created_at,
  subject: { id: r.subject_id, name: r.subject_name },
  topic: r.topic_id ? { id: r.topic_id, name: r.topic_name } : null,
  author: authorFor(r, viewer),
  isMine: r.author_id === viewer.id,
  attemptCount: r.attempt_count,
  helpfulCount: r.helpful_count,
  notHelpfulCount: r.not_helpful_count,
  // Миний сүүлийн оролдлого: null = бодоогүй
  myResult: r.my_last_correct === null ? null : r.my_last_correct ? 'correct' : 'wrong',
});

export async function listQuizzes(filters, viewer) {
  const rows = await repo.listQuizzes({ ...filters, viewerId: viewer.id });
  return {
    page: filters.page,
    total: rows[0]?.total ?? 0,
    pageSize: filters.limit,
    quizzes: rows.map((r) => toListItem(r, viewer)),
  };
}

async function requireVisibleQuiz(id, viewer) {
  const q = await repo.findQuiz(id);
  if (!q || ((q.is_hidden || q.source_hidden) && !isAdmin(viewer))) throw notFound('Сорил олдсонгүй');
  return q;
}

// Зөв хариулт, тайлбарыг зөвхөн оролдсоны дараа (эсвэл зохиогчид) харуулна
export async function getQuiz(id, viewer) {
  const q = await requireVisibleQuiz(id, viewer);
  const isMine = q.author_id === viewer.id;
  const [options, last, stats, rating] = await Promise.all([
    repo.listOptions(id), repo.lastAttempt(id, viewer.id), repo.quizStats(id), repo.myRating(id, viewer.id),
  ]);
  const reveal = isMine || !!last;
  return {
    id: q.id,
    prompt: q.prompt,
    createdAt: q.created_at,
    subject: { id: q.subject_id, name: q.subject_name },
    topic: q.topic_id ? { id: q.topic_id, name: q.topic_name } : null,
    source: { questionId: q.source_question_id, title: q.source_title, answerId: q.source_answer_id },
    author: authorFor(q, viewer),
    isMine,
    options: options.map((o) => ({ id: o.id, position: o.position, body: o.body })),
    correctOptionId: reveal ? options.find((o) => o.is_correct)?.id ?? null : null,
    explanation: reveal ? q.explanation : null,
    myLastAttempt: last,
    myRating: rating,
    canRate: !isMine && !!last,
    stats: {
      attempts: stats.attempts,
      // Цөөн оролдлогоос хувь гаргахгүй
      wrongRate: stats.attempts >= MIN_ATTEMPTS_FOR_STATS ? Math.round((100 * stats.wrong) / stats.attempts) : null,
      minAttempts: MIN_ATTEMPTS_FOR_STATS,
      helpful: stats.helpful,
      notHelpful: stats.notHelpful,
    },
  };
}

export async function attempt(user, quizId, { optionId, durationMs }) {
  const q = await requireVisibleQuiz(quizId, user);
  if (q.author_id === user.id) throw forbidden('Өөрийн зохиосон сорилыг бөглөх боломжгүй');
  const options = await repo.listOptions(quizId);
  const chosen = options.find((o) => o.id === optionId);
  if (!chosen) throw badRequest('Хариултын хувилбар буруу байна');
  const first = await repo.insertAttempt({ userId: user.id, quizId, optionId, isCorrect: chosen.is_correct, durationMs });
  return {
    isCorrect: chosen.is_correct,
    correctOptionId: options.find((o) => o.is_correct).id,
    explanation: q.explanation,
    firstAttempt: first,
    source: { questionId: q.source_question_id, title: q.source_title },
  };
}

export async function rate(user, quizId, helpful) {
  const q = await requireVisibleQuiz(quizId, user);
  if (q.author_id === user.id) throw forbidden('Өөрийн сорилыг үнэлэх боломжгүй');
  if (!(await repo.hasAttempted(quizId, user.id))) throw forbidden('Эхлээд сорилыг бөглөнө үү');
  await repo.upsertRating(quizId, user.id, helpful);
  return { myRating: helpful, ...(await repo.quizStats(quizId)) };
}

export async function deleteQuiz(user, quizId) {
  const q = await requireVisibleQuiz(quizId, user);
  if (q.author_id !== user.id && !isAdmin(user)) throw forbidden();
  await repo.deleteQuiz(quizId);
}

// Давтлагын багц: нэг сэдэв эсвэл хичээлээр хэдэн асуултыг дараалан бодуулна
export const PRACTICE_SIZE = 5;
export async function practice(user, { subjectId, topicId, review }) {
  return { quizIds: await repo.practiceIds({ userId: user.id, subjectId, topicId, review, size: PRACTICE_SIZE }) };
}

// ------------------------------------------------------------------- Ахиц

const pct = (part, whole) => (whole ? Math.round((100 * part) / whole) : null);

export async function myProgress(user) {
  const [summary, bySubject, review] = await Promise.all([
    repo.progressSummary(user.id), repo.progressBySubject(user.id), repo.toReview(user.id),
  ]);
  return {
    attempted: summary.attempted,
    totalAttempts: summary.total_attempts,
    firstCorrectRate: pct(summary.first_correct, summary.attempted),
    created: summary.created,
    bySubject: bySubject.map((s) => ({ id: s.id, name: s.name, attempted: s.attempted, correctRate: pct(s.correct, s.attempted) })),
    toReview: review,
  };
}

export async function hardQuizzes(subjectId) {
  const s = await findSubjectById(subjectId);
  if (!s || !s.isActive) throw notFound('Хичээл олдсонгүй');
  return { minAttempts: MIN_ATTEMPTS_FOR_STATS, quizzes: await repo.hardQuizzes(subjectId, MIN_ATTEMPTS_FOR_STATS) };
}

