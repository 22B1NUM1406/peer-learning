import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { resetDb, pool, login, as, createSubject, askQuestion, answer } from './helpers.js';
import { setHintProvider } from '../src/lib/ai.js';

// Суралцахуйн мөчлөг: сэдэв, хиймэл оюун ухааны сэжүүр, туслагчдын баталгаажуулалт,
// сорил, ахиц, хичээлийн алдаа ихтэй сорил

let asker, helper1, helper2, outsider, subject, other;

before(resetDb);
beforeEach(async () => {
  await resetDb();
  setHintProvider(null);
  asker = await login('asker@example.com', { name: 'Энхжин' });
  helper1 = await login('h1@example.com', { name: 'Анужин' });
  helper2 = await login('h2@example.com', { name: 'Билгүүн' });
  outsider = await login('out@example.com', { name: 'Номин' });
  subject = await createSubject('Өгөгдлийн бүтэц');
  other = await createSubject('Алгоритм');
  // Анужин, Билгүүн болон өөр хоёр оюутан энэ хичээлийг туслах хичээлээр сонгосон (4 туслагч: 2 баталгаажуулалт)
  for (const h of [helper1, helper2]) await as(h).put('/api/users/me/subjects', { subjectIds: [subject] });
  for (const e of ['h4@example.com', 'h5@example.com']) {
    await as(await login(e, { name: 'Туслагч' })).put('/api/users/me/subjects', { subjectIds: [subject] });
  }
});
after(() => { setHintProvider(null); return pool.end(); });

const ATTEMPT = 'Давталтаар prev, cur, next ашиглаж бичсэн. Рекурсээр суурь нөхцөлийг ойлгохгүй байна.';

// Баталгаажсан хариулт бэлтгэнэ: асуулт, Анужины хариулт, хоёр туслагчийн баталгаажуулалт
async function verifiedAnswer(extra = {}) {
  const q = await askQuestion(asker, subject, extra);
  const a = await answer(helper1, q, 'Суурь нөхцөл: хоосон эсвэл ганц зангилаатай бол толгойг буцаана. Учир нь эргүүлэх юм алга.');
  await as(helper2).put(`/api/answers/${a}/verification`);
  // Хоёр дахь туслагч: helper1 өөрийнхөө хариултыг баталгаажуулж чадахгүй тул гуравдагч туслагч нэмнэ
  const h3 = await login(`h3-${q}@example.com`, { name: 'Тэмүүлэн' });
  await as(h3).put('/api/users/me/subjects', { subjectIds: [subject] });
  await as(h3).put(`/api/answers/${a}/verification`);
  return { q, a };
}

const QUIZ = {
  prompt: 'Хоосон жагсаалтын үед рекурсив эргүүлэх функц юу буцаах вэ?',
  options: ['null (толгой)', 'Алдаа шиднэ', 'Жагсаалтын урт', 'Сүүлийн зангилаа'],
  correctIndex: 0,
  explanation: 'Хоосон жагсаалтад эргүүлэх зүйл алга тул толгойг (null) буцаана. Энэ бол суурь нөхцөл.',
};

async function createQuiz(user, answerId, extra = {}) {
  const res = await as(user).post('/api/quizzes', { ...QUIZ, sourceAnswerId: answerId, ...extra });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body.id;
}

// ------------------------------------------------------------------ Сэдэв

test('сэдэв нэмэхэд ижил нэртэйг (том жижиг үсэг ялгахгүй) дахин үүсгэхгүй', async () => {
  const a = await as(asker).post(`/api/subjects/${subject}/topics`, { name: 'Холбоост жагсаалт' });
  assert.equal(a.status, 201);
  const b = await as(helper1).post(`/api/subjects/${subject}/topics`, { name: 'холбоост  жагсаалт' });
  assert.equal(b.status, 200);
  assert.equal(b.body.topic.id, a.body.topic.id);
  const list = await as(asker).get(`/api/subjects/${subject}/topics`);
  assert.equal(list.body.topics.length, 1);
});

