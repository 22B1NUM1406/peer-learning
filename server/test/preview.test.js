import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { resetDb, pool, api, login, as, createSubject, askQuestion, answer } from './helpers.js';
import { injectPreview, plain, previewFor } from '../src/lib/preview.js';

// Хуваалцах урьдчилсан харагдац (Open Graph): асуулт, хичээлийн холбоосонд гарчиг, хичээл, хариултын тоо

let asker, subject, q;
before(resetDb);
beforeEach(async () => {
  await resetDb();
  asker = await login('asker@example.com', { name: 'Энхжин' });
  subject = await createSubject('Өгөгдлийн бүтэц');
  q = await askQuestion(asker, subject, { title: 'Queue-г хоёр stack-аар хэрэгжүүлэх нь', body: 'Аль `stack`-аас **хэзээ** хуулахыг ойлгохгүй байна' });
});
after(() => pool.end());

test('асуултын урьдчилсан харагдац: гарчиг, хичээл, хариултын тоо; нэр орохгүй', async () => {
  let p = await previewFor(`/questions/${q}`);
  assert.equal(p.title, 'Queue-г хоёр stack-аар хэрэгжүүлэх нь');
  assert.match(p.description, /^Өгөгдлийн бүтэц · Хариулт хүлээж байна\. Аль stack-аас хэзээ/);
  await answer(await login('h@example.com', { name: 'Анужин' }), q);
  p = await previewFor(`/questions/${q}`);
  assert.match(p.description, /1 хариулт/);
  assert.ok(!JSON.stringify(p).includes('Энхжин') && !JSON.stringify(p).includes('Анужин'));
});

test('нуусан асуулт, байхгүй зам, бусад хуудсанд ерөнхий мэдээлэл', async () => {
  await pool.query('UPDATE questions SET is_hidden = TRUE WHERE id = $1', [q]);
  const hidden = await previewFor(`/questions/${q}`);
  assert.equal(hidden.title, 'Хамтын идэвхтэй суралцахуйн систем');
  assert.equal((await previewFor('/questions/999999')).title, 'Хамтын идэвхтэй суралцахуйн систем');
  assert.equal((await previewFor('/profile')).title, 'Хамтын идэвхтэй суралцахуйн систем');
  assert.match((await previewFor(`/subjects/${subject}`)).description, /Өгөгдлийн бүтэц хичээлийн 0 асуулт/);
});

test('HTML-д мета таг оруулахдаа тусгай тэмдэгтийг escape хийнэ', () => {
  const html = injectPreview('<head><title>x</title></head>', { title: '<script>"a"</script>', description: 'a & b' });
  assert.ok(html.includes('<meta property="og:title" content="&lt;script&gt;&quot;a&quot;&lt;/script&gt;" />'));
  assert.ok(html.includes('content="a &amp; b"'));
  assert.ok(!html.includes('<title>x</title>'));
  assert.equal(plain('a'.repeat(200)).length, 150);
});

test('React хуудасны хариунд мета таг орно (client/dist байгаа үед)', { skip: !fs.existsSync(new URL('../../client/dist/index.html', import.meta.url)) }, async () => {
  const res = await api().get(`/questions/${q}`);
  assert.equal(res.status, 200);
  assert.match(res.text, /<meta property="og:title" content="Queue-г хоёр stack-аар хэрэгжүүлэх нь" \/>/);
  assert.match(res.text, /<div id="root"><\/div>/);
});
