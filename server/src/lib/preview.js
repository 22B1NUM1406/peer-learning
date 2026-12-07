import { query } from '../db.js';

// Хуваалцах урьдчилсан харагдац (Open Graph). Асуултын холбоосыг Messenger, Facebook-т илгээхэд гарчиг,
// хичээл, хариултын тоо харагдана. React хуудсыг хөтөч дотор зурдаг тул мэдээлэл уншигч (crawler) JavaScript
// ажиллуулахгүй: серверээс index.html-д мета таг шууд оруулна. Зочинд харагдах мэдээлэл л (оюутны нэргүй).

const SITE = 'Хамтын идэвхтэй суралцахуйн систем';
const DEFAULT = {
  title: SITE,
  description: 'МУИС-ийн оюутнууд бие биедээ тайлбарлаж, сорилоор мэдлэгээ бататгах систем.',
};

const escape = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Markdown, кодын тэмдэгтийг хасаад богиносгоно
export function plain(text, max = 150) {
  const t = String(text).replace(/```[\s\S]*?```/g, ' ').replace(/[`*_#>]/g, '').replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

async function questionPreview(id) {
  const { rows } = await query(
    `SELECT q.title, q.body, s.name AS subject,
            (SELECT COUNT(*)::int FROM answers a WHERE a.question_id = q.id AND NOT a.is_hidden) AS answers,
            q.accepted_answer_id IS NOT NULL AS solved
       FROM questions q JOIN subjects s ON s.id = q.subject_id
      WHERE q.id = $1 AND NOT q.is_hidden AND s.is_active`,
    [id],
  );
  const q = rows[0];
  if (!q) return null;
  const meta = [q.subject, q.answers ? `${q.answers} хариулт` : 'Хариулт хүлээж байна', q.solved ? 'Шийдэгдсэн' : null]
    .filter(Boolean).join(' · ');
  return { title: q.title, description: `${meta}. ${plain(q.body)}`, type: 'article' };
}

async function subjectPreview(id) {
  const { rows } = await query(
    `SELECT s.name, (SELECT COUNT(*)::int FROM questions q WHERE q.subject_id = s.id AND NOT q.is_hidden) AS questions
       FROM subjects s WHERE s.id = $1 AND s.is_active`,
    [id],
  );
  const s = rows[0];
  if (!s) return null;
  return { title: s.name, description: `${s.name} хичээлийн ${s.questions} асуулт, хариулт, сорил. ${DEFAULT.description}` };
}

export async function previewFor(pathname) {
  const m = pathname.match(/^\/(questions|subjects)\/(\d+)\/?$/);
  if (!m) return DEFAULT;
  const id = Number(m[2]);
  if (!Number.isSafeInteger(id)) return DEFAULT;
  return (await (m[1] === 'questions' ? questionPreview(id) : subjectPreview(id))) ?? DEFAULT;
}

// index.html-ийн <title>-ийг гарчиг ба мета тагуудаар солино
export function injectPreview(html, p) {
  const title = p.title === SITE ? SITE : `${p.title} · ${SITE}`;
  const tags = [
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(p.description)}" />`,
    `<meta property="og:site_name" content="${escape(SITE)}" />`,
    `<meta property="og:type" content="${p.type ?? 'website'}" />`,
    `<meta property="og:title" content="${escape(p.title)}" />`,
    `<meta property="og:description" content="${escape(p.description)}" />`,
    '<meta name="twitter:card" content="summary" />',
  ].join('\n    ');
  return html.replace(/<title>[\s\S]*?<\/title>/, tags);
}
