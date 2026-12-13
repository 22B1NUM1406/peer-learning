import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleCheck, CircleX, ListChecks, ThumbsUp, Users } from 'lucide-react';
import { useApi } from '../lib/hooks.js';
import { plainText } from './RichText.jsx';
import { Empty, ErrorText, Loading, Tabs } from './ui.jsx';

// Сорилын жагсаалт: Сорил хуудас болон хичээлийн "Сорил" табд хэрэглэнэ
export default function QuizList({ subjectId, topicId, showSubject = true }) {
  const [sort, setSort] = useState('new');
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useApi('/quizzes', { subject: subjectId, topic: topicId, sort, page });

  return (
    <>
      <div className="tab-toolbar">
        <Tabs variant="segmented" value={sort} onChange={(s) => { setSort(s); setPage(1); }}
          tabs={[['new', 'Шинэ'], ['helpful', 'Тустай гэж үнэлэгдсэн']]} />
        {data && <span className="muted small">{data.total} сорил</span>}
      </div>
      {loading && !data && <Loading />}
      <ErrorText error={error} onRetry={reload} />
      {data?.quizzes.length === 0 && (
        <Empty icon={ListChecks} title="Сорил алга">
          Туслагчид зөв гэж үнэлсэн хариултын доорх “Сорил зохиох” товчоор эхний сорилыг зохиогоорой. Бусдад бодуулахын тулд асуулт зохиох нь
          өөрийн ойлголтыг бататгах хамгийн сайн арга.
        </Empty>
      )}
      {data?.quizzes.length > 0 && (
        <ul className="quiz-list">
          {data.quizzes.map((z) => (
            <li key={z.id} className="quiz-item">
              <ResultBadge result={z.myResult} mine={z.isMine} />
              <div className="grow">
                <Link to={`/quizzes/${z.id}`} className="quiz-prompt">{plainText(z.prompt)}</Link>
                <div className="quiz-meta">
                  {showSubject && <Link to={`/subjects/${z.subject.id}?tab=quizzes`} className="tag">{z.subject.name}</Link>}
                  {z.topic && <span className="tag tag-topic">{z.topic.name}</span>}
                  <span className="muted small" title="Бөглөсөн оюутан"><Users size={12} /> {z.attemptCount}</span>
                  {z.helpfulCount > 0 && <span className="muted small" title="Тустай гэж үнэлсэн"><ThumbsUp size={12} /> {z.helpfulCount}</span>}
                  {z.author && <span className="muted small">Зохиосон: {z.author.name}</span>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {data && data.total > page * data.pageSize && (
        <button className="btn btn-secondary load-more" onClick={() => setPage(page + 1)}>Дараагийн хуудас</button>
      )}
      {page > 1 && <button className="link-btn" onClick={() => setPage(page - 1)}>Өмнөх хуудас</button>}
    </>
  );
}

function ResultBadge({ result, mine }) {
  if (mine) return <span className="quiz-badge mine" title="Таны зохиосон сорил"><ListChecks size={15} /></span>;
  if (result === 'correct') return <span className="quiz-badge ok" title="Сүүлд зөв хариулсан"><CircleCheck size={15} /></span>;
  if (result === 'wrong') return <span className="quiz-badge bad" title="Сүүлд буруу хариулсан. Дахин бодоорой"><CircleX size={15} /></span>;
  return <span className="quiz-badge" title="Бодоогүй"><ListChecks size={15} /></span>;
}
