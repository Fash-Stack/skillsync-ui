import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '../../app/AppLayout';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { Alert } from '../../ui/Alert';
import { Badge } from '../../ui/Badge';
import { Button, LinkButton } from '../../ui/Button';
import { formatCourseDate } from '../instructor/instructorFormat';
import { InstructorGuard } from '../instructor/InstructorGuard';
import {
  listMyCourses,
  type CourseStatus,
  type InstructorCourse,
} from '../instructor/instructorApi';
import { getStatusMeta } from '../instructor/instructorStatus';
import { describeRequestError } from '../instructor/instructorErrors';

const PAGE_SIZE = 50; // fetch up to 50 to count statuses
const RECENT_MAX = 5;
const SKELETON_COUNT = 3;

type LoadStatus = 'loading' | 'success' | 'error';

type StatusCounts = Record<CourseStatus, number>;

function countByStatus(courses: InstructorCourse[]): StatusCounts {
  const counts: StatusCounts = {
    Draft: 0,
    InReview: 0,
    Published: 0,
    Archived: 0,
  };
  for (const c of courses) {
    if (c.status in counts) {
      counts[c.status as CourseStatus] += 1;
    }
  }
  return counts;
}

function nextActionForStatus(status: CourseStatus): string {
  switch (status) {
    case 'Draft':
      return 'Finish the curriculum, then submit for review.';
    case 'InReview':
      return 'Waiting for a reviewer. Editing is locked.';
    case 'Published':
      return 'Live in the catalogue. You can archive it.';
    case 'Archived':
      return 'Hidden from the catalogue. Restore to draft to resubmit.';
  }
}

interface StatCardProps {
  count: number;
  label: string;
  linkTo: string;
}

function StatCard({ count, label, linkTo }: StatCardProps) {
  return (
    <Link to={linkTo} className="dash-stat-card">
      <span className="dash-stat-card__count" aria-label={`${count} ${label}`}>
        {count}
      </span>
      <p className="dash-stat-card__label">{label}</p>
    </Link>
  );
}

function RecentCourseItem({ course }: { course: InstructorCourse }) {
  const meta = getStatusMeta(course.status);
  const nextAction = nextActionForStatus(course.status as CourseStatus);
  const publishedLabel = formatCourseDate(course.publishedAtUtc);

  return (
    <li className="dash-recent-item">
      <div className="dash-recent-item__main">
        <h3 className="dash-recent-item__title">
          <Link
            to={`/instructor/courses/${course.id}`}
            className="dash-recent-item__link"
          >
            {course.title}
          </Link>
        </h3>
        <p className="dash-recent-item__next-action">{nextAction}</p>
        {publishedLabel && (
          <p
            className="dash-recent-item__next-action"
            style={{ marginTop: 0 }}
          >
            Published {publishedLabel}
          </p>
        )}
      </div>
      <div className="dash-recent-item__side">
        <Badge tone={meta.tone}>{meta.label}</Badge>
        <LinkButton
          to={`/instructor/courses/${course.id}`}
          variant="outline"
          size="small"
        >
          Open
        </LinkButton>
      </div>
    </li>
  );
}

function AttentionItem({ course }: { course: InstructorCourse }) {
  return (
    <li className="dash-attention-item">
      <h3 className="dash-attention-item__title">
        <Link
          to={`/instructor/courses/${course.id}`}
          className="dash-attention-item__link"
        >
          {course.title}
        </Link>
      </h3>
      {course.returnedReason ? (
        <p className="dash-attention-item__reason">
          <strong>Reviewer's note:</strong> {course.returnedReason}
        </p>
      ) : (
        <p className="dash-attention-item__reason">
          This course was returned. Open it to see the reviewer's notes and
          make your changes.
        </p>
      )}
      <div className="dash-attention-item__actions">
        <LinkButton
          to={`/instructor/courses/${course.id}`}
          size="small"
        >
          Review and edit
        </LinkButton>
      </div>
    </li>
  );
}

function SkeletonRow() {
  return (
    <div
      className="dash-skeleton"
      aria-hidden="true"
      style={{ minHeight: '72px', marginBottom: 'var(--space-3)' }}
    />
  );
}

