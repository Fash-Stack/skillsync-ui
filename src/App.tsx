import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './app/AuthContext';
import { PublicLayout } from './app/PublicLayout';
import { ConfirmEmailPage } from './features/auth/ConfirmEmailPage';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { ReviewCoursePage } from './features/admin/ReviewCoursePage';
import { ReviewQueuePage } from './features/admin/ReviewQueuePage';
import { CourseListPage } from './features/catalogue/CourseListPage';
import { LandingPage } from './features/discovery/LandingPage';
import { CreateCoursePage } from './features/instructor/CreateCoursePage';
import { InstructorCoursesPage } from './features/instructor/InstructorCoursesPage';
import { InstructorCourseWorkspacePage } from './features/instructor/InstructorCourseWorkspacePage';
import { LinkButton } from './ui/Button';

function PendingAuthScreen({ title, description }: { title: string; description: string }) {
  return (
    <PublicLayout>
      <div className="container reading-container not-found-page">
        <h1>{title}</h1>
        <p className="not-found-page__desc">{description}</p>
        <LinkButton to="/login" variant="outline">
          Back to log in
        </LinkButton>
      </div>
    </PublicLayout>
  );
}

function NotFoundScreen() {
  return (
    <PublicLayout>
      <div className="container reading-container not-found-page">
        <h1>Page not found</h1>
        <p className="not-found-page__desc">
          The page you asked for could not be found.
        </p>
        <LinkButton to="/" variant="outline">
          Back to home
        </LinkButton>
      </div>
    </PublicLayout>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/courses" element={<CourseListPage />} />
          <Route path="/instructor/courses" element={<InstructorCoursesPage />} />
          <Route path="/instructor/courses/new" element={<CreateCoursePage />} />
          <Route
            path="/instructor/courses/:courseId"
            element={<InstructorCourseWorkspacePage />}
          />
          <Route path="/admin/reviews" element={<ReviewQueuePage />} />
          <Route
            path="/admin/reviews/:courseId"
            element={<ReviewCoursePage />}
          />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/confirm-email" element={<ConfirmEmailPage />} />
          <Route
            path="/resend-confirmation"
            element={
              <PendingAuthScreen
                title="Resend confirmation email"
                description="This screen is next in the build order."
              />
            }
          />
          <Route
            path="/forgot-password"
            element={
              <PendingAuthScreen
                title="Forgot password"
                description="This screen is next in the build order."
              />
            }
          />
          <Route
            path="/reset-password"
            element={
              <PendingAuthScreen
                title="Reset password"
                description="This screen is next in the build order."
              />
            }
          />
          <Route path="*" element={<NotFoundScreen />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
