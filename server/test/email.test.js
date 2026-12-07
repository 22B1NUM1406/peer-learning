import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { resetDb, pool, login, as, createSubject, askQuestion, answer } from './helpers.js';
import { runEmailDigest, buildDigest } from '../src/lib/email.js';

// Имэйл мэдэгдэл: уншаагүй мэдэгдлийг 10 минутын дараа нэгтгэн илгээнэ, хүнд цагт нэгээс олонгүй

let asker, helper, subject, q;
const sent = [];
const sender = async (m) => { sent.push(m); };
const age = (minutes) => pool.query("UPDATE notifications SET created_at = now() - make_interval(mins => $1)", [minutes]);

before(resetDb);
beforeEach(async () => {
  await resetDb();
  sent.length = 0;
  asker = await login('enkhjin@stud.num.edu.mn', { name: 'Энхжин' });
  helper = await login('anujin@stud.num.edu.mn', { name: 'Анужин' });
  subject = await createSubject('Өгөгдлийн бүтэц');
  q = await askQuestion(asker, subject, { title: 'Queue-г хоёр stack-аар хэрэгжүүлэх' });
  await answer(helper, q);   // асуугчид new_answer мэдэгдэл
});
after(() => pool.end());

test('10 минутын дараа уншаагүй мэдэгдлийг нэг имэйлд нэгтгэж илгээнэ, дахин илгээхгүй', async () => {
  assert.equal(await runEmailDigest({ sender, appUrl: 'https://site' }), 0);   // хэтэрхий шинэ
  await age(15);
  assert.equal(await runEmailDigest({ sender, appUrl: 'https://site' }), 1);
  assert.equal(sent[0].to, 'enkhjin@stud.num.edu.mn');
  assert.match(sent[0].subject, /шинэ хариулт/);
  assert.match(sent[0].text, /https:\/\/site\/questions\/\d+/);
  assert.equal(await runEmailDigest({ sender, appUrl: 'https://site' }), 0);
});

test('уншсан, унтраасан, жишээ домэйн, сүүлийн нэг цагт имэйл авсан бол илгээхгүй', async () => {
  await age(15);
  await as(asker).post('/api/notifications/read-all');
  assert.equal(await runEmailDigest({ sender }), 0);

  await answer(await login('bilguun@stud.num.edu.mn', { name: 'Билгүүн' }), q);
  await age(15);
  await as(asker).patch('/api/users/me', { notifyEmail: false });
  assert.equal(await runEmailDigest({ sender }), 0);
  await as(asker).patch('/api/users/me', { notifyEmail: true });

  await pool.query("UPDATE users SET last_emailed_at = now() - interval '5 minutes' WHERE email = 'enkhjin@stud.num.edu.mn'");
  await pool.query('UPDATE notifications SET emailed_at = NULL');
  assert.equal(await runEmailDigest({ sender }), 0);

  await pool.query("UPDATE users SET last_emailed_at = NULL, email = 'demo@example.com' WHERE email = 'enkhjin@stud.num.edu.mn'");
  assert.equal(await runEmailDigest({ sender }), 0);
  assert.equal(sent.length, 0);
});

test('илгээж чадаагүй бол дараагийн ээлжинд дахин оролдоно', async () => {
  await age(15);
  assert.equal(await runEmailDigest({ sender: async () => { throw new Error('сүлжээ'); } }), 0);
  assert.equal(await runEmailDigest({ sender }), 1);
});

test('профайлд имэйлийн тохиргоо зөвхөн өөрт харагдана; имэйлийн HTML escape хийгдэнэ', async () => {
  const me = (await as(asker).get(`/api/users/${asker.id}`)).body.user;
  assert.equal(me.notifyEmail, true);
  const other = (await as(helper).get(`/api/users/${asker.id}`)).body.user;
  assert.equal(other.notifyEmail, undefined);
  const d = buildDigest({ userId: 1, name: '<b>', items: [{ type: 'new_answer', title: 'a<script>', questionId: 5 }], appUrl: 'https://s' });
  assert.ok(d.html.includes('&lt;b&gt;') && d.html.includes('a&lt;script&gt;'));
});
