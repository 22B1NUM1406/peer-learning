import { badRequest } from '../../lib/errors.js';
import { optionalId, pageParams, requireEnum, requireId, requireString } from '../../lib/validate.js';
import * as service from './quiz.service.js';

const PROMPT = { min: 10, max: 1000 };
const EXPLANATION = { min: 10, max: 2000 };
const OPTION = { min: 1, max: 300 };

// Дөрвөн хувилбар, бүгд бөглөгдсөн, давхардаагүй; зөв хариултын индекс 0–3
function parseOptions(options, correctIndex) {
  if (!Array.isArray(options) || options.length !== 4) throw badRequest('Яг дөрвөн хариултын хувилбар оруулна');
  const list = options.map((o, i) => requireString(o, `${i + 1}-р хувилбар`, OPTION));
  if (new Set(list.map((o) => o.toLowerCase())).size !== list.length) throw badRequest('Хариултын хувилбарууд давхардсан байна');
  if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) throw badRequest('Зөв хариултыг сонгоно уу');
  return list;
}

// GET /api/quizzes/source/:answerId — сорил зохиохын өмнө эх хариултыг харуулна
export async function source(req, res) {
  res.json({ source: await service.getSource(req.user, requireId(req.params.answerId)) });
}

// POST /api/quizzes
export async function create(req, res) {
  const b = req.body ?? {};
  const id = await service.createQuiz(req.user, {
    sourceAnswerId: requireId(b.sourceAnswerId, 'Эх хариулт'),
    prompt: requireString(b.prompt, 'Асуулт', PROMPT),
    options: parseOptions(b.options, b.correctIndex),
    correctIndex: b.correctIndex,
    explanation: requireString(b.explanation, 'Тайлбар', EXPLANATION),
  });
  res.status(201).json({ id });
}

// GET /api/quizzes/practice?subject=&topic=&mode=all|review — давтлагын багцын сорилын id-ууд
export async function practice(req, res) {
  res.json(await service.practice(req.user, {
    subjectId: optionalId(req.query.subject, 'Хичээл'),
    topicId: optionalId(req.query.topic, 'Сэдэв'),
    review: requireEnum(req.query.mode ?? 'all', 'mode', ['all', 'review']) === 'review',
  }));
}

// GET /api/quizzes?subject=&topic=&sort=new|helpful&page=
export async function list(req, res) {
  const { page, limit, offset } = pageParams(req.query);
  res.json(await service.listQuizzes({
    subjectId: optionalId(req.query.subject, 'Хичээл'),
    topicId: optionalId(req.query.topic, 'Сэдэв'),
    sort: requireEnum(req.query.sort ?? 'new', 'sort', ['new', 'helpful']),
    page, limit, offset,
  }, req.user));
}

export async function get(req, res) {
  res.json({ quiz: await service.getQuiz(requireId(req.params.id), req.user) });
}

// POST /api/quizzes/:id/attempts { optionId, durationMs }
export async function attempt(req, res) {
  const b = req.body ?? {};
  let durationMs = null;
  if (b.durationMs !== undefined && b.durationMs !== null) {
    durationMs = Number(b.durationMs);
    if (!Number.isInteger(durationMs) || durationMs < 0) throw badRequest('durationMs буруу байна');
    durationMs = Math.min(durationMs, 3600000);
  }
  res.status(201).json(await service.attempt(req.user, requireId(req.params.id), {
    optionId: requireId(b.optionId, 'Хариулт'),
    durationMs,
  }));
}

// PUT /api/quizzes/:id/rating { helpful: true|false }
export async function rate(req, res) {
  if (typeof req.body?.helpful !== 'boolean') throw badRequest('helpful true/false байна');
  res.json(await service.rate(req.user, requireId(req.params.id), req.body.helpful));
}

export async function remove(req, res) {
  await service.deleteQuiz(req.user, requireId(req.params.id));
  res.status(204).end();
}

// GET /api/me/progress — зөвхөн өөрийн ахиц
export async function progress(req, res) {
  res.json({ progress: await service.myProgress(req.user) });
}

// GET /api/subjects/:id/hard-quizzes
export async function hard(req, res) {
  res.json(await service.hardQuizzes(requireId(req.params.id)));
}
