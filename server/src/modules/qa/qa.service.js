import { withTransaction } from '../../db.js';
import { badRequest, conflict, forbidden, notFound, tooMany } from '../../lib/errors.js';
import { authorFor } from '../../lib/authors.js';
import { findSubjectById } from '../subjects/subjects.repo.js';
import { requireTopicOfSubject } from '../subjects/subjects.service.js';
import { notify, notifyFollowers, notifySubjectHelpers, markReadForQuestion } from '../messages/messages.service.js';
import { revokeAnswerPoints } from '../rating/rating.service.js';
import { generateHint } from '../../lib/ai.js';
import { verifyThresholdFor } from '../../lib/learning.js';
import * as repo from './qa.repo.js';

// Q&A модуль: асуулт, хариулт, сэтгэгдэл, нэр нууцлах (FR-05–FR-10, FR-14, FR-20)

const isAdmin = (u) => u?.role === 'admin';

async function requireActiveSubject(subjectId) {
  const s = await findSubjectById(subjectId);
  if (!s || !s.isActive) throw badRequest('Хичээл олдсонгүй эсвэл идэвхгүй');
}

// Нуугдсан асуултыг зөвхөн админ харна
async function requireVisibleQuestion(id, viewer) {
  const q = await repo.findQuestion(id);
  if (!q || (q.is_hidden && !isAdmin(viewer))) throw notFound('Асуулт олдсонгүй');
  return q;
}

// --------------------------------------------------------------- Асуулт

export async function createQuestion(user, data) {
  await requireActiveSubject(data.subjectId);
  await requireTopicOfSubject(data.topicId, data.subjectId);
  const id = await repo.createQuestion({ authorId: user.id, ...data });
  // FR-28, FR-35: тухайн хичээлд туслах боломжтой оюутнуудад мэдэгдэнэ.
  // Хэдэн хүнд очсоныг буцааж асуугчид харуулна (Нильсен 1: системийн төлөвийг харуулах).
  const notified = await notifySubjectHelpers({ subjectId: data.subjectId, questionId: id, exceptUserId: user.id });
  return { id, notified };
}

