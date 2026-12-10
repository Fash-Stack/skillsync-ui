import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { PublicLayout } from '../../app/PublicLayout';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { Alert } from '../../ui/Alert';
import { Badge } from '../../ui/Badge';
import { Button, LinkButton } from '../../ui/Button';
import { formatCoursePrice } from '../catalogue/catalogueFormat';
import type { CourseListItem } from '../catalogue/catalogueApi';
import { describeRequestError } from '../instructor/instructorErrors';
import { AdminGuard } from './AdminGuard';
import { listCoursesInReview, REVIEW_PAGE_SIZE } from './adminApi';
import './AdminPages.css';

const SKELETON_COUNT = 4;

type LoadStatus = 'loading' | 'success' | 'error';

function ReviewCourseCard({ course }: { course: CourseListItem }) {
  return (
    <li className="admin-review-card">
      <div className="admin-review-card__top">
        <Badge tone="teal">In review</Badge>
        <span className="admin-review-card__level">{course.level}</span>
      </div>

      <h2 className="admin-review-card__title">
        <Link
          to={`/admin/reviews/${course.id}`}
          className="admin-review-card__link"
        >
          {course.title}
        </Link>
      </h2>

      {course.shortDescription && (
        <p className="admin-review-card__desc">{course.shortDescription}</p>
      )}

      <p className="admin-review-card__meta">
        <span>{formatCoursePrice(course.price, course.currency)}</span>
        <span>{course.language}</span>
      </p>

      <div className="admin-review-card__actions">
        <LinkButton
          to={`/admin/reviews/${course.id}`}
          variant="outline"
          size="small"
        >
          Review course
        </LinkButton>
      </div>
    </li>
  );
}

function LoadingState() {
  return (
    <div className="admin-loading" role="status" aria-live="polite">
      <span className="sr-only">Loading the review queue…</span>
      <ul className="admin-review-list" aria-hidden="true">
        {Array.from({ length: SKELETON_COUNT }, (_, index) => (
          <li
            key={index}
            className="admin-review-card admin-review-card--skeleton"
          />
        ))}
      </ul>
    </div>
  );
}

interface PagerProps {
  page: number;
  totalPages: number;
  pageHref: (target: number) => string;
}

function AdminPager({ page, totalPages, pageHref }: PagerProps) {
  const hasPrevious = page > 1;
  const hasNext = page < totalPages;

  return (
    <nav className="admin-pager" aria-label="Review queue pages">
      {hasPrevious ? (
        <LinkButton to={pageHref(page - 1)} variant="outline" size="small">
          Previous
        </LinkButton>
      ) : (
        <Button variant="outline" size="small" disabled>
          Previous
        </Button>
      )}

      <p className="admin-pager__status">
        Page {page} of {totalPages}
      </p>

      {hasNext ? (
        <LinkButton to={pageHref(page + 1)} variant="outline" size="small">
          Next
        </LinkButton>
      ) : (
        <Button variant="outline" size="small" disabled>
          Next
        </Button>
      )}
    </nav>
  );
}