test('асуултад сэдэв оноож, сэдвээр шүүнэ; өөр хичээлийн сэдвийг оноохгүй', async () => {
  const t = (await as(asker).post(`/api/subjects/${subject}/topics`, { name: 'Рекурс' })).body.topic;
  const tOther = (await as(asker).post(`/api/subjects/${other}/topics`, { name: 'Граф' })).body.topic;
  const bad = await as(asker).post('/api/questions', {
    title: 'Рекурсийн суурь нөхцөл', body: 'Суурь нөхцөлийг яаж олох вэ гэдгийг ойлгохгүй байна', subjectId: subject, topicId: tOther.id, attempt: ATTEMPT,
  });
  assert.equal(bad.status, 400);

  const q = await askQuestion(asker, subject, { topicId: t.id });
  await askQuestion(asker, subject);
  const detail = await as(helper1).get(`/api/questions/${q}`);
  assert.deepEqual(detail.body.question.topic, { id: t.id, name: 'Рекурс' });
  const filtered = await as(helper1).get(`/api/questions?subject=${subject}&topic=${t.id}`);
  assert.deepEqual(filtered.body.questions.map((x) => x.id), [q]);

  // Хичээл солигдвол хуучин сэдэв арилна
  await as(asker).patch(`/api/questions/${q}`, { subjectId: other });
  assert.equal((await as(asker).get(`/api/questions/${q}`)).body.question.topic, null);
});

// ------------------------------------------- Хиймэл оюун ухааны сэжүүр

test('сэжүүр: оролдлогогүй бол 400, бусдад 403, оролдлоготой асуугчид сэжүүр өгнө', async () => {
  let seen = null;
  setHintProvider(async ({ system, prompt }) => { seen = { system, prompt }; return { text: 'Жагсаалт хоосон үед юу буцаах вэ?', model: 'stub' }; });

  // Оролдлого заавал болохоос өмнө үүссэн асуулт: оролдлогогүй бол сэжүүр өгөхгүй
  const noAttempt = await askQuestion(asker, subject);
  await pool.query('UPDATE questions SET attempt = NULL WHERE id = $1', [noAttempt]);
  assert.equal((await as(asker).post(`/api/questions/${noAttempt}/hints`)).status, 400);

  const q = await askQuestion(asker, subject, { attempt: ATTEMPT });
  assert.equal((await as(helper1).post(`/api/questions/${q}/hints`)).status, 403);

  const res = await as(asker).post(`/api/questions/${q}/hints`);
  assert.equal(res.status, 201);
  assert.equal(res.body.hint.body, 'Жагсаалт хоосон үед юу буцаах вэ?');
  assert.equal(res.body.hintsLeft, 2);
  // Загварт оюутны оролдлогыг дамжуулж, бэлэн хариулт өгөхийг хориглоно
  assert.match(seen.prompt, /prev, cur, next/);
  assert.match(seen.system, /бүрэн шийдэл/);

  // Бусад оюутанд сэжүүр харагдах боловч хэн авсан нь харагдахгүй
  const d = await as(helper1).get(`/api/questions/${q}`);
  assert.equal(d.body.question.hints.length, 1);
  assert.deepEqual(Object.keys(d.body.question.hints[0]).sort(), ['body', 'createdAt', 'id']);
  assert.equal(d.body.question.canRequestHint, false);
});

test('сэжүүр: нэг асуултад 3 хүртэл, өмнөх сэжүүрийг дараагийнхад дамжуулна', async () => {
  const prompts = [];
  setHintProvider(async ({ prompt }) => { prompts.push(prompt); return { text: `Сэжүүр ${prompts.length}`, model: 'stub' }; });
  const q = await askQuestion(asker, subject, { attempt: ATTEMPT });
  for (let i = 0; i < 3; i += 1) assert.equal((await as(asker).post(`/api/questions/${q}/hints`)).status, 201);
  assert.equal((await as(asker).post(`/api/questions/${q}/hints`)).status, 409);
  assert.match(prompts[2], /Сэжүүр 1: Сэжүүр 1/);
  assert.match(prompts[2], /3-р сэжүүр|3-аас 3/);
});