// P4: асуулт, хариултууд, сэтгэгдлүүдийг нэг хариунд нэгтгэнэ.
// viewer = null бол нэвтрээгүй зочин: агуулгыг уншина, харин оюутнуудын нэр харагдахгүй (lib/authors.js).
export async function getQuestion(id, viewer) {
  const viewerId = viewer?.id ?? 0;
  const q = await repo.getQuestion(id);
  if (!q || (q.is_hidden && !isAdmin(viewer))) throw notFound('Асуулт олдсонгүй');

  const [answers, comments, , bookmarked, hints] = await Promise.all([
    repo.getAnswers(id, viewerId, { includeHidden: isAdmin(viewer) }),
    repo.getComments(id),
    viewer ? markReadForQuestion(viewer.id, id) : null,
    viewer ? repo.isBookmarked(viewer.id, id) : false,
    repo.listHints(id),
  ]);
  const isMine = q.author_id === viewerId;

  const toComment = (c) => ({
    id: c.id, body: c.body, createdAt: c.created_at,
    author: viewer ? { id: c.author_id, name: c.author_name } : null,
    canDelete: c.author_id === viewerId,
  });

  return {
    id: q.id,
    title: q.title,
    body: q.body,
    createdAt: q.created_at,
    subject: { id: q.subject_id, name: q.subject_name },
    topic: q.topic_id ? { id: q.topic_id, name: q.topic_name } : null,
    // FR-37: асуугч нуусан бол оролдлого зөвхөн өөрт нь (болон админд) харагдана; сэжүүрт ашиглагдсаар байна
    attempt: q.attempt_public || isMine || isAdmin(viewer) ? q.attempt : null,
    attemptPublic: q.attempt_public,
    hasAttempt: !!q.attempt,
    isAnonymous: q.is_anonymous,
    isHidden: q.is_hidden,
    author: authorFor(q, viewer, { anonymous: q.is_anonymous }),
    isMine,
    // Хиймэл оюун ухааны сэжүүр: хэн авсныг харуулахгүй (нэрээ нуусан асуултыг задлахгүйн тулд)
    hints,
    hintsLeft: Math.max(0, MAX_HINTS_PER_QUESTION - hints.length),
    canRequestHint: isMine && !!q.attempt && hints.length < MAX_HINTS_PER_QUESTION,
    acceptedAnswerId: q.accepted_answer_id,
    bookmarkedByMe: bookmarked,
    // FR-06: хариулттай асуултыг мэдлэгийн санд үлдээхийн тулд устгахыг хориглоно
    canDelete: q.author_id === viewerId && answers.length === 0,
    comments: comments.filter((c) => c.question_id === q.id).map(toComment),
    answers: answers.map((a) => ({
      id: a.id,
      body: a.body,
      createdAt: a.created_at,
      isHidden: a.is_hidden,
      author: authorFor(a, viewer),
      isMine: a.author_id === viewerId,
      isAccepted: a.is_accepted,
      voteCount: a.vote_count,
      votedByMe: a.voted_by_me,
      // FR-32: хариулагчийн тухайн хичээлд "тусалсан" хариултын тоо (туршлага)
      authorAcceptedInSubject: a.author_accepted_in_subject,
      verifyCount: a.verify_count,
      // Туслагч цөөн хичээлд 1, бусад хичээлд 2 баталгаажуулалт (lib/learning.js)
      verifyThreshold: verifyThresholdFor(a.subject_helpers),
      isVerified: a.verify_count >= verifyThresholdFor(a.subject_helpers),
      verifiedByMe: a.verified_by_me,
      quizCount: a.quiz_count,
      // Тухайн хичээлийн туслагч л баталгаажуулна; өөрийн хариулт, өөрийн асуултын хариултыг биш
      canVerify: a.viewer_is_helper && a.author_id !== viewerId && !isMine && !a.is_hidden,
      comments: comments.filter((c) => c.answer_id === a.id).map(toComment),
    })),
  };
}

export async function updateQuestion(user, id, changes) {
  const q = await requireVisibleQuestion(id, user);
  if (q.author_id !== user.id) throw forbidden();
  if (changes.subjectId) await requireActiveSubject(changes.subjectId);
  const subjectId = changes.subjectId ?? q.subject_id;
  // Хичээл солигдвол хуучин сэдэв шинэ хичээлд хамаарахгүй тул арилгана
  if (changes.topicId === undefined && changes.subjectId && changes.subjectId !== q.subject_id) changes.topicId = null;
  if (changes.topicId) await requireTopicOfSubject(changes.topicId, subjectId);
  await repo.updateQuestion(id, changes);
}

export async function deleteQuestion(user, id) {
  const q = await requireVisibleQuestion(id, user);
  if (q.author_id !== user.id) throw forbidden();
  if (q.answer_count > 0) throw conflict('Хариулттай асуултыг устгах боломжгүй: мэдлэгийн санд хадгалагдана');
  await repo.deleteQuestion(id);
}

// ------------------------------------------- Хиймэл оюун ухааны сэжүүр

export const MAX_HINTS_PER_QUESTION = 3;
export const HINTS_PER_DAY = 15;