function ReviewQueueContent() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const isOnline = useOnlineStatus();

  const flash = location.state as
    | { approved?: boolean; returned?: boolean }
    | null;
  const flashApproved = Boolean(flash?.approved);
  const flashReturned = Boolean(flash?.returned);

  const requestedPage = Number.parseInt(searchParams.get('page') ?? '1', 10);
  const page =
    Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const [courses, setCourses] = useState<CourseListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [error, setError] = useState<unknown>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const alertRef = useRef<HTMLDivElement | null>(null);
  const lastPageRef = useRef(page);

  useEffect(() => {
    if (!isOnline) return;

    let cancelled = false;

    const load = async () => {
      setStatus('loading');
      setError(null);

      try {
        const result = await listCoursesInReview(page, REVIEW_PAGE_SIZE);
        if (cancelled) return;
        setCourses(result.items);
        setTotalCount(result.totalCount);
        setStatus('success');
      } catch (cause: unknown) {
        if (cancelled) return;
        setCourses([]);
        setTotalCount(0);
        setError(cause);
        setStatus('error');
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [page, isOnline, reloadKey]);

  useEffect(() => {
    if (lastPageRef.current !== page) {
      lastPageRef.current = page;
      headingRef.current?.focus();
    }
  }, [page]);

  const didInitialFocus = useRef(false);
  useEffect(() => {
    if (status === 'success' && !didInitialFocus.current) {
      didInitialFocus.current = true;
      headingRef.current?.focus();
    }
  }, [status]);

  useEffect(() => {
    if (!isOnline || status === 'error') {
      alertRef.current?.focus();
    }
  }, [isOnline, status]);

  const retry = () => setReloadKey((key) => key + 1);

  const pageHref = (target: number) => {
    const params = new URLSearchParams(searchParams);
    if (target <= 1) {
      params.delete('page');
    } else {
      params.set('page', String(target));
    }
    const query = params.toString();
    return query ? `/admin/reviews?${query}` : '/admin/reviews';
  };

  const totalPages = totalCount > 0 ? Math.ceil(totalCount / REVIEW_PAGE_SIZE) : 0;
  const errorCopy = describeRequestError(error, 'Could not load the review queue');
  const isOutOfRange =
    status === 'success' && totalCount > 0 && courses.length === 0;

  return (
    <>
      <section className="admin-hero" aria-labelledby="admin-reviews-heading">
        <div className="container">
          <div className="admin-hero__layout">
            <div>
              <div className="admin-hero__badge">
                <Badge tone="teal">Admin</Badge>
              </div>
              <h1
                id="admin-reviews-heading"
                ref={headingRef}
                tabIndex={-1}
                className="admin-hero__title"
              >
                Review queue
              </h1>
              <p className="admin-hero__lead">
                Every course instructors have submitted and that is waiting for
                an administrator review.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="admin-results" aria-label="Courses waiting for review">
        <div className="container">
          {flashApproved && (
            <Alert tone="success" className="admin-flash">
              Course approved and published.
            </Alert>
          )}
          {flashReturned && (
            <Alert tone="success" className="admin-flash">
              Course returned to the instructor.
            </Alert>
          )}

          {!isOnline && (
            <div
              className="admin-state"
              role="alert"
              ref={alertRef}
              tabIndex={-1}
            >
              <Badge tone="amber">No connection</Badge>
              <h2 className="admin-state__title">You are offline</h2>
              <p className="admin-state__text">
                Reconnect to load the review queue. This page will reload
                automatically when your connection returns.
              </p>
              <div className="admin-state__actions">
                <Button variant="outline" disabled>
                  Try again
                </Button>
              </div>
            </div>
          )}

          {isOnline && status === 'loading' && <LoadingState />}

          {isOnline && status === 'error' && (
            <div ref={alertRef} tabIndex={-1} className="admin-state">
              <Alert tone="error" title={errorCopy.title}>
                {errorCopy.message}
              </Alert>
              <div className="admin-state__actions">
                <Button onClick={retry}>Try again</Button>
              </div>
            </div>
          )}

          {isOnline && status === 'success' && (
            <>
              <div className="admin-results__bar">
                <p className="admin-count" aria-live="polite">
                  {totalCount === 1
                    ? '1 course waiting for review'
                    : `${totalCount} courses waiting for review`}
                </p>
              </div>

              {courses.length > 0 && (
                <ul className="admin-review-list">
                  {courses.map((course) => (
                    <ReviewCourseCard key={course.id} course={course} />
                  ))}
                </ul>
              )}

              {courses.length > 0 && totalPages > 1 && (
                <AdminPager
                  page={page}
                  totalPages={totalPages}
                  pageHref={pageHref}
                />
              )}

              {totalCount === 0 && (
                <div className="admin-state">
                  <Badge tone="amber">Queue empty</Badge>
                  <h2 className="admin-state__title">
                    No courses waiting for review
                  </h2>
                  <p className="admin-state__text">
                    When instructors submit courses for review, they will
                    appear here.
                  </p>
                  <div className="admin-state__actions">
                    <LinkButton to="/courses" variant="outline">
                      Browse courses
                    </LinkButton>
                  </div>
                </div>
              )}

              {isOutOfRange && (
                <div className="admin-state">
                  <Badge tone="amber">Page not found</Badge>
                  <h2 className="admin-state__title">No courses on this page</h2>
                  <p className="admin-state__text">
                    This page is past the end of the review queue.
                  </p>
                  <div className="admin-state__actions">
                    <LinkButton to={pageHref(1)} variant="outline">
                      Go to the first page
                    </LinkButton>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}

export function ReviewQueuePage() {
  useEffect(() => {
    document.title = 'Course review queue — SkillSync';
  }, []);

  return (
    <PublicLayout>
      <AdminGuard>
        <ReviewQueueContent />
      </AdminGuard>
    </PublicLayout>
  );
}
