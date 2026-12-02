import { Link } from 'react-router-dom';
import { Layers, ListChecks, Lock, MessageSquarePlus, RotateCcw, TrendingUp } from 'lucide-react';
import { useApi } from '../lib/hooks.js';
import { plainText } from '../components/RichText.jsx';
import { Empty, ErrorText, Loading, PageHeader } from '../components/ui.jsx';

// 3-р шат: ахиц хэмжих, дахин суралцах. Энэ мэдээлэл зөвхөн тухайн оюутанд харагдана.
export default function ProgressPage() {
  const { data, error, loading, reload } = useApi('/me/progress');
  if (loading && !data) return <div className="narrow"><Loading /></div>;
  if (error) return <div className="narrow"><ErrorText error={error} onRetry={reload} /></div>;
  const p = data.progress;

  return (
    <div className="narrow">
      <PageHeader title="Миний ахиц" sub={<span><Lock size={13} /> Зөвхөн танд харагдана. Бусад оюутан таны алдааг харахгүй.</span>} />

      {p.attempted === 0 ? (
        <Empty icon={TrendingUp} title="Сорил бөглөөгүй байна"
          action={<Link to="/quizzes" className="btn btn-primary btn-sm"><ListChecks size={15} />Сорил бөглөх</Link>}>
          Сорил бөглөхөд таны зөв хариултын хувь, давтах шаардлагатай асуултууд энд гарна.
        </Empty>
      ) : (
        <>
          <div className="progress-tiles">
            <div><strong>{p.attempted}</strong><span>бөглөсөн сорил</span></div>
            <div><strong>{p.firstCorrectRate}%</strong><span>эхний удаад зөв</span></div>
            <div><strong>{p.toReview.length}</strong><span>давтах асуулт</span></div>
            <div><strong>{p.created}</strong><span>зохиосон сорил</span></div>
          </div>

          <section className="panel">
            <h2 className="panel-title">Хичээлээр</h2>
            <ul className="progress-subjects">
              {p.bySubject.map((s) => (
                <li key={s.id}>
                  <Link to={`/subjects/${s.id}?tab=quizzes`} className="grow">{s.name}</Link>
                  <span className="progress-bar" aria-hidden="true"><span style={{ width: `${s.correctRate}%` }} /></span>
                  <span className="progress-num">{s.correctRate}%</span>
                  <span className="muted small">{s.attempted} сорил</span>
                  <Link to={`/quizzes/practice?subject=${s.id}`} className="btn btn-ghost btn-sm" title={`${s.name}: 5 асуултаар давтах`}><Layers size={14} /></Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="panel">
            <div className="panel-title-row">
              <h2 className="panel-title">Дахин давтах <span className="muted small">сүүлд буруу хариулсан</span></h2>
              {p.toReview.length > 0 && <Link to="/quizzes/practice?mode=review" className="btn btn-primary btn-sm"><RotateCcw size={14} />Алдсанаа дараалан давтах</Link>}
            </div>
            {p.toReview.length === 0 ? (
              <p className="muted small">Давтах асуулт алга. Сүүлд бөглөсөн бүх сорилд зөв хариулсан байна.</p>
            ) : (
              <ul className="review-list">
                {p.toReview.map((r) => (
                  <li key={r.id}>
                    <div className="grow">
                      <Link to={`/quizzes/${r.id}`}>{plainText(r.prompt)}</Link>
                      <div className="muted small">{r.subjectName}{r.topicName && ` · ${r.topicName}`}</div>
                    </div>
                    <Link to={`/quizzes/${r.id}`} className="btn btn-secondary btn-sm"><RotateCcw size={14} />Дахин бодох</Link>
                    <Link to={`/questions/new?subject=${r.subjectId}${r.topicId ? `&topic=${r.topicId}` : ''}`} className="btn btn-ghost btn-sm" title="Энэ сэдвээр асуулт асуух">
                      <MessageSquarePlus size={14} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
