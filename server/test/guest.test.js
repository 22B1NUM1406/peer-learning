import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { resetDb, pool, api, login, as, createSubject, askQuestion, answer } from './helpers.js';

// Нэвтрэлгүйгээр унших (хойшлуулсан бүртгэл): асуулт, хариулт, хичээлийг уншина, оюутны нэр харагдахгүй,
// өөрчлөх ба хувийн бүх зам нэвтрэлт шаардсан хэвээр.

let asker, helper, subject, q, a;

before(resetDb);
beforeEach(async () => {
  await resetDb();
  asker = await login('asker@example.com', { name: 'Энхжин' });
  helper = await login('helper@example.com', { name: 'Анужин' });
  subject = await createSubject();
  q = await askQuestion(asker, subject);
  a = await answer(helper, q);
  await as(asker).post(`/api/answers/${a}/comments`, { body: 'Баярлалаа, ойлголоо' });
});
after(() => pool.end());

test('зочин асуулт, хариултыг уншина; хэн бичсэн нь харагдахгүй', async () => {
  const res = await api().get(`/api/questions/${q}`);
  assert.equal(res.status, 200);
  const d = res.body.question;
  assert.equal(d.answers.length, 1);
  assert.equal(d.author, null);
  assert.equal(d.answers[0].author, null);
  assert.equal(d.answers[0].comments[0].author, null);
  assert.ok(!JSON.stringify(d).includes('Энхжин') && !JSON.stringify(d).includes('Анужин'));
  assert.equal(d.isMine, false);
  assert.equal(d.bookmarkedByMe, false);
  assert.equal(d.canRequestHint, false);
  assert.equal(d.answers[0].canVerify, false);

  const list = await api().get(`/api/questions?subject=${subject}`);
  assert.equal(list.status, 200);
  assert.equal(list.body.questions[0].author, null);
  assert.equal((await api().get(`/api/questions/${q}/related`)).status, 200);
  assert.equal((await api().get(`/api/subjects/${subject}`)).status, 200);
  assert.equal((await api().get(`/api/subjects/${subject}/topics`)).status, 200);
});

test('нэвтэрсэн хэрэглэгчид нэр хэвээр харагдана', async () => {
  const d = (await as(helper).get(`/api/questions/${q}`)).body.question;
  assert.equal(d.author.name, 'Энхжин');
  assert.equal(d.answers[0].comments[0].author.name, 'Энхжин');
});

test('зочин өөрчлөх, хувийн замд хандахгүй (401)', async () => {
  const blocked = [
    api().post(`/api/questions/${q}/answers`).send({ body: 'Зочны хариулт бичих оролдлого' }),
    api().post(`/api/answers/${a}/vote`),
    api().put(`/api/questions/${q}/bookmark`),
    api().post(`/api/questions/${q}/hints`),
    api().get('/api/questions/similar?title=Холбоост жагсаалт'),
    api().get('/api/subjects/mine'),
    api().get(`/api/users/${asker.id}`),
    api().get(`/api/subjects/${subject}/helpers`),
    api().get(`/api/subjects/${subject}/resources`),
    api().get('/api/quizzes'),
    api().get('/api/stats/community'),
    api().get('/api/me/progress'),
  ];
  for (const r of await Promise.all(blocked)) assert.equal(r.status, 401, r.req.path);
});

test('нуусан асуулт зочинд ч 404', async () => {
  await pool.query('UPDATE questions SET is_hidden = TRUE WHERE id = $1', [q]);
  assert.equal((await api().get(`/api/questions/${q}`)).status, 404);
  assert.equal((await api().get('/api/questions')).body.questions.length, 0);
});
