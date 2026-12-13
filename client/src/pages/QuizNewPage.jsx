import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { api } from '../lib/api.js';
import { useApi } from '../lib/hooks.js';
import { useFeedback } from '../lib/feedback.jsx';
import RichText from '../components/RichText.jsx';
import { Empty, ErrorText, Loading, PageHeader } from '../components/ui.jsx';

// 2-р шат: баталгаажсан хариултаас сорилын асуулт зохиох.
// Хичээл, сэдэв, эх холбоос автоматаар бөглөгдөнө; асуулт, 4 хувилбар, тайлбарыг оюутан өөрөө бичнэ.
export default function QuizNewPage() {
  const [params] = useSearchParams();
  const answerId = params.get('answer');
  const navigate = useNavigate();
  const { toast } = useFeedback();
  const { data, error, loading } = useApi(answerId ? `/quizzes/source/${answerId}` : null);
  const [form, setForm] = useState({ prompt: '', options: ['', '', '', ''], correctIndex: null, explanation: '' });
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  if (!answerId) {
    return (
      <div className="narrow">
        <Empty title="Эх хариулт сонгоогүй байна">Сорилыг туслагчид зөв гэж үнэлсэн хариултын доорх “Сорил зохиох” товчоор эхлүүлнэ.</Empty>
      </div>
    );
  }
  if (loading) return <div className="narrow"><Loading /></div>;
  if (error) return <div className="narrow"><ErrorText error={error} /></div>;
  const src = data.source;

  const setOption = (i, v) => setForm((f) => ({ ...f, options: f.options.map((o, j) => (j === i ? v : o)) }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.correctIndex === null) { setSubmitError({ message: 'Зөв хариултыг сонгоно уу' }); return; }
    setBusy(true); setSubmitError(null);
    try {
      const { id } = await api('/quizzes', { method: 'POST', body: { ...form, sourceAnswerId: Number(answerId) } });
      toast('Сорил нийтлэгдлээ');
      navigate(`/quizzes/${id}`);
    } catch (err) { setSubmitError(err); setBusy(false); }
  };

  return (
    <div className="narrow">
      <PageHeader title="Сорил зохиох" sub="Бусдад бодуулах асуулт зохиох нь өөрийн ойлголтыг бататгах хамгийн сайн арга." />

      <section className="panel quiz-source">
        <div className="quiz-source-head">
          <span className="tag">{src.subject.name}</span>
          {src.topic && <span className="tag tag-topic">{src.topic.name}</span>}
          {src.isVerified
            ? <span className="verified-inline"><ShieldCheck size={14} />Туслагчид зөв гэж үнэлсэн</span>
            : <span className="tag tag-warn">Туслагчийн үнэлгээ хүрэлцээгүй</span>}
        </div>
        <Link to={`/questions/${src.question.id}`} className="strong">{src.question.title}</Link>
        <details>
          <summary>Эх хариултыг харах</summary>
          <RichText text={src.answerBody} />
        </details>
      </section>

      {!src.isVerified ? (
        <p className="warn">Сорилыг зөвхөн тухайн хичээлийн туслагчид зөв гэж үнэлсэн хариултаас зохионо. Буруу тайлбараас буруу сорил үүсэхээс сэргийлнэ.</p>
      ) : (
        <form className="form panel" onSubmit={submit}>
          <div className="hint">
            <strong>Сайн сорилын асуулт:</strong> нэг ойлголтыг шалгана; буруу хувилбарууд нь оюутнуудын түгээмэл алдаанаас
            гарна; тайлбар нь зөв хариулт яагаад зөв, бусад нь яагаад буруу болохыг хэлнэ.
          </div>
          <label>Асуулт
            <textarea rows={3} required minLength={10} maxLength={1000} value={form.prompt}
              onChange={(e) => setForm((f) => ({ ...f, prompt: e.target.value }))}
              placeholder="Жишээ нь: Хоосон жагсаалтын үед рекурсив эргүүлэх функц юу буцаах вэ?" />
          </label>

          <fieldset className="quiz-options-edit">
            <legend>Хариултын хувилбарууд <span className="muted small">(зөв хариултыг тэмдэглэнэ)</span></legend>
            {form.options.map((o, i) => (
              <div key={i} className={`option-edit ${form.correctIndex === i ? 'correct' : ''}`}>
                <input type="radio" name="correct" checked={form.correctIndex === i}
                  onChange={() => setForm((f) => ({ ...f, correctIndex: i }))} aria-label={`${i + 1}-р хувилбар зөв`} />
                <span className="option-letter">{'АБВГ'[i]}</span>
                <input value={o} onChange={(e) => setOption(i, e.target.value)} required maxLength={300}
                  placeholder={i === 0 ? 'Зөв эсвэл буруу хувилбар' : 'Түгээмэл алдаанаас гаргасан хувилбар'} aria-label={`${i + 1}-р хувилбар`} />
              </div>
            ))}
          </fieldset>

          <label>Тайлбар
            <textarea rows={4} required minLength={10} maxLength={2000} value={form.explanation}
              onChange={(e) => setForm((f) => ({ ...f, explanation: e.target.value }))}
              placeholder="Зөв хариулт яагаад зөв, бусад нь яагаад буруу вэ? Сорилыг бөглөсний дараа харагдана." />
          </label>

          <ErrorText error={submitError} />
          <div className="row-end form-foot">
            <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>Болих</button>
            <button className="btn btn-primary" disabled={busy}>{busy ? 'Нийтэлж байна…' : 'Сорил нийтлэх'}</button>
          </div>
        </form>
      )}
    </div>
  );
}