test('сэжүүр: API түлхүүр тохируулаагүй бол 503 буцааж, юу ч хадгалахгүй', async () => {
  const saved = process.env.ANTHROPIC_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  try {
    const q = await askQuestion(asker, subject, { attempt: ATTEMPT });
    const res = await as(asker).post(`/api/questions/${q}/hints`);
    assert.equal(res.status, 503);
    assert.equal((await as(asker).get(`/api/questions/${q}`)).body.question.hints.length, 0);
  } finally {
    if (saved) process.env.ANTHROPIC_API_KEY = saved;
  }
});

// ------------------------------------------------ Туслагчдын баталгаажуулалт

test('баталгаажуулалт: туслагч биш, асуугч, хариулагч баталгаажуулахгүй', async () => {
  const q = await askQuestion(asker, subject);
  const a = await answer(helper1, q);
  assert.equal((await as(outsider).put(`/api/answers/${a}/verification`)).status, 403);
  // Асуугч туслагч болсон ч өөрийн асуултын хариултыг баталгаажуулахгүй ("тусалсан"-аас тусдаа)
  await as(asker).put('/api/users/me/subjects', { subjectIds: [subject] });
  assert.equal((await as(asker).put(`/api/answers/${a}/verification`)).status, 403);
  assert.equal((await as(helper1).put(`/api/answers/${a}/verification`)).status, 403);
});

test('баталгаажуулалт: 2 туслагч зөвшөөрвөл "Баталгаажсан" болж, хариулагчид мэдэгдэнэ', async () => {
  const q = await askQuestion(asker, subject);
  const a = await answer(outsider, q);
  const r1 = await as(helper1).put(`/api/answers/${a}/verification`);
  assert.equal(r1.status, 200);
  assert.deepEqual(r1.body, { verifyCount: 1, verifyThreshold: 2, isVerified: false, verifiedByMe: true });
  assert.equal((await as(helper1).put(`/api/answers/${a}/verification`)).status, 409);

  const r2 = await as(helper2).put(`/api/answers/${a}/verification`);
  assert.equal(r2.body.isVerified, true);
  const n = await as(outsider).get('/api/notifications');
  assert.equal(n.body.notifications[0].type, 'verified');

  const d = await as(helper1).get(`/api/questions/${q}`);
  assert.equal(d.body.question.answers[0].isVerified, true);
  assert.equal(d.body.question.answers[0].verifiedByMe, true);
  // "Тусалсан" тэмдэглэгээнээс хамааралгүй
  assert.ok(!d.body.question.answers[0].isAccepted);

  const un = await as(helper2).delete(`/api/answers/${a}/verification`);
  assert.deepEqual(un.body, { verifyCount: 1, verifyThreshold: 2, isVerified: false, verifiedByMe: false });
});

// --------------------------------------------------------------- Сорил

test('сорил: зөвхөн баталгаажсан хариултаас, яг 4 давхардаагүй хувилбартай зохионо', async () => {
  const q = await askQuestion(asker, subject);
  const a = await answer(helper1, q);
  const unverified = await as(asker).post('/api/quizzes', { ...QUIZ, sourceAnswerId: a });
  assert.equal(unverified.status, 400);

  const { a: va } = await verifiedAnswer();
  assert.equal((await as(asker).post('/api/quizzes', { ...QUIZ, sourceAnswerId: va, options: ['a', 'b', 'c'] })).status, 400);
  assert.equal((await as(asker).post('/api/quizzes', { ...QUIZ, sourceAnswerId: va, options: ['a', 'B', 'b', 'c'] })).status, 400);
  assert.equal((await as(asker).post('/api/quizzes', { ...QUIZ, sourceAnswerId: va, correctIndex: 4 })).status, 400);
});

