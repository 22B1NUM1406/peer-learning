import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './lib/auth.jsx';
import Layout from './components/Layout.jsx';
import AuthPage from './pages/AuthPage.jsx';
import HomePage from './pages/HomePage.jsx';
import AskPage from './pages/AskPage.jsx';
import QuestionPage from './pages/QuestionPage.jsx';
import SubjectPage from './pages/SubjectPage.jsx';
import SubjectsPage from './pages/SubjectsPage.jsx';
import ResourceNewPage from './pages/ResourceNewPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import MessagesPage from './pages/MessagesPage.jsx';
import AdminReportsPage from './pages/AdminReportsPage.jsx';
import AdminSubjectsPage from './pages/AdminSubjectsPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import QuizzesPage from './pages/QuizzesPage.jsx';
import QuizNewPage from './pages/QuizNewPage.jsx';
import QuizPage from './pages/QuizPage.jsx';
import ProgressPage from './pages/ProgressPage.jsx';

// Нэвтрээгүй хэрэглэгчийг /login руу шилжүүлнэ.
// Энэ нь зөвхөн тав тухтай байдлын төлөө: жинхэнэ хамгаалалт серверийн requireAuth-д.
function Protected({ children, admin = false }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="boot" role="status" aria-label="Ачаалж байна"><span className="boot-mark" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

// Хуудаснуудын дугаар нь тайлангийн 2.2-ын UI хүснэгттэй (P1–P11) таарна
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage />} />                                    {/* P1 */}
      <Route element={<Protected><Layout /></Protected>}>
        <Route path="/" element={<HomePage />} />                                       {/* P2 */}
        <Route path="/questions/new" element={<AskPage />} />                           {/* P3 */}
        <Route path="/questions/:id/edit" element={<AskPage />} />                      {/* P3 засах */}
        <Route path="/questions/:id" element={<QuestionPage />} />                      {/* P4 */}
        <Route path="/subjects" element={<SubjectsPage />} />                           {/* Хичээлүүд, материал */}
        <Route path="/subjects/:id" element={<SubjectPage />} />                        {/* P5 */}
        <Route path="/resources/new" element={<ResourceNewPage />} />                   {/* P6 */}
        <Route path="/users/:id" element={<ProfilePage />} />                           {/* P7 */}
        <Route path="/messages" element={<MessagesPage />} />                           {/* P8 */}
        <Route path="/messages/:userId" element={<MessagesPage />} />
        <Route path="/quizzes" element={<QuizzesPage />} />                             {/* Сорил (2-р шат) */}
        <Route path="/quizzes/new" element={<QuizNewPage />} />
        <Route path="/quizzes/:id" element={<QuizPage />} />
        <Route path="/progress" element={<ProgressPage />} />                           {/* Ахиц (3-р шат) */}
        <Route path="/admin/reports" element={<Protected admin><AdminReportsPage /></Protected>} />   {/* P10 */}
        <Route path="/admin/subjects" element={<Protected admin><AdminSubjectsPage /></Protected>} /> {/* P11 */}
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
