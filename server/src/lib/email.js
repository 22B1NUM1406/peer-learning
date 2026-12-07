import { query } from '../db.js';

// Имэйл мэдэгдэл (нэгтгэсэн). Хэрэглэгч сайт дээр мэдэгдлээ хараагүй бол хэдэн минутын дараа уншаагүй
// мэдэгдлүүдийг нэг имэйлд нэгтгэн илгээнэ. Нэг хүнд цагт нэгээс олон имэйл явуулахгүй.
// Resend-ийн HTTP API-г ашиглана (SMTP порт шаардлагагүй). RESEND_API_KEY, EMAIL_FROM тохируулаагүй бол
// юу ч илгээхгүй, систем хэвийн ажиллана.

const DELAY_MINUTES = 10;            // энэ хугацаанд сайт дээр харвал имэйл явахгүй
const MAX_AGE_HOURS = 24;            // хуучин мэдэгдлийг илгээхгүй
const PER_USER_GAP_MINUTES = 60;     // нэг хүнд цагт нэгээс олон имэйл явуулахгүй
// Жишээ өгөгдлийн (example.com гэх мэт) хаяг руу илгээхгүй
const SKIP_DOMAIN = /@(example\.(com|org|net)|[^@]+\.(test|example|invalid|localhost))$/i;

const LABEL = {
  new_answer: 'Таны асуултад шинэ хариулт ирлээ',
  accepted: 'Таны хариултыг "тусалсан" гэж тэмдэглэлээ',
  new_question: 'Таны туслах хичээлд шинэ асуулт ирлээ',
  vote: 'Таны хариултыг "тустай" гэж үнэллээ',
  followed_answer: 'Таны хадгалсан асуултад шинэ хариулт ирлээ',
  verified: 'Таны хариулт баталгаажлаа',
  quiz_created: 'Таны хариултаас сорил зохиолоо',
};

const escape = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function buildDigest({ userId, name, items, appUrl }) {
  const settingsUrl = `${appUrl}/users/${userId}`;
  const subject = items.length === 1 ? LABEL[items[0].type] : `${items.length} шинэ мэдэгдэл`;
  const lines = items.map((n) => ({ label: LABEL[n.type] ?? 'Шинэ мэдэгдэл', title: n.title, url: `${appUrl}/questions/${n.questionId}` }));
  const text = [`Сайн байна уу, ${name}!`, '', ...lines.map((l) => `- ${l.label}: ${l.title}\n  ${l.url}`), '',
    `Имэйл мэдэгдлийг профайлын тохиргооноос унтраана: ${settingsUrl}`].join('\n');
  const html = `<p>Сайн байна уу, ${escape(name)}!</p><ul>${lines.map((l) =>
    `<li>${escape(l.label)}: <a href="${escape(l.url)}">${escape(l.title)}</a></li>`).join('')}</ul>`
    + `<p style="color:#667085;font-size:13px">Имэйл мэдэгдлийг <a href="${escape(settingsUrl)}">профайлын тохиргооноос</a> унтраана.</p>`;
  return { subject: `Хамтын идэвхтэй суралцахуй: ${subject}`, text, html };
}

async function resendSender({ to, subject, text, html }) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.RESEND_API_KEY}` },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, text, html }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text().catch(() => '')).slice(0, 200)}`);
}

export const emailConfigured = () => !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

// Нэг удаагийн ажиллагаа: илгээх мэдэгдлийг хэрэглэгчээр бүлэглэж, нэг имэйл болгоно.
// sender-ийг тестэд орлуулна. Илгээсэн имэйлийн тоог буцаана.
export async function runEmailDigest({ sender = resendSender, appUrl = process.env.APP_URL ?? 'https://peer-learning-production.up.railway.app' } = {}) {
  const { rows } = await query(
    `SELECT n.id, n.user_id AS "userId", n.type, n.question_id AS "questionId", q.title,
            u.email, u.name
       FROM notifications n
       JOIN users u ON u.id = n.user_id
       JOIN questions q ON q.id = n.question_id AND NOT q.is_hidden
      WHERE NOT n.is_read AND n.emailed_at IS NULL
        AND n.created_at < now() - make_interval(mins => $1)
        AND n.created_at > now() - make_interval(hours => $2)
        AND u.status = 'active' AND u.notify_email
        AND (u.last_emailed_at IS NULL OR u.last_emailed_at < now() - make_interval(mins => $3))
      ORDER BY n.user_id, n.created_at`,
    [DELAY_MINUTES, MAX_AGE_HOURS, PER_USER_GAP_MINUTES],
  );
  const byUser = new Map();
  for (const r of rows) {
    if (!byUser.has(r.userId)) byUser.set(r.userId, []);
    byUser.get(r.userId).push(r);
  }
  let sent = 0;
  for (const [userId, items] of byUser) {
    const ids = items.map((i) => i.id);
    if (!SKIP_DOMAIN.test(items[0].email)) {
      try {
        await sender({ to: items[0].email, ...buildDigest({ userId, name: items[0].name, items, appUrl }) });
        sent += 1;
      } catch (err) {
        console.error('Имэйл илгээхэд алдаа:', err.message);
        continue; // дараагийн ээлжинд дахин оролдоно
      }
      await query('UPDATE users SET last_emailed_at = now() WHERE id = $1', [userId]);
    }
    // Илгээсэн эсвэл илгээх боломжгүй хаягийн мэдэгдлийг дахин авч үзэхгүй
    await query('UPDATE notifications SET emailed_at = now() WHERE id = ANY($1)', [ids]);
  }
  return sent;
}

// Серверт 5 минут тутам ажиллана (index.js). Тохиргоогүй бол эхлүүлэхгүй.
export function startEmailWorker() {
  if (!emailConfigured()) {
    console.log('Имэйл мэдэгдэл: RESEND_API_KEY, EMAIL_FROM тохируулаагүй тул унтраалттай.');
    return null;
  }
  const tick = () => runEmailDigest().catch((err) => console.error('Имэйл ажил:', err.message));
  const timer = setInterval(tick, 5 * 60 * 1000);
  timer.unref();
  return timer;
}
