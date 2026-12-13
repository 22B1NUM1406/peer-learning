import { badRequest } from '../../lib/errors.js';
import { optionalBoolean, optionalId, optionalString, requireId, requireString } from '../../lib/validate.js';
import * as service from './qa.service.js';

const TITLE = { min: 5, max: 200 };
const BODY = { min: 10, max: 10000 };
const ATTEMPT = { min: 10, max: 5000 };

// topicId: undefined = өөрчлөхгүй, null/'' = арилгах, тоо = онооно
const topicParam = (v) => (v === undefined ? undefined : v === null || v === '' ? null : requireId(v, 'Сэдэв'));
// FR-37: оролдлого заавал. Засахдаа undefined = өөрчлөхгүй; хоосон болгож арилгах боломжгүй.
const attemptParam = (v) => (v === undefined ? undefined : requireString(v, 'Оролдлого', ATTEMPT));

export async function createQuestion(req, res) {
  const b = req.body ?? {};
  const { id, notified } = await service.createQuestion(req.user, {
    title: requireString(b.title, 'Гарчиг', TITLE),
    body: requireString(b.body, 'Агуулга', BODY),
    subjectId: requireId(b.subjectId, 'Хичээл'),
    isAnonymous: optionalBoolean(b.isAnonymous, 'isAnonymous') ?? false,
    topicId: topicParam(b.topicId) ?? null,
    attempt: requireString(b.attempt, 'Оролдлого', ATTEMPT),
    attemptPublic: optionalBoolean(b.attemptPublic, 'attemptPublic') ?? true,
  });
  res.status(201).json({ id, notified });
}

export async function getQuestion(req, res) {
  res.json({ question: await service.getQuestion(requireId(req.params.id), req.user) });
}

export async function updateQuestion(req, res) {
  const b = req.body ?? {};
  const changes = {
    title: optionalString(b.title, 'Гарчиг', TITLE),
    body: optionalString(b.body, 'Агуулга', BODY),
    subjectId: optionalId(b.subjectId, 'Хичээл'),
    topicId: topicParam(b.topicId),
    attempt: attemptParam(b.attempt),
    attemptPublic: optionalBoolean(b.attemptPublic, 'attemptPublic'),
  };
  if (Object.values(changes).every((v) => v === undefined)) throw badRequest('Өөрчлөх талбар алга');
  await service.updateQuestion(req.user, requireId(req.params.id), changes);
  res.status(204).end();
}

export async function deleteQuestion(req, res) {
  await service.deleteQuestion(req.user, requireId(req.params.id));
  res.status(204).end();
}

export async function createAnswer(req, res) {
  const body = requireString(req.body?.body, 'Хариулт', BODY);
  res.status(201).json({ id: await service.createAnswer(req.user, requireId(req.params.id), body) });
}

export async function updateAnswer(req, res) {
  await service.updateAnswer(req.user, requireId(req.params.id), requireString(req.body?.body, 'Хариулт', BODY));
  res.status(204).end();
}

export async function deleteAnswer(req, res) {
  await service.deleteAnswer(req.user, requireId(req.params.id));
  res.status(204).end();
}

const COMMENT = { min: 2, max: 500 };

export async function commentOnQuestion(req, res) {
  const body = requireString(req.body?.body, 'Сэтгэгдэл', COMMENT);
  res.status(201).json({ id: await service.commentOnQuestion(req.user, requireId(req.params.id), body) });
}

export async function commentOnAnswer(req, res) {
  const body = requireString(req.body?.body, 'Сэтгэгдэл', COMMENT);
  res.status(201).json({ id: await service.commentOnAnswer(req.user, requireId(req.params.id), body) });
}

export async function deleteComment(req, res) {
  await service.deleteComment(req.user, requireId(req.params.id));
  res.status(204).end();
}

// PUT /api/questions/:id/bookmark, DELETE /api/questions/:id/bookmark
export async function addBookmark(req, res) {
  res.json(await service.bookmark(req.user, requireId(req.params.id), true));
}
export async function removeBookmark(req, res) {
  res.json(await service.bookmark(req.user, requireId(req.params.id), false));
}

// GET /api/questions/:id/related
export async function related(req, res) {
  res.json({ questions: await service.related(req.user, requireId(req.params.id)) });
}

// POST /api/questions/:id/hints — хиймэл оюун ухааны сэжүүр
export async function requestHint(req, res) {
  res.status(201).json(await service.requestHint(req.user, requireId(req.params.id)));
}