test('сорил: хичээл, сэдвийг эх асуултаас өвлөж, хариулагчид мэдэгдэнэ', async () => {
  const t = (await as(asker).post(`/api/subjects/${subject}/topics`, { name: 'Рекурс' })).body.topic;
  const { q, a } = await verifiedAnswer({ topicId: t.id });
  const src = await as(asker).get(`/api/quizzes/source/${a}`);
  assert.equal(src.body.source.isVerified, true);

  const id = await createQuiz(asker, a);
  const quiz = (await as(outsider).get(`/api/quizzes/${id}`)).body.quiz;
  assert.equal(quiz.subject.id, subject);
  assert.deepEqual(quiz.topic, { id: t.id, name: 'Рекурс' });
  assert.equal(quiz.source.questionId, q);
  const n = await as(helper1).get('/api/notifications');
  assert.ok(n.body.notifications.some((x) => x.type === 'quiz_created'));
});

test('сорил: оролдохоос өмнө зөв хариулт, тайлбар нуугдана; зохиогч бөглөхгүй', async () => {
  const { a } = await verifiedAnswer();
  const id = await createQuiz(asker, a);
  const before = (await as(outsider).get(`/api/quizzes/${id}`)).body.quiz;
  assert.equal(before.correctOptionId, null);
  assert.equal(before.explanation, null);
  assert.ok(before.options.every((o) => !('is_correct' in o) && !('isCorrect' in o)));

  const wrong = before.options[1].id;
  const r = await as(outsider).post(`/api/quizzes/${id}/attempts`, { optionId: wrong, durationMs: 4200 });
  assert.equal(r.status, 201);
  assert.equal(r.body.isCorrect, false);
  assert.equal(r.body.firstAttempt, true);
  assert.equal(r.body.correctOptionId, before.options[0].id);

  const again = await as(outsider).post(`/api/quizzes/${id}/attempts`, { optionId: before.options[0].id });
  assert.equal(again.body.isCorrect, true);
  assert.equal(again.body.firstAttempt, false);

  assert.equal((await as(asker).post(`/api/quizzes/${id}/attempts`, { optionId: wrong })).status, 403);
  // Өөр сорилын хувилбарыг илгээвэл
  assert.equal((await as(outsider).post(`/api/quizzes/${id}/attempts`, { optionId: 99999 })).status, 400);
});

test('сорил: бөглөсний дараа л "тустай/тусгүй" үнэлнэ, жагсаалтад миний үр дүн харагдана', async () => {
  const { a } = await verifiedAnswer();
  const id = await createQuiz(asker, a);
  assert.equal((await as(outsider).put(`/api/quizzes/${id}/rating`, { helpful: true })).status, 403);
  const quiz = (await as(outsider).get(`/api/quizzes/${id}`)).body.quiz;
  await as(outsider).post(`/api/quizzes/${id}/attempts`, { optionId: quiz.options[2].id });
  const r = await as(outsider).put(`/api/quizzes/${id}/rating`, { helpful: true });
  assert.equal(r.status, 200);
  assert.equal(r.body.helpful, 1);
  assert.equal((await as(asker).put(`/api/quizzes/${id}/rating`, { helpful: true })).status, 403);

  const list = await as(outsider).get(`/api/quizzes?subject=${subject}`);
  assert.equal(list.body.quizzes[0].myResult, 'wrong');
  assert.equal(list.body.quizzes[0].helpfulCount, 1);
  const mine = await as(helper2).get(`/api/quizzes?subject=${subject}`);
  assert.equal(mine.body.quizzes[0].myResult, null);
});

// ------------------------------------------------------------------- Ахиц

