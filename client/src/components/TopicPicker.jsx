import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '../lib/api.js';

// Хичээл доторх сэдэв сонгох. Жагсаалтад байхгүй бол оюутан шинээр нэмнэ (ижил нэртэй бол байгааг нь сонгоно).
// Сэдэв нь сорилын үр дүнгээс хүндрэлтэй сэдвийг илрүүлж, тэр сэдвээр шинэ асуулт асуухад хэрэглэгдэнэ.
export default function TopicPicker({ subjectId, value, onChange }) {
  const [topics, setTopics] = useState([]);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!subjectId) { setTopics([]); return; }
    let cancelled = false;
    api(`/subjects/${subjectId}/topics`).then((d) => { if (!cancelled) setTopics(d.topics); }).catch(() => {});
    return () => { cancelled = true; };
  }, [subjectId]);

  if (!subjectId) return <p className="muted small">Эхлээд хичээлээ сонгоно уу.</p>;

  const add = async () => {
    setError(null);
    try {
      const { topic } = await api(`/subjects/${subjectId}/topics`, { method: 'POST', body: { name } });
      setTopics((list) => (list.some((t) => t.id === topic.id) ? list : [...list, { ...topic, questionCount: 0 }]));
      onChange(String(topic.id));
      setAdding(false); setName('');
    } catch (err) { setError(err.message); }
  };

  return (
    <div className="topic-picker">
      {!adding ? (
        <div className="topic-row">
          <select value={value ?? ''} onChange={(e) => onChange(e.target.value)} aria-label="Сэдэв">
            <option value="">Сэдэв сонгоогүй</option>
            {topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <button type="button" className="link-btn" onClick={() => setAdding(true)}><Plus size={14} />Шинэ сэдэв</button>
        </div>
      ) : (
        <div className="topic-row">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Жишээ нь: Холбоост жагсаалт" maxLength={80}
            aria-label="Шинэ сэдвийн нэр" autoFocus
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (name.trim().length >= 2) add(); } }} />
          <button type="button" className="btn btn-secondary btn-sm" onClick={add} disabled={name.trim().length < 2}>Нэмэх</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setAdding(false); setName(''); setError(null); }}>Болих</button>
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
