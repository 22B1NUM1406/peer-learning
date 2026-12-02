// Системийн анхны контентыг (scripts/content-data.js) оруулна.
//   SEED_PASSWORD=... npm run db:seed:content
//
// Railway сервер асах бүрд ажиллана (railway.json). SEED_PASSWORD тохируулаагүй, эсвэл
// контент аль хэдийн орсон бол юу ч хийхгүй. Алдаа гарсан ч сервер асахыг саатуулахгүй.
// Хичээлийн нэр, код нь МУИС-ийн хичээлийн жагсаалтаас; оюутан, асуулт, хариулт нь зохиомол.
// Оноо, мэдэгдлийг системийн дүрмээр (тустай +2, тусалсан +10, нэг хүнээс 24 цагт 3) тооцно.
// Бүх өөрчлөлт нэг транзакцад явна: алдаа гарвал юу ч өөрчлөгдөхгүй.
import { pool } from '../src/db.js';
import { hashPassword } from '../src/modules/auth/auth.service.js';
import * as data from './content-data.js';

const DOMAIN = '@example.com';
const VOTE_POINTS = 2;
const ACCEPT_POINTS = 10;
const DAILY_AWARD_LIMIT = 3;
const READ_AFTER_HOURS = 36; // үүнээс хуучин мэдэгдлийг уншсан гэж тэмдэглэнэ

const host = (() => { try { return new URL(process.env.DATABASE_URL).host; } catch { return '?'; } })();
const now = Date.now();
const at = (hoursAgo) => new Date(now - hoursAgo * 3600 * 1000);

const client = await pool.connect();
try {
  await client.query('BEGIN');
  await seed();
  await seedLearning();
  await client.query('COMMIT');
} catch (err) {
  await client.query('ROLLBACK');
  console.error(`Контент оруулсангүй: ${err.message}`);
} finally {
  client.release();
  await pool.end();
}

