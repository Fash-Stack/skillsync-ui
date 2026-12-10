import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppLayout } from '../../app/AppLayout';
import { useAuth } from '../../app/useAuth';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { Alert } from '../../ui/Alert';
import { Badge } from '../../ui/Badge';
import { Button, LinkButton } from '../../ui/Button';
import {
  listPublishedCourses,
  type CourseListItem,
} from '../catalogue/catalogueApi';
import { formatCoursePrice } from '../catalogue/catalogueFormat';
import { describeRequestError } from '../instructor/instructorErrors';

const STRIP_SIZE = 3;
const SKELETON_COUNT = 3;

type LoadStatus = 'loading' | 'success' | 'error';

function CourseStripSkeleton() {
  return (
    <div
      className="dash-course-strip"
      role="status"
      aria-live="polite"
      aria-label="Loading courses"
    >
      {Array.from({ length: SKELETON_COUNT }, (_, i) => (
        <div
          key={i}
          className="dash-skeleton"
          aria-hidden="true"
          style={{ minHeight: '160px' }}
        />
      ))}
    </div>
  );
}

function CourseStripCard({ course }: { course: CourseListItem }) {
  return (
    <Link to={`/courses/${course.id}`} className="dash-mini-card">
      <p className="dash-mini-card__title">{course.title}</p>
      {course.shortDescription && (
        <p className="dash-mini-card__desc">{course.shortDescription}</p>
      )}
      <dl className="dash-mini-card__meta">
        <dt className="sr-only">Level</dt>
        <dd>
          <Badge tone="teal">{course.level}</Badge>
        </dd>
        <dt className="sr-only">Price</dt>
        <dd>{formatCoursePrice(course.price, course.currency)}</dd>
      </dl>
    </Link>
  );
}

function CourseStrip() {
  const isOnline = useOnlineStatus();
  const [courses, setCourses] = useState<CourseListItem[]>([]);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [error, setError] = useState<unknown>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const alertRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOnline) return;

    let cancelled = false;

    const load = async () => {
      setStatus('loading');
      setError(null);

      try {
        const result = await listPublishedCourses(1, STRIP_SIZE);
        if (cancelled) return;
        setCourses(result.items);
        setStatus('success');
      } catch (cause: unknown) {
        if (cancelled) return;
        setError(cause);
        setStatus('error');
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [isOnline, reloadKey]);

  useEffect(() => {
    if (!isOnline || status === 'error') {
      alertRef.current?.focus();
    }
  }, [isOnline, status]);

  if (!isOnline) {
    return (
      <div
        className="dash-state"
        role="alert"
        ref={alertRef}
        tabIndex={-1}
      >
        <Badge tone="amber">No connection</Badge>
        <h3 className="dash-state__title">You are offline</h3>
        <p className="dash-state__text">
          Reconnect to browse the course catalogue.
        </p>
      </div>
    );
  }

  if (status === 'loading') {
    return <CourseStripSkeleton />;
  }

  if (status === 'error') {
    const copy = describeRequestError(error, 'Could not load courses');
    return (
      <div ref={alertRef} tabIndex={-1} className="dash-state">
        <Alert tone="error" title={copy.title}>
          {copy.message}
        </Alert>
        <div className="dash-state__actions">
          <Button onClick={() => setReloadKey((k) => k + 1)}>Try again</Button>
        </div>
      </div>
    );
  }

  if (courses.length === 0) {
    return (
      <div className="dash-state">
        <Badge tone="amber">No courses yet</Badge>
        <h3 className="dash-state__title">No published courses right now</h3>
        <p className="dash-state__text">
          Check back soon. When instructors publish courses they will appear here.
        </p>
      </div>
    );
  }

  return (
    <ul
      className="dash-course-strip"
      style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 'var(--space-4)' }}
    >
      {courses.map((course) => (
        <li key={course.id}>
          <CourseStripCard course={course} />
        </li>
      ))}
    </ul>
  );
}

export function StudentDashboard() {
  const { isAuthenticated, displayName } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'Student dashboard — SkillSync';
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login?returnTo=/dashboard/student', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  if (!isAuthenticated) return null;

  return (
    <AppLayout pageTitle="Student dashboard">
      <section
        className="dash-hero"
        aria-labelledby="student-dash-heading"
      >
        <div className="container">
          <div className="dash-hero__badge">
            <Badge tone="amber">Student</Badge>
          </div>
          <h1 id="student-dash-heading" className="dash-hero__title">
            {displayName ? `Welcome back, ${displayName}` : 'Welcome back'}
          </h1>
          <p className="dash-hero__lead">
            Browse courses, pick a topic, and start learning.
          </p>
          <div className="dash-hero__actions">
            <LinkButton to="/courses">Browse courses</LinkButton>
          </div>
        </div>
      </section>

      <div className="dash-body">
        <div className="container">
          <section
            className="dash-section"
            aria-labelledby="student-explore-heading"
          >
            <h2 id="student-explore-heading" className="dash-section__title">
              Courses to explore
            </h2>
            <CourseStrip />
            <div style={{ marginTop: 'var(--space-4)' }}>
              <LinkButton to="/courses" variant="outline" size="small">
                See all courses
              </LinkButton>
            </div>
          </section>

          <section
            className="dash-section"
            aria-labelledby="student-learning-heading"
          >
            <h2 id="student-learning-heading" className="dash-section__title">
              My learning
            </h2>
            <div className="dash-info-card">
              <h3 className="dash-info-card__title">Coming soon</h3>
              <p className="dash-info-card__text">
                Joining courses, tracking your progress, and payment are not
                available yet. When they launch you will find them here.
              </p>
            </div>
          </section>
        </div>
      </div>
    </AppLayout>
  );
}
