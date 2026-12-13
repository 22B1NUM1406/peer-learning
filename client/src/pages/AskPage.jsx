import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useApi, useDebounced, useSchools, useSubjectsState } from '../lib/hooks.js';
import SubjectPicker from '../components/SubjectPicker.jsx';
import SuggestedHelpers from '../components/SuggestedHelpers.jsx';
import TopicPicker from '../components/TopicPicker.jsx';
import MarkdownEditor from '../components/MarkdownEditor.jsx';
import { EyeOff, Lightbulb, User } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { ErrorText, Loading, PageHeader } from '../components/ui.jsx';
import { useFeedback } from '../lib/feedback.jsx';

// P3: Асуулт асуух ба засах (FR-05, FR-06, FR-20, FR-25)
export default function AskPage() {
  const { id } = useParams();           // байвал засах горим
  const editing = !!id;
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useFeedback();
  const { subjects: loadedSubjects, loaded: subjectsLoaded } = useSubjectsState();
  const [added, setAdded] = useState([]);   // энэ хуудсанд оюутны шинээр нэмсэн хичээл (FR-27)
  const subjects = [...loadedSubjects, ...added.filter((a) => !loadedSubjects.some((s) => s.id === a.id))];
  const schools = useSchools();
  const mine = useApi('/subjects/mine').data?.subjectIds ?? [];

  const [form, setForm] = useState({
    title: '', body: '', attempt: '', attemptPublic: true, isAnonymous: false,
    subjectId: search.get('subject') ?? '', topicId: search.get('topic') ?? '',
  });
  const [loaded, setLoaded] = useState(!editing);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [similar, setSimilar] = useState([]);
  const title = useDebounced(form.title.trim(), 300);

  useEffect(() => {
    if (!editing) return;
    api(`/questions/${id}`).then(({ question: q }) => {
      setForm({
        title: q.title, body: q.body, attempt: q.attempt ?? '', attemptPublic: q.attemptPublic ?? true, isAnonymous: q.isAnonymous,
        subjectId: String(q.subject.id), topicId: q.topic ? String(q.topic.id) : '',
      });
      setLoaded(true);
    }).catch(setError);
  }, [id, editing]);

  // FR-25: гарчиг бичих үед ижил асуултуудыг санал болгоно
  useEffect(() => {
    if (editing || title.length < 5) { setSimilar([]); return; }
    let cancelled = false;
    api('/questions/similar', { params: { title } })
      .then((d) => { if (!cancelled) setSimilar(d.questions); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [title, editing]);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (editing) {
        await api(`/questions/${id}`, {
          method: 'PATCH',
          body: { title: form.title, body: form.body, subjectId: Number(form.subjectId), topicId: form.topicId || null, attempt: form.attempt, attemptPublic: form.attemptPublic },
        });
        toast('Асуулт хадгалагдлаа');
        navigate(`/questions/${id}`);
      } else {
        const d = await api('/questions', {
          method: 'POST',
          body: { ...form, subjectId: Number(form.subjectId), topicId: form.topicId || null },
        });
        toast(d.notified > 0
          ? `Асуулт нийтлэгдлээ. Энэ хичээлийн ${d.notified} туслагчид мэдэгдэл очлоо`
          : 'Асуулт нийтлэгдлээ. Энэ хичээлд туслагч алга: холбоосыг ангийнхандаа хуваалцаарай');
        navigate(`/questions/${d.id}`, { state: { notified: d.notified } });
      }
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  if (!loaded) return <div className="narrow">{error ? <ErrorText error={error} /> : <Loading />}</div>;

  return (
    <div className="narrow">
      <PageHeader
        title={editing ? 'Асуулт засах' : 'Асуулт асуух'}
        sub={editing ? null : 'Тодорхой гарчиг, юу оролдсоноо бичвэл хариулт хурдан ирнэ.'}
      />
      <form onSubmit={onSubmit} className="form panel">
        <label>Гарчиг
          <input value={form.title} onChange={set('title')} required minLength={5} maxLength={200}
            placeholder="Жишээ нь: Холбоост жагсаалтыг хэрхэн эргүүлэх вэ?" />
          <small className="field-help">Асуултаа нэг өгүүлбэрээр. {form.title.length}/200</small>
        </label>

        {similar.length > 0 && (
          <div className="similar" aria-live="polite">
            <strong>Ижил төстэй асуулт байна. Хариулт нь аль хэдийн байж магадгүй:</strong>
            <ul>
              {similar.map((s) => (
                <li key={s.id}>
                  <Link to={`/questions/${s.id}`} target="_blank">{s.title}</Link>
                  <span className="similar-meta">{s.subjectName}{s.hasAccepted && <span className="mini-count accepted">тусалсан хариулттай</span>}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="field">
          <span className="field-label">Хичээл</span>
          <SubjectPicker
            subjects={subjects} schools={schools} value={form.subjectId} required loading={!subjectsLoaded} pinnedIds={mine}
            onChange={(subjectId) => setForm((f) => ({ ...f, subjectId, topicId: subjectId === f.subjectId ? f.topicId : '' }))}
            onCreated={(s) => setAdded((list) => [...list, s])}
          />
          {!editing && form.subjectId && (
            <SuggestedHelpers
              subjectId={form.subjectId}
              note="Асуултаа нийтлэхэд эдгээр оюутнуудад мэдэгдэл очно. Яаралтай бол шууд бичиж болно."
            />
          )}
        </div>

        <div className="field">
          <span className="field-label">Сэдэв <span className="muted">(заавал биш)</span></span>
          <TopicPicker subjectId={form.subjectId} value={form.topicId} onChange={(topicId) => setForm((f) => ({ ...f, topicId }))} />
          <small className="field-help">Сэдэв сонговол ижил сэдвийн асуулт, сорилтой холбогдож, хүндрэлтэй сэдвийг илрүүлэхэд тусална.</small>
        </div>

        <div className="field">
          <label htmlFor="q-body" className="field-label">Дэлгэрэнгүй</label>
          <MarkdownEditor id="q-body" value={form.body} onChange={(body) => setForm((f) => ({ ...f, body }))} required rows={9}
            placeholder="Юуг ойлгохгүй байгаа, юу оролдсоноо бичвэл илүү сайн хариулт авна. Кодоо ``` дотор хуулж оруулаарай." />
        </div>

        {/* 1-р шат (FR-37): оюутан эхлээд өөрөө оролдоно. Оролдлого заавал; бусдад харуулах эсэхээ өөрөө сонгоно. */}
        <div className="field attempt-field">
          <label htmlFor="q-attempt" className="field-label"><Lightbulb size={15} />Юуг оролдсон бэ?</label>
          <textarea id="q-attempt" rows={4} required minLength={10} maxLength={5000} value={form.attempt}
            onChange={(e) => setForm((f) => ({ ...f, attempt: e.target.value }))}
            placeholder="Өөрөө юу хийж үзсэн, хаана гацсанаа бичнэ үү. Жишээ нь: давталтаар бичиж чадсан, рекурсээр суурь нөхцөлийг ойлгохгүй байна." />
          <small className="field-help">
            Юунаас эхлэхээ мэдэхгүй байвал аль хэсэг дээр гацсанаа бичихэд хангалттай. Асуултаа нийтэлсний дараа хиймэл оюун
            ухаанаас сэжүүр авч болно: сэжүүр бэлэн хариулт өгөхгүй, дараагийн алхмыг л чиглүүлнэ.
          </small>
          <label className="check">
            <input type="checkbox" checked={form.attemptPublic}
              onChange={(e) => setForm((f) => ({ ...f, attemptPublic: e.target.checked }))} />
            Оролдлогоо бусад оюутанд харуулах
          </label>
          <small className="field-help">
            {form.attemptPublic
              ? 'Хариулагчид таны оролдлогыг хараад яг гацсан газарт тань тайлбарлана.'
              : 'Оролдлого зөвхөн танд болон хиймэл оюун ухааны сэжүүрт харагдана.'}
          </small>
        </div>

        {!editing && (
          // FR-20: нэрээ нуух сонголтыг ойлгомжтой болгох — бусдад яаж харагдахыг шууд харуулна (FR-20)
          <fieldset className="anon-choice">
            <legend>Бусад оюутанд хэрхэн харагдах вэ?</legend>
            <label className={`anon-option ${!form.isAnonymous ? 'on' : ''}`}>
              <input type="radio" name="anon" checked={!form.isAnonymous} onChange={() => setForm((f) => ({ ...f, isAnonymous: false }))} />
              <User size={18} />
              <span><strong>Өөрийн нэрээр</strong><small className="muted block">“{user.name}” гэж харагдана</small></span>
            </label>
            <label className={`anon-option ${form.isAnonymous ? 'on' : ''}`}>
              <input type="radio" name="anon" checked={form.isAnonymous} onChange={() => setForm((f) => ({ ...f, isAnonymous: true }))} />
              <EyeOff size={18} />
              <span><strong>Нэрээ нууцлан</strong><small className="muted block">“Нэрээ нуусан оюутан” гэж харагдана</small></span>
            </label>
            <small className="muted">Нэрээ нуусан ч таны асуулт өөрт тань болон дүрэм зөрчсөн эсэхийг шалгах админд л таны нэртэй харагдана. Хариулт, сэтгэгдэл таны нэрээр гарна.</small>
          </fieldset>
        )}

        <ErrorText error={error} />
        <div className="row-end form-foot">
          <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>Болих</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Хадгалж байна…' : editing ? 'Хадгалах' : 'Нийтлэх'}</button>
        </div>
      </form>
    </div>
  );
}
