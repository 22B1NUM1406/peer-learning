import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CircleCheck, CircleX, Layers, ListChecks, RotateCcw } from 'lucide-react';
import { api } from '../lib/api.js';
import { QuizRunner } from './QuizPage.jsx';
import { Empty, ErrorText, Loading } from '../components/ui.jsx';

// Давтлагын багц: нэг хичээл эсвэл сэдвээр 5 асуултыг дараалан бодно. Бодоогүй асуулт эхэнд,
// дараа нь сүүлд алдсан. Төгсгөлд дүн, алдсан асуултаа давтах товч гарна (сэргээн санах замаар суралцах).
export default function PracticePage() {
  const [params] = useSearchParams();
  const key = params.toString();
  const [ids, setIds] = useState(null);
  const [error, setError] = useState(null);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState([]);

  useEffect(() => {
    setIds(null); setIndex(0); setResults([]); setError(null);
    api('/quizzes/practice', { params: Object.fromEntries(params) }).then((d) => setIds(d.quizIds)).catch(setError);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (error) return <div className="narrow"><ErrorText error={error} /></div>;
  if (!ids) return <div className="narrow"><Loading /></div>;
  const review = params.get('mode') === 'review';

  if (ids.length === 0) {
    return (
      <div className="narrow">
        <Empty icon={Layers} title={review ? 'Давтах асуулт алга' : 'Давтах сорил алга'}
          action={<Link to="/quizzes" className="btn btn-primary btn-sm"><ListChecks size={15} />Бүх сорил</Link>}>
          {review ? 'Сүүлд бөглөсөн бүх сорилд зөв хариулсан байна.' : 'Энэ хичээл эсвэл сэдвээр одоогоор сорил алга.'}
        </Empty>
      </div>
    );
  }

  if (index >= ids.length) {
    const correct = results.filter(Boolean).length;
    const wrong = results.length - correct;
    const base = new URLSearchParams(params);
    base.delete('mode');
    const again = base.toString();
    return (
      <div className="narrow">
        <section className="panel practice-done">
          <div className={`practice-score ${correct === ids.length ? 'full' : ''}`}>
            <strong>{correct}/{ids.length}</strong>
            <span>зөв хариулсан</span>
          </div>
          <ol className="practice-review">
            {ids.map((id, i) => (
              <li key={id}>
                {results[i] ? <CircleCheck size={16} className="ok" /> : <CircleX size={16} className="bad" />}
                <Link to={`/quizzes/${id}`}>{i + 1}-р асуулт: тайлбарыг дахин унших</Link>
              </li>
            ))}
          </ol>
          <div className="row-end">
            {wrong > 0 && (
              <Link to={`/quizzes/practice?${again ? `${again}&` : ''}mode=review`} className="btn btn-primary"><RotateCcw size={15} />Алдсан {wrong} асуултаа давтах</Link>
            )}
            <Link to={`/quizzes/practice?${again}&n=${Date.now()}`} className="btn btn-secondary"><Layers size={15} />Шинэ багц</Link>
            <Link to="/progress" className="btn btn-ghost">Миний ахиц</Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="narrow">
      <QuizRunner
        key={`${ids[index]}-${index}`}
        id={ids[index]}
        practice={{
          index, total: ids.length,
          onNext: (ok) => { setResults((r) => [...r, ok]); setIndex((i) => i + 1); },
        }}
      />
    </div>
  );
}
