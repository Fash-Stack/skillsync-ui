import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '../../app/AppLayout';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { Alert } from '../../ui/Alert';
import { Badge } from '../../ui/Badge';
import { Button, LinkButton } from '../../ui/Button';
import { listCoursesInReview, REVIEW_PAGE_SIZE } from '../admin/adminApi';
import type { CourseListItem } from '../catalogue/catalogueApi';
import { formatCoursePrice } from '../catalogue/catalogueFormat';
import { AdminGuard } from '../admin/AdminGuard';
import { describeRequestError } from '../instructor/instructorErrors';

const SKELETON_COUNT = 4;

type LoadStatus = 'loading' | 'success' | 'error';

function ReviewQueueItem({ course }: { course: CourseListItem }) {
  return (
    <li className="dash-recent-item">
      <div className="dash-recent-item__main">
        <h3 className="dash-recent-item__title">
          <Link
            to={`/admin/reviews/${course.id}`}
            className="dash-recent-item__link"
          >
            {course.title}
          </Link>
        </h3>
        <p className="dash-recent-item__next-action">
          {course.level} · {course.language} ·{' '}
          {formatCoursePrice(course.price, course.currency)}
        </p>
        {course.shortDescription && (
          <p
            className="dash-recent-item__next-action"
            style={{ marginTop: 0 }}
          >
            {course.shortDescription}
          </p>
        )}
      </div>
      <div className="dash-recent-item__side">
        <Badge tone="teal">In review</Badge>
        <LinkButton
          to={`/admin/reviews/${course.id}`}
          variant="outline"
          size="small"
        >
          Review
        </LinkButton>
      </div>
    </li>
  );
}

function AdminDashboardContent() {
  const isOnline = useOnlineStatus();
  const [courses, setCourses] = useState<CourseListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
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
        const result = await listCoursesInReview(1, REVIEW_PAGE_SIZE);
        if (cancelled) return;
        setCourses(result.items);
        setTotalCount(result.totalCount);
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

  return (
    <>
      <section
        className="dash-hero"
        aria-labelledby="admin-dash-heading"
      >
        <div className="container">
          <div className="dash-hero__badge">
            <Badge tone="dark">Admin</Badge>
          </div>
          <h1 id="admin-dash-heading" className="dash-hero__title">
            Review queue
          </h1>
          <p className="dash-hero__lead">
            Courses submitted by instructors and waiting for your review.
          </p>
          <div className="dash-hero__actions">
            <LinkButton to="/admin/reviews">Full review queue</LinkButton>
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
            >
              <Badge tone="amber">No connection</Badge>
              <h2 className="dash-state__title">You are offline</h2>
              <p className="dash-state__text">
                Reconnect to load the review queue.
              </p>
            </div>
          )}

          {isOnline && status === 'error' && (
            <div ref={alertRef} tabIndex={-1} className="dash-state">
              <Alert
                tone="error"
                title={
                  describeRequestError(error, 'Could not load review queue')
                    .title
                }
              >
                {
                  describeRequestError(error, 'Could not load review queue')
                    .message
                }
              </Alert>
              <div className="dash-state__actions">
                <Button onClick={() => setReloadKey((k) => k + 1)}>
                  Try again
                </Button>
              </div>
            </div>
          )}

          {isOnline && status === 'loading' && (
            <div
              role="status"
              aria-live="polite"
              aria-label="Loading review queue"
            >
              {Array.from({ length: SKELETON_COUNT }, (_, i) => (
                <div
                  key={i}
                  className="dash-skeleton"
                  aria-hidden="true"
                  style={{
                    minHeight: '72px',
                    marginBottom: 'var(--space-3)',
                  }}
                />
              ))}
            </div>
          )}

          {isOnline && status === 'success' && (
            <section
              className="dash-section"
              aria-labelledby="admin-queue-heading"
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 'var(--space-3)',
                  marginBottom: 'var(--space-4)',
                }}
              >
                <h2
                  id="admin-queue-heading"
                  className="dash-section__title"
                  style={{ marginBottom: 0 }}
                >
                  Waiting for review
                </h2>
                <p
                  style={{
                    margin: 0,
                    fontSize: 'var(--text-small)',
                    fontWeight: 600,
                    color: 'var(--color-text-secondary)',
                  }}
                  aria-live="polite"
                >
                  {totalCount === 0
                    ? 'None waiting'
                    : totalCount === 1
                      ? '1 course'
                      : `${totalCount} courses`}
                </p>
              </div>

              {totalCount === 0 && (
                <div className="dash-state">
                  <Badge tone="success">Queue empty</Badge>
                  <h3 className="dash-state__title">
                    No courses waiting for review
                  </h3>
                  <p className="dash-state__text">
                    When instructors submit courses they will appear here.
                  </p>
                </div>
              )}

              {courses.length > 0 && (
                <>
                  <ul className="dash-recent-list">
                    {courses.map((c) => (
                      <ReviewQueueItem key={c.id} course={c} />
                    ))}
                  </ul>
                  {totalCount > REVIEW_PAGE_SIZE && (
                    <div style={{ marginTop: 'var(--space-4)' }}>
                      <LinkButton
                        to="/admin/reviews"
                        variant="outline"
                        size="small"
                      >
                        See all {totalCount} in full queue
                      </LinkButton>
                    </div>
                  )}
                </>
              )}
            </section>
          )}
        </div>
      </div>
    </>
  );
}

export function AdminDashboard() {
  useEffect(() => {
    document.title = 'Admin dashboard — SkillSync';
  }, []);

  return (
    <AppLayout pageTitle="Admin dashboard">
      <AdminGuard>
        <AdminDashboardContent />
      </AdminGuard>
    </AppLayout>
  );
}
