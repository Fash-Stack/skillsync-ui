import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PublicLayout } from '../../app/PublicLayout';
import { ApiError } from '../../shared/api/apiClient';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { Alert } from '../../ui/Alert';
import { Badge } from '../../ui/Badge';
import { Button, LinkButton } from '../../ui/Button';
import {
  listPublishedCourses,
  type CourseListItem,
} from './catalogueApi';
import { formatCoursePrice } from './catalogueFormat';
import './CourseListPage.css';

const PAGE_SIZE = 9;
const SKELETON_COUNT = 6;

type LoadStatus = 'loading' | 'success' | 'error';

interface ErrorCopy {
  title: string;
  message: string;
}

function describeError(error: unknown): ErrorCopy {
  if (error instanceof ApiError) {
    if (error.kind === 'network' || error.kind === 'timeout') {
      return {
        title: 'Could not connect',
        message: 'Check your internet connection and try again.',
      };
    }

    if (error.status === 401) {
      return {
        title: 'Please log in again',
        message: error.detail || 'Please log in again to continue.',
      };
    }

    if (error.status === 403) {
      return {
        title: 'You do not have access',
        message: error.detail || 'You do not have access to view courses.',
      };
    }

    if (error.status === 429) {
      return {
        title: 'Too many requests',
        message: error.detail || 'Too many tries. Wait one minute before trying again.',
      };
    }

    if (error.status !== null && error.status >= 500) {
      return {
        title: 'Something went wrong',
        message: 'Something went wrong on our side. Please try again.',
      };
    }

    return {
      title: 'Could not load courses',
      message: error.detail || 'Could not complete your request. Please try again.',
    };
  }

  return {
    title: 'Could not load courses',
    message: 'Something went wrong. Please try again.',
  };
}

function CourseCard({ course }: { course: CourseListItem }) {
  const titleId = `course-title-${course.id}`;

  return (
    <li className="course-card">
      <article className="course-card__body" aria-labelledby={titleId}>
        <div className="course-card__top">
          <Badge tone="teal">{course.level}</Badge>
        </div>

        <h2 id={titleId} className="course-card__title">
          <Link to={`/courses/${course.id}`} className="course-card__link">
            {course.title}
          </Link>
        </h2>

        {course.shortDescription && (
          <p className="course-card__desc">{course.shortDescription}</p>
        )}

        <div className="course-card__meta">
          <span className="course-card__language">{course.language}</span>
          <span className="course-card__price">
            {formatCoursePrice(course.price, course.currency)}
          </span>
        </div>
      </article>
    </li>
  );
}