// Оюутан эхлээд өөрөө оролдож, түүнийгээ бичсэний дараа л сэжүүр авна. Сэжүүр бэлэн хариулт биш.
export async function requestHint(user, questionId) {
  const q = await requireVisibleQuestion(questionId, user);
  if (q.author_id !== user.id) throw forbidden('Сэжүүрийг асуулт тавьсан оюутан авна');
  const full = await repo.getQuestion(questionId);
  if (!full.attempt) throw badRequest('Эхлээд “Юуг оролдсон бэ” хэсэгт өөрийн оролдлогоо бичнэ үү');
  const previous = await repo.listHints(questionId);
  if (previous.length >= MAX_HINTS_PER_QUESTION) throw conflict(`Нэг асуултад ${MAX_HINTS_PER_QUESTION} хүртэл сэжүүр авна`);
  if ((await repo.countHintsByUserToday(user.id)) >= HINTS_PER_DAY) throw tooMany(`Нэг өдөрт ${HINTS_PER_DAY} хүртэл сэжүүр авна`);

  const { text, model } = await generateHint({
    subject: full.subject_name,
    topic: full.topic_name,
    title: full.title,
    body: full.body,
    attempt: full.attempt,
    previousHints: previous.map((h) => h.body),
    hintNumber: previous.length + 1,
    maxHints: MAX_HINTS_PER_QUESTION,
  });
  const hint = await repo.createHint({ questionId, userId: user.id, body: text.slice(0, 4000), model });
  return { hint, hintsLeft: MAX_HINTS_PER_QUESTION - previous.length - 1 };
}

// --------------------------------------------------------------- Хариулт

export async function createAnswer(user, questionId, body) {
  const q = await requireVisibleQuestion(questionId, user);
  const id = await repo.createAnswer({ questionId, authorId: user.id, body });
  // FR-19: асуугчид мэдэгдэнэ (өөрийн асуултад хариулбал мэдэгдэхгүй)
  if (q.author_id !== user.id) await notify({ userId: q.author_id, type: 'new_answer', questionId });
  // FR-35: асуултыг хадгалсан оюутнуудад мэдэгдэнэ
  await notifyFollowers({ questionId, exceptUserIds: [user.id, q.author_id] });
  return id;
}

async function requireOwnAnswer(user, id) {
  const a = await repo.findAnswer(id);
  if (!a || a.is_hidden || a.question_hidden) throw notFound('Хариулт олдсонгүй');
  if (a.author_id !== user.id) throw forbidden();
  return a;
}

export async function updateAnswer(user, id, body) {
  await requireOwnAnswer(user, id);
  await repo.updateAnswer(id, body);
}

export async function deleteAnswer(user, id) {
  const a = await requireOwnAnswer(user, id);
  await removeAnswer(a);
}

// Эзэн болон админ (Moderation) хоёулаа ашиглана: оноог буцааж, хариултыг устгана
export async function removeAnswer(answer) {
  await withTransaction(async (db) => {
    await revokeAnswerPoints(db, answer);
    await repo.deleteAnswer(answer.id, db); // accepted_answer_id нь ON DELETE SET NULL-ээр цэвэрлэгдэнэ
  });
}

// ------------------------------------------------------------- Сэтгэгдэл

export async function commentOnQuestion(user, questionId, body) {
  await requireVisibleQuestion(questionId, user);
  return repo.createComment({ authorId: user.id, questionId, body });
}

export async function commentOnAnswer(user, answerId, body) {
  const a = await repo.findAnswer(answerId);
  if (!a || a.is_hidden || a.question_hidden) throw notFound('Хариулт олдсонгүй');
  return repo.createComment({ authorId: user.id, answerId, body });
}

export async function deleteComment(user, id) {
  const c = await repo.findComment(id);
  if (!c) throw notFound('Сэтгэгдэл олдсонгүй');
  if (c.author_id !== user.id) throw forbidden();
  await repo.deleteComment(id);
}

// ------------------------------------------------------------- Хадгалах (санал 7)

export async function bookmark(user, questionId, on) {
  await requireVisibleQuestion(questionId, user);
  if (on) await repo.addBookmark(user.id, questionId);
  else await repo.removeBookmark(user.id, questionId);
  return { bookmarked: on };
}

// FR-33: асуултын хуудсанд төстэй асуултууд
export async function related(user, questionId) {
  await requireVisibleQuestion(questionId, user);
  return repo.relatedQuestions(questionId);
}