test('ахиц: эхний оролдлогоор хувь тооцож, сүүлд буруу хариулсныг давтах жагсаалтад гаргана', async () => {
  const { a } = await verifiedAnswer();
  const q1 = await createQuiz(asker, a);
  const q2 = await createQuiz(asker, a, { prompt: 'Нэг зангилаатай жагсаалтыг эргүүлэхэд юу болох вэ?' });
  const o1 = (await as(outsider).get(`/api/quizzes/${q1}`)).body.quiz.options;
  const o2 = (await as(outsider).get(`/api/quizzes/${q2}`)).body.quiz.options;
  await as(outsider).post(`/api/quizzes/${q1}/attempts`, { optionId: o1[0].id });   // зөв
  await as(outsider).post(`/api/quizzes/${q2}/attempts`, { optionId: o2[3].id });   // буруу

  const p = (await as(outsider).get('/api/me/progress')).body.progress;
  assert.equal(p.attempted, 2);
  assert.equal(p.firstCorrectRate, 50);
  assert.deepEqual(p.toReview.map((x) => x.id), [q2]);
  assert.equal(p.bySubject[0].correctRate, 50);

  // Дахин бодож зөв хариулбал давтах жагсаалтаас гарна, эхний хувь өөрчлөгдөхгүй
  await as(outsider).post(`/api/quizzes/${q2}/attempts`, { optionId: o2[0].id });
  const p2 = (await as(outsider).get('/api/me/progress')).body.progress;
  assert.equal(p2.toReview.length, 0);
  assert.equal(p2.firstCorrectRate, 50);

  // Өөр оюутны ахицыг харах зам байхгүй: зөвхөн /me
  const asOther = (await as(helper2).get('/api/me/progress')).body.progress;
  assert.equal(asOther.attempted, 0);
});

test('хичээлийн алдаа ихтэй сорил: 3-аас доош оролдлоготойг харуулахгүй, нэр задлахгүй', async () => {
  const t = (await as(asker).post(`/api/subjects/${subject}/topics`, { name: 'Рекурс' })).body.topic;
  const { a } = await verifiedAnswer({ topicId: t.id });
  const id = await createQuiz(asker, a);
  const options = (await as(outsider).get(`/api/quizzes/${id}`)).body.quiz.options;

  const solvers = [];
  for (let i = 0; i < 3; i += 1) solvers.push(await login(`s${i}@example.com`, { name: `Оюутан ${i}` }));
  // 2 оролдлого (хоёулаа буруу): жагсаалтад орохгүй
  for (let i = 0; i < 2; i += 1) await as(solvers[i]).post(`/api/quizzes/${id}/attempts`, { optionId: options[1].id });
  assert.equal((await as(outsider).get(`/api/subjects/${subject}/hard-quizzes`)).body.quizzes.length, 0);

  // 3 дахь оролдлого (зөв), мөн нэг оюутны давтан оролдлого (тоонд орохгүй)
  await as(solvers[2]).post(`/api/quizzes/${id}/attempts`, { optionId: options[0].id });
  await as(solvers[0]).post(`/api/quizzes/${id}/attempts`, { optionId: options[0].id });
  const hard = (await as(outsider).get(`/api/subjects/${subject}/hard-quizzes`)).body;
  assert.equal(hard.minAttempts, 3);
  assert.equal(hard.quizzes.length, 1);
  assert.equal(hard.quizzes[0].attempts, 3);
  assert.equal(hard.quizzes[0].wrongRate, 67);
  assert.equal(hard.quizzes[0].topicName, 'Рекурс');
  assert.ok(!JSON.stringify(hard).includes('Оюутан'));
});

test('туслагч цөөн хичээлд нэг баталгаажуулалт хангалттай', async () => {
  // "Алгоритм" хичээлд ганц туслагч (Билгүүн)
  await as(helper2).put('/api/users/me/subjects', { subjectIds: [subject, other] });
  const q = await askQuestion(asker, other);
  const a = await answer(outsider, q);
  const r = await as(helper2).put(`/api/answers/${a}/verification`);
  assert.deepEqual(r.body, { verifyCount: 1, verifyThreshold: 1, isVerified: true, verifiedByMe: true });
  const d = (await as(asker).get(`/api/questions/${q}`)).body.question.answers[0];
  assert.equal(d.isVerified, true);
  assert.equal(d.verifyThreshold, 1);
  assert.equal((await as(asker).get(`/api/quizzes/source/${a}`)).body.source.isVerified, true);
  assert.equal((await as(outsider).get('/api/notifications')).body.notifications[0].type, 'verified');
});

