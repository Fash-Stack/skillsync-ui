import { BrowserRouter, Navigate, Route, Routes, Link, useSearchParams } from 'react-router-dom';
import { Layout } from './components/Layout';
import { DemoProvider } from './context/DemoContext';
import { FEATURED_COURSE_SLUG } from './data/sampleData';
import { CourseDetailsPage } from './pages/CourseDetailsPage';

function PendingScreen({ title, description }: { title: string; description: string }) {
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get('returnTo');

  return (
    <Layout>
      <div className="container" style={{ maxWidth: 'var(--container-reading)' }}>
        <h1>{title}</h1>
        <p>{description}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
          <Link
            to={returnTo || `/courses/${FEATURED_COURSE_SLUG}`}
            className="btn btn--primary"
          >
            Back to course page
          </Link>
        </div>
      </div>
    </Layout>
  );
}

export function App() {
  return (
    <DemoProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={<Navigate to={`/courses/${FEATURED_COURSE_SLUG}`} replace />}
          />
          <Route path="/courses/:slug" element={<CourseDetailsPage />} />
          <Route
            path="/register"
            element={
              <PendingScreen
                title="Register (next screen)"
                description="This screen has not been built yet. We are building one screen at a time, starting with the course page."
              />
            }
          />
          <Route
            path="/login"
            element={
              <PendingScreen
                title="Log in (upcoming screen)"
                description="This screen will be built in its turn."
              />
            }
          />
          <Route
            path="/learn/:slug"
            element={
              <PendingScreen
                title="Course player (upcoming screen)"
                description="The Course player screen will be built in its turn."
              />
            }
          />
          <Route
            path="/instructors/:id"
            element={
              <PendingScreen
                title="Instructor profile (upcoming screen)"
                description="The Instructor profile screen will be built in its turn."
              />
            }
          />
          <Route
            path="*"
            element={
              <PendingScreen
                title="Page not found"
                description="Return to the course page to continue checking the demo."
              />
            }
          />
        </Routes>
      </BrowserRouter>
    </DemoProvider>
  );
}

export default App;
