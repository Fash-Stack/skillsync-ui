import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './app/AuthContext';
import { PublicLayout } from './app/PublicLayout';
import { LinkButton } from './ui/Button';
import { DashboardRouter } from './features/dashboard/DashboardRouter';

const LandingPage = lazy(() =>
  import('./features/discovery/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const CourseListPage = lazy(() =>
  import('./features/catalogue/CourseListPage').then((m) => ({ default: m.CourseListPage }))
);
const CourseDetailPage = lazy(() =>
  import('./features/catalogue/CourseDetailPage').then((m) => ({ default: m.CourseDetailPage }))
);
const InstructorCoursesPage = lazy(() =>
  import('./features/instructor/InstructorCoursesPage').then((m) => ({ default: m.InstructorCoursesPage }))
);
const CreateCoursePage = lazy(() =>
  import('./features/instructor/CreateCoursePage').then((m) => ({ default: m.CreateCoursePage }))
);
const InstructorCourseWorkspacePage = lazy(() =>
  import('./features/instructor/InstructorCourseWorkspacePage').then((m) => ({ default: m.InstructorCourseWorkspacePage }))
);
const ReviewQueuePage = lazy(() =>
  import('./features/admin/ReviewQueuePage').then((m) => ({ default: m.ReviewQueuePage }))
);
const ReviewCoursePage = lazy(() =>
  import('./features/admin/ReviewCoursePage').then((m) => ({ default: m.ReviewCoursePage }))
);
const RegisterPage = lazy(() =>
  import('./features/auth/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const LoginPage = lazy(() =>
  import('./features/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const ConfirmEmailPage = lazy(() =>
  import('./features/auth/ConfirmEmailPage').then((m) => ({ default: m.ConfirmEmailPage }))
);
const StudentDashboard = lazy(() =>
  import('./features/dashboard/StudentDashboard').then((m) => ({ default: m.StudentDashboard }))
);
const InstructorDashboard = lazy(() =>
  import('./features/dashboard/InstructorDashboard').then((m) => ({ default: m.InstructorDashboard }))
);
const AdminDashboard = lazy(() =>
  import('./features/dashboard/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);

function RouteFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: '60vh',
        display: 'grid',
        placeItems: 'center',
        color: 'var(--color-text-secondary)',
        fontSize: 'var(--text-body)',
      }}
    >
      Loading…
    </div>
  );
}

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
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/courses" element={<CourseListPage />} />
            <Route path="/courses/:courseId" element={<CourseDetailPage />} />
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
            {/* Dashboard routes */}
            <Route path="/dashboard" element={<DashboardRouter />} />
            <Route path="/dashboard/student" element={<StudentDashboard />} />
            <Route path="/dashboard/instructor" element={<InstructorDashboard />} />
            <Route path="/dashboard/admin" element={<AdminDashboard />} />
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
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