// ------------------------------------------------------------- UX засварууд

test('асуулт нийтлэхэд хэдэн туслагчид мэдэгдэл очсоныг буцаана', async () => {
  const res = await as(asker).post('/api/questions', {
    title: 'Queue-г хоёр stack-аар хэрэгжүүлэх', body: 'Аль stack-аас хэзээ хуулахыг ойлгохгүй байна', subjectId: subject, attempt: ATTEMPT,
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.notified, 4);
  const none = await as(asker).post('/api/questions', {
    title: 'Графын богино зам', body: 'Dijkstra алгоритмын санааг ойлгохгүй байна', subjectId: other, attempt: ATTEMPT,
  });
  assert.equal(none.body.notified, 0);
});

test('өөрийн хичээлүүд: туслах болон сүүлд асуусан хичээл', async () => {
  await askQuestion(asker, other);
  assert.deepEqual((await as(asker).get('/api/subjects/mine')).body.subjectIds, [other]);
  assert.deepEqual((await as(helper1).get('/api/subjects/mine')).body.subjectIds, [subject]);
});

test('хариултаас зохиосон сорилын тоо (сорил санал болгоход)', async () => {
  const { q, a } = await verifiedAnswer();
  const before = (await as(helper1).get(`/api/questions/${q}`)).body.question.answers[0];
  assert.equal(before.quizCount, 0);
  await createQuiz(asker, a);
  assert.equal((await as(helper1).get(`/api/questions/${q}`)).body.question.answers[0].quizCount, 1);
});

test('давтлагын багц: бодоогүй нь эхэнд, өөрийн сорил орохгүй; review нь зөвхөн алдсан', async () => {
  const { a } = await verifiedAnswer();
  const ids = [];
  for (let i = 0; i < 3; i += 1) ids.push(await createQuiz(asker, a, { prompt: `Рекурсийн суурь нөхцөлийн асуулт ${i + 1}` }));
  const mineToo = await createQuiz(outsider, a, { prompt: 'Номины өөрийн зохиосон сорил' });

  const opts = async (id) => (await as(outsider).get(`/api/quizzes/${id}`)).body.quiz.options;
  await as(outsider).post(`/api/quizzes/${ids[0]}/attempts`, { optionId: (await opts(ids[0]))[0].id });   // зөв
  await as(outsider).post(`/api/quizzes/${ids[1]}/attempts`, { optionId: (await opts(ids[1]))[2].id });   // буруу

  const pack = (await as(outsider).get(`/api/quizzes/practice?subject=${subject}`)).body.quizIds;
  assert.deepEqual(pack, [ids[2], ids[1], ids[0]]);
  assert.ok(!pack.includes(mineToo));
  const review = (await as(outsider).get('/api/quizzes/practice?mode=review')).body.quizIds;
  assert.deepEqual(review, [ids[1]]);
  assert.equal((await as(outsider).get('/api/quizzes/practice?mode=x')).status, 400);
});

test('сүүлийн сэжүүрийн хүсэлтэд шийдлийг дуусгахгүй байх заавар нэмэгдэнэ', async () => {
  const { buildHintPrompt } = await import('../src/lib/ai.js');
  const base = { subject: 'С', topic: null, title: 'т', body: 'б', attempt: 'о', previousHints: [], maxHints: 3 };
  assert.doesNotMatch(buildHintPrompt({ ...base, hintNumber: 2 }), /сүүлийн сэжүүр/);
  assert.match(buildHintPrompt({ ...base, hintNumber: 3 }), /сүүлийн сэжүүр: шийдлийг бүү дуусга/);
});

// ------------------------------------------- Шүүмжийн дагуух өөрчлөлт

test('оролдлого заавал (FR-37): оролдлогогүй асуулт 400, засахдаа арилгахгүй', async () => {
  const base = { title: 'Рекурсийн суурь нөхцөл', body: 'Суурь нөхцөлийг яаж олох вэ гэдгийг ойлгохгүй байна', subjectId: subject };
  assert.equal((await as(asker).post('/api/questions', base)).status, 400);
  assert.equal((await as(asker).post('/api/questions', { ...base, attempt: 'богино' })).status, 400);
  const ok = await as(asker).post('/api/questions', { ...base, attempt: ATTEMPT });
  assert.equal(ok.status, 201);
  assert.equal((await as(asker).patch(`/api/questions/${ok.body.id}`, { attempt: '' })).status, 400);
});

test('оролдлогоо нуувал зөвхөн асуугч, админд харагдаж, сэжүүрт ашиглагдсаар байна', async () => {
  let seen = null;
  setHintProvider(async ({ prompt }) => { seen = prompt; return { text: 'Суурь нөхцөлөө шалгаарай', model: 'stub' }; });
  const admin = await login('admin@example.com', { name: 'Админ', role: 'admin' });
  const q = await askQuestion(asker, subject, { attempt: ATTEMPT, attemptPublic: false });

  const other = (await as(helper1).get(`/api/questions/${q}`)).body.question;
  assert.equal(other.attempt, null);
  assert.equal(other.attemptPublic, false);
  assert.equal(other.hasAttempt, true);
  assert.equal((await as(asker).get(`/api/questions/${q}`)).body.question.attempt, ATTEMPT);
  assert.equal((await as(admin).get(`/api/questions/${q}`)).body.question.attempt, ATTEMPT);

  assert.equal((await as(asker).post(`/api/questions/${q}/hints`)).status, 201);
  assert.match(seen, /prev, cur, next/);

  // Дараа нь харуулахаар сольж болно
  await as(asker).patch(`/api/questions/${q}`, { attemptPublic: true });
  assert.equal((await as(helper1).get(`/api/questions/${q}`)).body.question.attempt, ATTEMPT);
  // Анхдагч нь харагдана
  const pub = await askQuestion(asker, subject, { attempt: ATTEMPT });
  assert.equal((await as(helper1).get(`/api/questions/${pub}`)).body.question.attempt, ATTEMPT);
});

test('эх хариулт нуугдвал түүнээс зохиосон сорил харагдахгүй', async () => {
  const { a } = await verifiedAnswer();
  const id = await createQuiz(asker, a);
  assert.equal((await as(outsider).get(`/api/quizzes?subject=${subject}`)).body.quizzes.length, 1);

  await pool.query('UPDATE answers SET is_hidden = TRUE WHERE id = $1', [a]);
  assert.equal((await as(outsider).get(`/api/quizzes?subject=${subject}`)).body.quizzes.length, 0);
  assert.equal((await as(outsider).get(`/api/quizzes/${id}`)).status, 404);
  assert.equal((await as(outsider).get('/api/quizzes/practice')).body.quizzes?.length ?? 0, 0);
});

test('сорилыг мэдээлж (FR-15), админ нууна (FR-16)', async () => {
  const admin = await login('admin@example.com', { name: 'Админ', role: 'admin' });
  const { a } = await verifiedAnswer();
  const id = await createQuiz(asker, a);

  assert.equal((await as(asker).post('/api/reports', { targetType: 'quiz', targetId: id, reason: 'Буруу, төөрөгдүүлсэн мэдээлэл' })).status, 400);
  assert.equal((await as(outsider).post('/api/reports', { targetType: 'quiz', targetId: id, reason: 'Буруу, төөрөгдүүлсэн мэдээлэл' })).status, 201);

  const list = (await as(admin).get('/api/admin/reports')).body.reports;
  assert.equal(list.length, 1);
  assert.equal(list[0].quizId, id);
  assert.equal(list[0].ownerName, 'Энхжин');
  assert.match(list[0].preview, /Хоосон жагсаалтын/);

  assert.equal((await as(admin).patch(`/api/admin/reports/${list[0].id}`, { action: 'hide' })).status, 204);
  assert.equal((await as(outsider).get(`/api/quizzes/${id}`)).status, 404);
  assert.equal((await as(admin).get(`/api/quizzes/${id}`)).status, 200);
});