function LoadingState() {
  return (
    <div className="catalogue-loading" role="status" aria-live="polite">
      <span className="sr-only">Loading courses…</span>
      <ul className="course-grid" aria-hidden="true">
        {Array.from({ length: SKELETON_COUNT }, (_, index) => (
          <li key={index} className="course-card--skeleton" />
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

function CoursePager({ page, totalPages, pageHref }: PagerProps) {
  const hasPrevious = page > 1;
  const hasNext = page < totalPages;

  return (
    <nav className="catalogue-pager" aria-label="Course list pages">
      {hasPrevious ? (
        <LinkButton to={pageHref(page - 1)} variant="outline" size="small">
          Previous
        </LinkButton>
      ) : (
        <span
          className="ui-btn ui-btn--outline ui-btn--small catalogue-pager__disabled"
          aria-disabled="true"
        >
          Previous
        </span>
      )}

      <p className="catalogue-pager__status">
        Page {page} of {totalPages}
      </p>

      {hasNext ? (
        <LinkButton to={pageHref(page + 1)} variant="outline" size="small">
          Next
        </LinkButton>
      ) : (
        <span
          className="ui-btn ui-btn--outline ui-btn--small catalogue-pager__disabled"
          aria-disabled="true"
        >
          Next
        </span>
      )}
    </nav>
  );
}

export function CourseListPage() {
  const [searchParams] = useSearchParams();
  const isOnline = useOnlineStatus();

  const requestedPage = Number.parseInt(searchParams.get('page') ?? '1', 10);
  const page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const [courses, setCourses] = useState<CourseListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [error, setError] = useState<unknown>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const alertRef = useRef<HTMLDivElement | null>(null);
  const lastPageRef = useRef(page);

  useEffect(() => {
    document.title = 'Courses — SkillSync';
  }, []);

  useEffect(() => {
    if (!isOnline) return;

    let cancelled = false;

    const load = async () => {
      setStatus('loading');
      setError(null);

      try {
        const result = await listPublishedCourses(page, PAGE_SIZE);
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

  const isOffline = !isOnline;

  useEffect(() => {
    if (isOffline || status === 'error') {
      alertRef.current?.focus();
    }
  }, [isOffline, status]);

  const retry = () => setReloadKey((key) => key + 1);

  const pageHref = (target: number) => {
    const params = new URLSearchParams(searchParams);
    if (target <= 1) {
      params.delete('page');
    } else {
      params.set('page', String(target));
    }
    const query = params.toString();
    return query ? `/courses?${query}` : '/courses';
  };

  const totalPages = totalCount > 0 ? Math.ceil(totalCount / PAGE_SIZE) : 0;
  const errorCopy = describeError(error);
  const isOutOfRange =
    status === 'success' && totalCount > 0 && courses.length === 0;

  return (
    <PublicLayout>
      <section className="catalogue-hero" aria-labelledby="catalogue-heading">
        <div className="container">
          <div className="catalogue-hero__header">
            <div className="catalogue-hero__badge">
              <Badge tone="teal">Catalogue</Badge>
            </div>
            <h1
              id="catalogue-heading"
              ref={headingRef}
              tabIndex={-1}
              className="catalogue-hero__title"
            >
              Browse courses
            </h1>
            <p className="catalogue-hero__lead">
              Published courses from SkillSync instructors. Open a course to see
              its full outline and every lesson in order.
            </p>
          </div>
        </div>
      </section>

      <section className="catalogue-results" aria-label="Course results">
        <div className="container">
          {isOffline && (
            <div className="catalogue-state" role="alert" ref={alertRef} tabIndex={-1}>
              <Badge tone="amber">No connection</Badge>
              <h2 className="catalogue-state__title">You are offline</h2>
              <p className="catalogue-state__text">
                Reconnect to browse the course catalogue. This page will reload
                automatically when your connection returns.
              </p>
              <div className="catalogue-state__actions">
                <Button variant="outline" disabled>
                  Try again
                </Button>
              </div>
            </div>
          )}

          {!isOffline && status === 'loading' && <LoadingState />}

          {!isOffline && status === 'error' && (
            <div ref={alertRef} tabIndex={-1} className="catalogue-state">
              <Alert tone="error" title={errorCopy.title}>
                {errorCopy.message}
              </Alert>
              <div className="catalogue-state__actions">
                <Button onClick={retry}>Try again</Button>
              </div>
            </div>
          )}

          {!isOffline && status === 'success' && (
            <>
              <div className="catalogue-results__bar">
                <p className="catalogue-count" aria-live="polite">
                  {totalCount === 1 ? '1 course' : `${totalCount} courses`}
                </p>
              </div>

              {courses.length > 0 && (
                <ul className="course-grid">
                  {courses.map((course) => (
                    <CourseCard key={course.id} course={course} />
                  ))}
                </ul>
              )}

              {courses.length > 0 && totalPages > 1 && (
                <CoursePager
                  page={page}
                  totalPages={totalPages}
                  pageHref={pageHref}
                />
              )}

              {courses.length === 0 && !isOutOfRange && (
                <div className="catalogue-state">
                  <Badge tone="amber">No courses yet</Badge>
                  <h2 className="catalogue-state__title">
                    No published courses right now
                  </h2>
                  <p className="catalogue-state__text">
                    There are no published courses to show yet. Check back soon,
                    or return to the home page.
                  </p>
                  <div className="catalogue-state__actions">
                    <LinkButton to="/" variant="outline">
                      Back to home
                    </LinkButton>
                  </div>
                </div>
              )}

              {isOutOfRange && (
                <div className="catalogue-state">
                  <Badge tone="amber">Page not found</Badge>
                  <h2 className="catalogue-state__title">
                    No courses on this page
                  </h2>
                  <p className="catalogue-state__text">
                    This page is past the end of the catalogue.
                  </p>
                  <div className="catalogue-state__actions">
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
    </PublicLayout>
  );
}
