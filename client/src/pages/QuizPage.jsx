import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CircleCheck, CircleX, Layers, MessageSquarePlus, RotateCcw, ThumbsDown, ThumbsUp, Trash2 } from 'lucide-react';
import { api } from '../lib/api.js';
import { useApi } from '../lib/hooks.js';
import { useFeedback } from '../lib/feedback.jsx';
import RichText from '../components/RichText.jsx';
import { ErrorText, Loading } from '../components/ui.jsx';
import ReportButton from '../components/ReportButton.jsx';
import { useAuth } from '../lib/auth.jsx';

// 2-р шат: сорил бөглөх. Хариулсны дараа зөв хариулт, тайлбар, эх асуулт харагдана (сэргээн санах замаар суралцах).
export default function QuizPage() {
  const { id } = useParams();
  return <div className="narrow"><QuizRunner key={id} id={id} /></div>;
}

// Нэг сорилыг бөглүүлнэ. practice = { index, total, onNext(isCorrect) } өгвөл давтлагын багцын нэг алхам:
// хариулсны дараа "Дараагийн асуулт" товч гарна.
export function QuizRunner({ id, practice }) {
  const { data, error, loading, reload } = useApi(`/quizzes/${id}`);
  const { toast, confirm } = useFeedback();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [choice, setChoice] = useState(null);
  const [result, setResult] = useState(null);     // энэ удаагийн хариулт
  const [retry, setRetry] = useState(false);
  const [busy, setBusy] = useState(false);
  const started = useRef(Date.now());

  if (loading && !data) return <Loading />;
  if (error) return <ErrorText error={error} onRetry={reload} />;
  const z = data.quiz;

  // Өмнө бөглөсөн бол үр дүнг харуулна; "Дахин бодох" дарвал шинээр бөглөнө
  // Давтлагын багцад өмнөх оролдлогыг харуулахгүй: дахин шинээр бодуулна
  const answered = practice ? !!result : !retry && (result || (z.myLastAttempt && !z.isMine));
  const shown = result ?? (!practice && z.myLastAttempt ? { isCorrect: z.myLastAttempt.isCorrect, optionId: z.myLastAttempt.optionId } : null);
  const correctId = result?.correctOptionId ?? z.correctOptionId;
  const explanation = result?.explanation ?? z.explanation;

  const submit = async () => {
    setBusy(true);
    try {
      const r = await api(`/quizzes/${z.id}/attempts`, { method: 'POST', body: { optionId: choice, durationMs: Date.now() - started.current } });
      setResult({ ...r, optionId: choice });
      setRetry(false);
      reload();
    } catch (err) { toast(err.message, { tone: 'error' }); }
    setBusy(false);
  };

  const again = () => { setRetry(true); setResult(null); setChoice(null); started.current = Date.now(); };

  const rate = async (helpful) => {
    try {
      await api(`/quizzes/${z.id}/rating`, { method: 'PUT', body: { helpful } });
      toast('Үнэлгээ хадгалагдлаа');
      reload();
    } catch (err) { toast(err.message, { tone: 'error' }); }
  };

  const remove = async () => {
    const ok = await confirm({ title: 'Сорилыг устгах уу?', body: 'Бусдын оролдлого, үнэлгээ хамт устна.', confirmLabel: 'Устгах', danger: true });
    if (!ok) return;
    try { await api(`/quizzes/${z.id}`, { method: 'DELETE' }); toast('Сорил устгагдлаа'); navigate('/quizzes'); }
    catch (err) { toast(err.message, { tone: 'error' }); }
  };

  const optionClass = (o) => {
    if (z.isMine) return o.id === correctId ? 'correct' : '';
    if (!answered) return choice === o.id ? 'chosen' : '';
    if (o.id === correctId) return 'correct';
    if (o.id === shown?.optionId) return 'wrong';
    return 'dim';
  };

  return (
    <>
      {practice ? (
        <div className="practice-head">
          <span className="strong">Давтлага · {practice.index + 1}/{practice.total}</span>
          <span className="practice-dots" aria-hidden="true">
            {Array.from({ length: practice.total }, (_, i) => <span key={i} className={i < practice.index ? 'done' : i === practice.index ? 'now' : ''} />)}
          </span>
        </div>
      ) : (
      <nav className="crumbs" aria-label="Байршил">
        <Link to="/quizzes" className="back-link"><ArrowLeft size={15} />Сорил</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/subjects/${z.subject.id}?tab=quizzes`}>{z.subject.name}</Link>
        {z.topic && <><span aria-hidden="true">/</span><span className="crumb-topic">{z.topic.name}</span></>}
      </nav>
      )}

      <section className="panel quiz-card">
        <div className="quiz-prompt-big"><RichText text={z.prompt} /></div>

        <div className="quiz-options" role={answered || z.isMine ? undefined : 'radiogroup'} aria-label="Хариултын хувилбарууд">
          {z.options.map((o, i) => (
            <button key={o.id} type="button" className={`quiz-option ${optionClass(o)}`}
              disabled={answered || z.isMine} onClick={() => setChoice(o.id)}
              role={answered || z.isMine ? undefined : 'radio'} aria-checked={answered || z.isMine ? undefined : choice === o.id}>
              <span className="option-letter">{'АБВГ'[i]}</span>
              <span className="grow">{o.body}</span>
              {(answered || z.isMine) && o.id === correctId && <CircleCheck size={18} />}
              {answered && o.id === shown?.optionId && o.id !== correctId && <CircleX size={18} />}
            </button>
          ))}
        </div>

        {!answered && !z.isMine && (
          <div className="row-end">
            <button className="btn btn-primary" disabled={!choice || busy} onClick={submit}>{busy ? 'Шалгаж байна…' : 'Хариулах'}</button>
          </div>
        )}

        {answered && shown && (
          <div className={`quiz-result ${shown.isCorrect ? 'ok' : 'bad'}`} role="status">
            {shown.isCorrect ? <><CircleCheck size={18} />Зөв!</> : <><CircleX size={18} />Буруу. Тайлбарыг уншаад дахин бодоорой.</>}
          </div>
        )}

        {(answered || z.isMine) && explanation && (
          <div className="quiz-explanation">
            <strong>Тайлбар</strong>
            <RichText text={explanation} />
            <p className="muted small">
              Эх сурвалж: <Link to={`/questions/${z.source.questionId}`}>{z.source.title}</Link>
            </p>
          </div>
        )}

        {answered && practice && (
          <div className="quiz-after">
            <span className="grow" />
            <button className="btn btn-primary" onClick={() => practice.onNext(shown.isCorrect)} autoFocus>
              {practice.index + 1 < practice.total ? <>Дараагийн асуулт<ArrowRight size={16} /></> : 'Дүнгээ харах'}
            </button>
          </div>
        )}

        {answered && !practice && (
          <div className="quiz-after">
            <button className="btn btn-secondary btn-sm" onClick={again}><RotateCcw size={14} />Дахин бодох</button>
            {/* Давтлагын хэмнэлийг тасалдуулахгүй: дараагийн алхмыг шууд санал болгоно (Фоггийн түлхэц) */}
            <Link className="btn btn-primary btn-sm" to={`/quizzes/practice?subject=${z.subject.id}${z.topic ? `&topic=${z.topic.id}` : ''}`}>
              <Layers size={14} />{z.topic ? 'Энэ сэдвээр давтах' : 'Энэ хичээлээр давтах'}
            </Link>
            {!shown?.isCorrect && (
              <Link className="btn btn-secondary btn-sm" to={`/questions/new?subject=${z.subject.id}${z.topic ? `&topic=${z.topic.id}` : ''}`}>
                <MessageSquarePlus size={14} />Энэ сэдвээр асуулт асуух
              </Link>
            )}
            <span className="grow" />
            {z.canRate && (
              <span className="quiz-rate">
                <span className="muted small">Энэ асуулт тустай юу?</span>
                <button className={`chip-btn ${z.myRating === true ? 'on' : ''}`} onClick={() => rate(true)} aria-pressed={z.myRating === true}><ThumbsUp size={13} />Тустай</button>
                <button className={`chip-btn ${z.myRating === false ? 'on' : ''}`} onClick={() => rate(false)} aria-pressed={z.myRating === false}><ThumbsDown size={13} />Тусгүй</button>
              </span>
            )}
          </div>
        )}

        <div className="quiz-foot muted small">
          <span>{z.stats.attempts} оюутан бөглөсөн</span>
          {z.stats.wrongRate !== null
            ? <span>{z.stats.wrongRate}% нь эхний удаад алдсан</span>
            : <span>Алдааны хувь {z.stats.minAttempts} оюутан бөглөсний дараа гарна</span>}
          {z.author && <span>Зохиосон: <Link to={`/users/${z.author.id}`}>{z.author.name}</Link></span>}
          {z.isMine && <button className="link-btn danger" onClick={remove}><Trash2 size={13} />Устгах</button>}
          {/* Буруу хариулт сорилд тархвал оюутнууд мэдээлж, админ нууна (FR-15) */}
          {!z.isMine && user && <ReportButton targetType="quiz" targetId={z.id} />}
        </div>
      </section>
      {z.isMine && <p className="muted small">Энэ таны зохиосон сорил тул зөв хариулт харагдаж байна. Өөрийн сорилыг бөглөх боломжгүй.</p>}
    </>
  );
}