function InstructorDashboardContent() {
  const isOnline = useOnlineStatus();
  const [courses, setCourses] = useState<InstructorCourse[]>([]);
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
        const result = await listMyCourses(1, PAGE_SIZE);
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

  const counts = countByStatus(courses);

  // Returned courses: status is Draft and returnedReason is non-null (set by Return()).
  // This is the definitive signal — no need to check publishedAtUtc.
  const returnedCourses = courses.filter(
    (c) => c.status === 'Draft' && c.returnedReason !== null
  );

  const recentCourses = [...courses]
    .sort((a, b) => {
      // Sort by published date desc, then fall back to id (insertion order)
      if (a.publishedAtUtc && b.publishedAtUtc) {
        return (
          new Date(b.publishedAtUtc).getTime() -
          new Date(a.publishedAtUtc).getTime()
        );
      }
      if (a.publishedAtUtc) return -1;
      if (b.publishedAtUtc) return 1;
      return 0;
    })
    .slice(0, RECENT_MAX);

  return (
    <>
      <section
        className="dash-hero"
        aria-labelledby="instructor-dash-heading"
      >
        <div className="container">
          <div className="dash-hero__badge">
            <Badge tone="teal">Instructor</Badge>
          </div>
          <h1 id="instructor-dash-heading" className="dash-hero__title">
            Your courses
          </h1>
          <p className="dash-hero__lead">
            Create, build, and submit courses for review. Published courses appear
            in the public catalogue.
          </p>
          <div className="dash-hero__actions">
            <LinkButton to="/instructor/courses/new">Create a course</LinkButton>
            <LinkButton to="/instructor/courses" variant="outline">
              All my courses
            </LinkButton>
          </div>
        </div>
      </section>

      <div className="dash-body">
        <div className="container">
          {!isOnline && (
            <div
              className="dash-state"
              role="alert"
              ref={alertRef}
              tabIndex={-1}
              style={{ marginBottom: 'var(--space-6)' }}
            >
              <Badge tone="amber">No connection</Badge>
              <h2 className="dash-state__title">You are offline</h2>
              <p className="dash-state__text">
                Reconnect to load your course summary.
              </p>
            </div>
          )}

          {isOnline && status === 'error' && (
            <div
              ref={alertRef}
              tabIndex={-1}
              className="dash-state"
              style={{ marginBottom: 'var(--space-6)' }}
            >
              <Alert
                tone="error"
                title={describeRequestError(error, 'Could not load courses').title}
              >
                {describeRequestError(error, 'Could not load courses').message}
              </Alert>
              <div className="dash-state__actions">
                <Button onClick={() => setReloadKey((k) => k + 1)}>
                  Try again
                </Button>
              </div>
            </div>
          )}

          {/* Status count cards */}
          {isOnline && status !== 'error' && (
            <section
              className="dash-section"
              aria-labelledby="inst-status-heading"
            >
              <h2 id="inst-status-heading" className="dash-section__title">
                By status
              </h2>

              {status === 'loading' && (
                <div
                  className="dash-stat-row"
                  role="status"
                  aria-live="polite"
                  aria-label="Loading course counts"
                >
                  {Array.from({ length: 4 }, (_, i) => (
                    <div
                      key={i}
                      className="dash-skeleton"
                      aria-hidden="true"
                      style={{ minHeight: '100px' }}
                    />
                  ))}
                </div>
              )}

              {status === 'success' && (
                <div className="dash-stat-row">
                  <StatCard
                    count={counts.Draft}
                    label="Draft"
                    linkTo="/instructor/courses?status=Draft"
                  />
                  <StatCard
                    count={counts.InReview}
                    label="In review"
                    linkTo="/instructor/courses?status=InReview"
                  />
                  <StatCard
                    count={counts.Published}
                    label="Published"
                    linkTo="/instructor/courses?status=Published"
                  />
                  <StatCard
                    count={counts.Archived}
                    label="Archived"
                    linkTo="/instructor/courses?status=Archived"
                  />
                </div>
              )}
            </section>
          )}

          {/* Needs attention */}
          {isOnline && status === 'success' && returnedCourses.length > 0 && (
            <section
              className="dash-section"
              aria-labelledby="inst-attention-heading"
            >
              <h2
                id="inst-attention-heading"
                className="dash-section__title"
              >
                Needs your attention
              </h2>
              <ul className="dash-attention-list">
                {returnedCourses.map((c) => (
                  <AttentionItem key={c.id} course={c} />
                ))}
              </ul>
            </section>
          )}

          {/* Recent courses */}
          <section
            className="dash-section"
            aria-labelledby="inst-recent-heading"
          >
            <h2 id="inst-recent-heading" className="dash-section__title">
              Recent courses
            </h2>

            {status === 'loading' && isOnline && (
              <div role="status" aria-live="polite" aria-label="Loading courses">
                {Array.from({ length: SKELETON_COUNT }, (_, i) => (
                  <SkeletonRow key={i} />
                ))}
              </div>
            )}

            {status === 'success' && courses.length === 0 && (
              <div className="dash-info-card">
                <h3 className="dash-info-card__title">No courses yet</h3>
                <p className="dash-info-card__text">
                  Create your first course and build its curriculum. When it
                  passes review it will appear in the public catalogue.
                </p>
                <div style={{ marginTop: 'var(--space-4)' }}>
                  <LinkButton to="/instructor/courses/new" size="small">
                    Create a course
                  </LinkButton>
                </div>
              </div>
            )}

            {status === 'success' && courses.length > 0 && (
              <ul className="dash-recent-list">
                {recentCourses.map((c) => (
                  <RecentCourseItem key={c.id} course={c} />
                ))}
              </ul>
            )}

            {status === 'success' && courses.length > RECENT_MAX && (
              <div style={{ marginTop: 'var(--space-4)' }}>
                <LinkButton
                  to="/instructor/courses"
                  variant="outline"
                  size="small"
                >
                  See all {courses.length} courses
                </LinkButton>
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

export function InstructorDashboard() {
  useEffect(() => {
    document.title = 'Instructor dashboard — SkillSync';
  }, []);

  return (
    <AppLayout pageTitle="Instructor dashboard">
      <InstructorGuard>
        <InstructorDashboardContent />
      </InstructorGuard>
    </AppLayout>
  );
}
