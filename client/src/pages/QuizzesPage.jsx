import { Link, useSearchParams } from 'react-router-dom';
import { Layers, TrendingUp } from 'lucide-react';
import { useSubjects } from '../lib/hooks.js';
import QuizList from '../components/QuizList.jsx';
import { PageHeader } from '../components/ui.jsx';

// 2-р шат: оюутнуудын баталгаажсан мэдлэгээс зохиосон сорил
export default function QuizzesPage() {
  const [params, setParams] = useSearchParams();
  const subjects = useSubjects();
  const subject = params.get('subject') ?? '';

  return (
    <div className="narrow">
      <PageHeader
        title="Сорил"
        sub="Туслагчид зөв гэж үнэлсэн хариултаас оюутнуудын зохиосон асуултууд. Бодож, тайлбарыг уншаад мэдлэгээ бататгаарай."
        actions={(
          <>
          <Link to={`/quizzes/practice${subject ? `?subject=${subject}` : ''}`} className="btn btn-primary"><Layers size={16} />5 асуултаар давтах</Link>
          <Link to="/progress" className="btn btn-secondary"><TrendingUp size={16} />Миний ахиц</Link>
          <select value={subject} onChange={(e) => setParams(e.target.value ? { subject: e.target.value } : {})} aria-label="Хичээлээр шүүх">
            <option value="">Бүх хичээл</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          </>
        )}
      />
      <QuizList key={subject} subjectId={subject || undefined} />
    </div>
  );
}