async function seed() {
  const password = process.env.SEED_PASSWORD;
  if (!password || password.length < 8) {
    console.log('Контент: SEED_PASSWORD (8+ тэмдэгт) тохируулаагүй тул алгасав.');
    return;
  }
  const emails = data.users.map((u) => `${u.key}${DOMAIN}`);
  const exists = await client.query('SELECT 1 FROM users WHERE email = ANY($1) LIMIT 1', [emails]);
  if (exists.rowCount) {
    console.log('Контент: аль хэдийн оруулсан тул алгасав.');
    return;
  }
  console.log(`Өгөгдлийн сан: ${host}`);

  // ----- Оюутнууд (нэг hash: бүгд ижил нууц үгтэй)
  const hash = await hashPassword(password);
  const U = {};
  for (const [i, u] of data.users.entries()) {
    const r = await client.query(
      `INSERT INTO users (name, email, password_hash, faculty, year, created_at)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [u.name, `${u.key}${DOMAIN}`, hash, u.faculty, u.year, at(24 * 24 - i)],
    );
    U[u.key] = r.rows[0].id;
  }

  // ----- Хичээл: ижил нэртэй (эсвэл кодтой) хичээл байвал түүнийг ашиглана
  const S = {};
  let newSubjects = 0;
  for (const s of data.subjects) {
    const found = await client.query(
      'SELECT id FROM subjects WHERE lower(name) = lower($1) OR code = $2 ORDER BY (lower(name) = lower($1)) DESC LIMIT 1',
      [s.name, s.code],
    );
    if (found.rowCount) { S[s.key] = found.rows[0].id; continue; }
    const school = await client.query('SELECT id FROM schools WHERE short_name = $1', [s.school]);
    if (!school.rowCount) throw new Error(`Сургууль олдсонгүй: ${s.school}. Эхлээд npm run db:seed ажиллуулна уу`);
    const dept = await client.query('SELECT id FROM departments WHERE school_id = $1 AND name = $2', [school.rows[0].id, s.dept]);
    const r = await client.query(
      `INSERT INTO subjects (name, code, school_id, department_id, created_by, created_at)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [s.name, s.code, school.rows[0].id, dept.rows[0]?.id ?? null, U[s.by], at(22 * 24)],
    );
    S[s.key] = r.rows[0].id;
    newSubjects += 1;
  }

  // ----- Туслах хичээл (FR-04)
  for (const u of data.users) {
    for (const key of u.helps) {
      await client.query('INSERT INTO user_subjects (user_id, subject_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [U[u.key], S[key]]);
    }
  }

  // ----- Асуулт, хариулт, үнэлгээ, сэтгэгдэл
  const rep = Object.fromEntries(Object.keys(U).map((k) => [k, 0]));
  const notes = []; // [хэнд, төрөл, асуултын id, цаг]
  const awarded = []; // [үнэлэгч, хариулагч, цаг]: 24 цагийн хязгаарт
  const Q = [];
  let answerCount = 0, voteCount = 0, commentCount = 0;

  for (const q of data.questions) {
    const qTime = at(q.ago);
    const qr = await client.query(
      `INSERT INTO questions (author_id, subject_id, title, body, is_anonymous, created_at)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [U[q.author], S[q.subject], q.title, q.body, Boolean(q.anonymous), qTime],
    );
    const qid = qr.rows[0].id;
    Q.push(qid);
    // Туслах хичээлд шинэ асуулт ирсэн тухай туслагчдад (асуугчаас бусад)
    for (const u of data.users) {
      if (u.key !== q.author && u.helps.includes(q.subject)) notes.push([u.key, 'new_question', qid, q.ago]);
    }

    const answerIds = [];
    for (const a of q.answers) {
      if (a.author === q.author) throw new Error(`Өөрийн асуултад хариулсан байна: ${q.title}`);
      const aAgo = q.ago - a.after;
      if (aAgo <= 0) throw new Error(`Хариулт ирээдүйд байна: ${q.title}`);
      const ar = await client.query(
        'INSERT INTO answers (question_id, author_id, body, created_at) VALUES ($1, $2, $3, $4) RETURNING id',
        [qid, U[a.author], a.body, at(aAgo)],
      );
      const aid = ar.rows[0].id;
      answerIds.push({ id: aid, ago: aAgo });
      answerCount += 1;
      notes.push([q.author, 'new_answer', qid, aAgo]);

      // Үнэлгээ: хариултаас хойш 1, 2, 3 ... цагийн дараа
      for (const [k, voter] of (a.votes ?? []).entries()) {
        if (voter === a.author) throw new Error(`Өөрийн хариултыг үнэлсэн байна: ${q.title}`);
        const vAgo = Math.max(aAgo - (k + 1), 0.1);
        const recent = awarded.filter(([v, au, t]) => v === voter && au === a.author && Math.abs(t - vAgo) < 24).length;
        const isAwarded = recent < DAILY_AWARD_LIMIT;
        await client.query('INSERT INTO votes (user_id, answer_id, awarded, created_at) VALUES ($1, $2, $3, $4)',
          [U[voter], aid, isAwarded, at(vAgo)]);
        voteCount += 1;
        if (isAwarded) { awarded.push([voter, a.author, vAgo]); rep[a.author] += VOTE_POINTS; }
        notes.push([a.author, 'vote', qid, vAgo]);
      }

      if (a.accepted) {
        await client.query('UPDATE questions SET accepted_answer_id = $2 WHERE id = $1', [qid, aid]);
        rep[a.author] += ACCEPT_POINTS;
        notes.push([a.author, 'accepted', qid, Math.max(aAgo - 0.5, 0.1)]);
      }
    }

    for (const c of q.comments ?? []) {
      const target = answerIds[c.on];
      await client.query('INSERT INTO comments (author_id, answer_id, body, created_at) VALUES ($1, $2, $3, $4)',
        [U[c.author], target.id, c.body, at(Math.max(target.ago - c.after, 0.1))]);
      commentCount += 1;
    }
  }

  for (const [key, points] of Object.entries(rep)) {
    if (points) await client.query('UPDATE users SET reputation = reputation + $2 WHERE id = $1', [U[key], points]);
  }

  // ----- Мэдэгдэл: хуучин нь уншсан, сүүлийн 36 цагийнх уншаагүй
  for (const [who, type, qid, ago] of notes) {
    await client.query('INSERT INTO notifications (user_id, type, question_id, is_read, created_at) VALUES ($1, $2, $3, $4, $5)',
      [U[who], type, qid, ago > READ_AFTER_HOURS, at(ago)]);
  }

  // ----- Материал, мессеж, хадгалсан асуулт
  for (const r of data.resources) {
    await client.query(
      'INSERT INTO resources (author_id, subject_id, title, description, url, created_at) VALUES ($1, $2, $3, $4, $5, $6)',
      [U[r.author], S[r.subject], r.title, r.description, r.url, at(r.ago)],
    );
  }
  for (const [from, to, body, ago] of data.messages) {
    await client.query('INSERT INTO messages (sender_id, receiver_id, body, created_at) VALUES ($1, $2, $3, $4)',
      [U[from], U[to], body, at(ago)]);
  }
  for (const [who, i] of data.bookmarks) {
    await client.query('INSERT INTO bookmarks (user_id, question_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [U[who], Q[i]]);
  }

  console.log(`Оруулав: ${data.users.length} оюутан, ${newSubjects} шинэ хичээл (${data.subjects.length - newSubjects} нь өмнө байсан), `
    + `${Q.length} асуулт, ${answerCount} хариулт, ${voteCount} үнэлгээ, ${commentCount} сэтгэгдэл, `
    + `${data.resources.length} материал, ${data.messages.length} мессеж.`);
  console.log('\nНэвтрэх (бүгд SEED_PASSWORD нууц үгтэй):');
  for (const u of data.users) {
    console.log(`  ${`${u.key}${DOMAIN}`.padEnd(24)} ${u.name.padEnd(12)} ${u.faculty} ${u.year}-р курс  оноо ${rep[u.key]}`);
  }
}

// Суралцахуйн мөчлөгийн контент (008): өмнө контент орсон өгөгдлийн санд ч нэг удаа нэмэгдэнэ.
// Контентын оюутнууд байхгүй, эсвэл тэдний зохиосон сорил аль хэдийн байвал юу ч хийхгүй.
async function seedLearning() {
  const emails = data.users.map((u) => `${u.key}${DOMAIN}`);
  const users = await client.query('SELECT id, email FROM users WHERE email = ANY($1)', [emails]);
  if (users.rowCount < data.users.length) return;
  const U = Object.fromEntries(users.rows.map((r) => [r.email.slice(0, -DOMAIN.length), r.id]));
  const done = await client.query('SELECT 1 FROM quiz_questions WHERE author_id = ANY($1) LIMIT 1', [Object.values(U)]);
  if (done.rowCount) return;

  const subjectId = async (key) => {
    const s = data.subjects.find((x) => x.key === key);
    const r = await client.query('SELECT id FROM subjects WHERE lower(name) = lower($1) OR code = $2 ORDER BY (lower(name) = lower($1)) DESC LIMIT 1', [s.name, s.code]);
    if (!r.rowCount) throw new Error(`Хичээл олдсонгүй: ${s.name}`);
    return r.rows[0].id;
  };
  const question = async (title) => {
    const r = await client.query('SELECT id, author_id, created_at FROM questions WHERE title = $1 ORDER BY id LIMIT 1', [title]);
    if (!r.rowCount) throw new Error(`Асуулт олдсонгүй: ${title}`);
    return r.rows[0];
  };
  const answerOf = async (qid, index) => {
    const r = await client.query('SELECT id, author_id, created_at FROM answers WHERE question_id = $1 ORDER BY created_at, id', [qid]);
    if (!r.rows[index]) throw new Error(`Хариулт олдсонгүй: асуулт ${qid}, ${index}`);
    return r.rows[index];
  };
  const hoursAfter = (date, h) => new Date(Math.min(new Date(date).getTime() + h * 3600 * 1000, now - 60 * 1000));

  for (const [who, key] of data.extraHelps) {
    await client.query('INSERT INTO user_subjects (user_id, subject_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [U[who], await subjectId(key)]);
  }

  let topicCount = 0;
  for (const t of data.topics) {
    const sid = await subjectId(t.subject);
    const r = await client.query(
      `INSERT INTO topics (subject_id, name, created_at) VALUES ($1, $2, $3)
       ON CONFLICT (subject_id, lower(name)) DO UPDATE SET name = topics.name RETURNING id`,
      [sid, t.name, at(20 * 24)],
    );
    topicCount += 1;
    for (const title of t.questions) {
      await client.query('UPDATE questions SET topic_id = $2 WHERE id = $1 AND topic_id IS NULL', [(await question(title)).id, r.rows[0].id]);
    }
  }

  for (const [title, text] of data.attempts) {
    await client.query('UPDATE questions SET attempt = $2 WHERE id = $1 AND attempt IS NULL', [(await question(title)).id, text]);
  }

  for (const [title, index, verifiers, after] of data.verifications) {
    const q = await question(title);
    const a = await answerOf(q.id, index);
    for (const [k, who] of verifiers.entries()) {
      if (U[who] === a.author_id || U[who] === q.author_id) throw new Error(`Баталгаажуулагч буруу: ${title}`);
      await client.query('INSERT INTO answer_verifications (user_id, answer_id, created_at) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
        [U[who], a.id, hoursAfter(a.created_at, after + k)]);
    }
    await client.query('INSERT INTO notifications (user_id, type, question_id, is_read, created_at) VALUES ($1, $2, $3, TRUE, $4)',
      [a.author_id, 'verified', q.id, hoursAfter(a.created_at, after + verifiers.length)]);
  }

  let attemptCount = 0;
  for (const z of data.quizzes) {
    const q = await question(z.source);
    const a = await answerOf(q.id, z.answer);
    const meta = await client.query('SELECT subject_id, topic_id FROM questions WHERE id = $1', [q.id]);
    const created = at(z.ago);
    const r = await client.query(
      `INSERT INTO quiz_questions (author_id, source_question_id, source_answer_id, subject_id, topic_id, prompt, explanation, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [U[z.author], q.id, a.id, meta.rows[0].subject_id, meta.rows[0].topic_id, z.prompt, z.explanation, created],
    );
    const zid = r.rows[0].id;
    const optionIds = [];
    for (const [i, body] of z.options.entries()) {
      const o = await client.query('INSERT INTO quiz_options (quiz_question_id, position, body, is_correct) VALUES ($1, $2, $3, $4) RETURNING id',
        [zid, i + 1, body, i === z.correct]);
      optionIds.push(o.rows[0].id);
    }
    if (a.author_id !== U[z.author]) {
      await client.query('INSERT INTO notifications (user_id, type, question_id, is_read, created_at) VALUES ($1, $2, $3, TRUE, $4)',
        [a.author_id, 'quiz_created', q.id, created]);
    }
    for (const [k, [who, choice]] of z.attempts.entries()) {
      if (who === z.author) throw new Error(`Зохиогч өөрийн сорилыг бөглөсөн: ${z.prompt}`);
      await client.query(
        'INSERT INTO quiz_attempts (user_id, quiz_question_id, option_id, is_correct, duration_ms, created_at) VALUES ($1, $2, $3, $4, $5, $6)',
        [U[who], zid, optionIds[choice], choice === z.correct, 15000 + 7000 * k, at(z.ago - 2 - 5 * k)],
      );
      attemptCount += 1;
    }
    for (const who of z.helpful) {
      await client.query('INSERT INTO quiz_ratings (user_id, quiz_question_id, helpful, created_at) VALUES ($1, $2, TRUE, $3)',
        [U[who], zid, at(z.ago - 30)]);
    }
  }

  console.log(`Суралцахуйн мөчлөг: ${topicCount} сэдэв, ${data.verifications.length} баталгаажсан хариулт, `
    + `${data.quizzes.length} сорил, ${attemptCount} оролдлого нэмэв.`);
}
