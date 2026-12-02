import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { loginPath, useAuth } from './lib/auth.jsx';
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
import PracticePage from './pages/PracticePage.jsx';

// Нэвтрээгүй хэрэглэгчийг /login руу шилжүүлнэ.
// Энэ нь зөвхөн тав тухтай байдлын төлөө: жинхэнэ хамгаалалт серверийн requireAuth-д.
// Нэвтэрсний дараа анх хүссэн хуудас руу нь буцаана (?next=).
function Protected({ children, admin = false }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Boot />;
  if (!user) return <Navigate to={loginPath(location)} replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

const Boot = () => <div className="boot" role="status" aria-label="Ачаалж байна"><span className="boot-mark" /></div>;

// Нэвтрээгүй хүн уншиж болох хуудас: асуулт, хичээл (хойшлуулсан бүртгэл). Ачаалж дуустал хүлээнэ.
function Open({ children }) {
  const { loading } = useAuth();
  return loading ? <Boot /> : children;
}

// Хуудаснуудын дугаар нь тайлангийн 2.2-ын UI хүснэгттэй (P1–P11) таарна
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage />} />  {/* P1 */}
      <Route element={<Open><Layout /></Open>}>
        <Route path="/" element={<HomePage />} />  {/* P2 (зочинд ч) */}
        <Route path="/questions/new" element={<Protected><AskPage /></Protected>} />  {/* P3 */}
        <Route path="/questions/:id/edit" element={<Protected><AskPage /></Protected>} />  {/* P3 засах */}
        <Route path="/questions/:id" element={<QuestionPage />} />  {/* P4 */}
        <Route path="/subjects" element={<SubjectsPage />} />  {/* Хичээлүүд, материал */}
        <Route path="/subjects/:id" element={<SubjectPage />} />  {/* P5 */}
        <Route path="/resources/new" element={<Protected><ResourceNewPage /></Protected>} />  {/* P6 */}
        <Route path="/users/:id" element={<Protected><ProfilePage /></Protected>} />  {/* P7 */}
        <Route path="/messages" element={<Protected><MessagesPage /></Protected>} />  {/* P8 */}
        <Route path="/messages/:userId" element={<Protected><MessagesPage /></Protected>} />
        <Route path="/quizzes" element={<Protected><QuizzesPage /></Protected>} />  {/* Сорил (2-р шат) */}
        <Route path="/quizzes/new" element={<Protected><QuizNewPage /></Protected>} />
        <Route path="/quizzes/practice" element={<Protected><PracticePage /></Protected>} />  {/* Давтлагын багц */}
        <Route path="/quizzes/:id" element={<Protected><QuizPage /></Protected>} />
        <Route path="/progress" element={<Protected><ProgressPage /></Protected>} />  {/* Ахиц (3-р шат) */}
        <Route path="/admin/reports" element={<Protected admin><AdminReportsPage /></Protected>} />  {/* P10 */}
        <Route path="/admin/subjects" element={<Protected admin><AdminSubjectsPage /></Protected>} /> {/* P11 */}
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
