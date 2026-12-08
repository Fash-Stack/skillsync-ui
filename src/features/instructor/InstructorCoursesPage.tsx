import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { PublicLayout } from '../../app/PublicLayout';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { Alert } from '../../ui/Alert';
import { Badge } from '../../ui/Badge';
import { Button, LinkButton } from '../../ui/Button';
import { formatCoursePrice } from '../catalogue/catalogueFormat';
import { InstructorGuard } from './InstructorGuard';
import { describeRequestError } from './instructorErrors';
import {
  formatCourseDate,
} from './instructorFormat';
import { getStatusMeta } from './instructorStatus';
import {
  listMyCourses,
  type InstructorCourse,
} from './instructorApi';
import './InstructorPages.css';

const PAGE_SIZE = 10;
const SKELETON_COUNT = 4;

type LoadStatus = 'loading' | 'success' | 'error';

function InstructorCourseCard({ course }: { course: InstructorCourse }) {
  const meta = getStatusMeta(course.status);
  const publishedLabel = formatCourseDate(course.publishedAtUtc);

  return (
    <li className="instructor-course">
      <div className="instructor-course__top">
        <Badge tone={meta.tone}>{meta.label}</Badge>
        <span className="instructor-course__level">{course.level}</span>
      </div>

      <h2 className="instructor-course__title">
        <Link
          to={`/instructor/courses/${course.id}`}
          className="instructor-course__link"
        >
          {course.title}
        </Link>
      </h2>

      {course.shortDescription && (
        <p className="instructor-course__desc">{course.shortDescription}</p>
      )}

      <p className="instructor-course__summary">{meta.summary}</p>

      <p className="instructor-course__meta">
        <span>{formatCoursePrice(course.price, course.currency)}</span>
        <span>{course.language}</span>
        {publishedLabel && <span>Published {publishedLabel}</span>}
      </p>

      <div className="instructor-course__actions">
        <LinkButton
          to={`/instructor/courses/${course.id}`}
          variant="outline"
          size="small"
        >
          Open course
        </LinkButton>
      </div>
    </li>
  );
}

function LoadingState() {
  return (
    <div className="instructor-loading" role="status" aria-live="polite">
      <span className="sr-only">Loading your courses…</span>
      <ul className="instructor-course-list" aria-hidden="true">
        {Array.from({ length: SKELETON_COUNT }, (_, index) => (
          <li
            key={index}
            className="instructor-course instructor-course--skeleton"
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

function InstructorPager({ page, totalPages, pageHref }: PagerProps) {
  const hasPrevious = page > 1;
  const hasNext = page < totalPages;

  return (
    <nav className="instructor-pager" aria-label="My courses pages">
      {hasPrevious ? (
        <LinkButton to={pageHref(page - 1)} variant="outline" size="small">
          Previous
        </LinkButton>
      ) : (
        <span
          className="ui-btn ui-btn--outline ui-btn--small instructor-pager__disabled"
          aria-disabled="true"
        >
          Previous
        </span>
      )}

      <p className="instructor-pager__status">
        Page {page} of {totalPages}
      </p>

      {hasNext ? (
        <LinkButton to={pageHref(page + 1)} variant="outline" size="small">
          Next
        </LinkButton>
      ) : (
        <span
          className="ui-btn ui-btn--outline ui-btn--small instructor-pager__disabled"
          aria-disabled="true"
        >
          Next
        </span>
      )}
    </nav>
  );
}

function InstructorCoursesContent() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const isOnline = useOnlineStatus();

  const requestedPage = Number.parseInt(searchParams.get('page') ?? '1', 10);
  const page =
    Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const [courses, setCourses] = useState<InstructorCourse[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [error, setError] = useState<unknown>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const alertRef = useRef<HTMLDivElement | null>(null);
  const lastPageRef = useRef(page);

  const flashDeleted = Boolean(
    (location.state as { deleted?: boolean } | null)?.deleted
  );

  useEffect(() => {
    if (!isOnline) return;

    let cancelled = false;

    const load = async () => {
      setStatus('loading');
      setError(null);

      try {
        const result = await listMyCourses(page, PAGE_SIZE);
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
    return query ? `/instructor/courses?${query}` : '/instructor/courses';
  };

  const totalPages = totalCount > 0 ? Math.ceil(totalCount / PAGE_SIZE) : 0;
  const errorCopy = describeRequestError(error, 'Could not load your courses');
  const isOutOfRange =
    status === 'success' && totalCount > 0 && courses.length === 0;

  return (
    <>
      <section className="instructor-hero" aria-labelledby="instructor-courses-heading">
        <div className="container">
          <div className="instructor-hero__layout">
            <div>
              <div className="instructor-hero__badge">
                <Badge tone="teal">Instructor</Badge>
              </div>
              <h1
                id="instructor-courses-heading"
                ref={headingRef}
                tabIndex={-1}
                className="instructor-hero__title"
              >
                My courses
              </h1>
              <p className="instructor-hero__lead">
                Create a draft, build the curriculum, and submit it for review.
                Drafts and courses in review are only visible to you.
              </p>
            </div>

            <div className="instructor-hero__actions">
              <LinkButton to="/instructor/courses/new">
                Create a course
              </LinkButton>
            </div>
          </div>
        </div>
      </section>

      <section className="instructor-results" aria-label="Your courses">
        <div className="container">
          {flashDeleted && (
            <Alert tone="success" className="instructor-flash">
              Course deleted.
            </Alert>
          )}

          {!isOnline && (
            <div
              className="instructor-state"
              role="alert"
              ref={alertRef}
              tabIndex={-1}
            >
              <Badge tone="amber">No connection</Badge>
              <h2 className="instructor-state__title">You are offline</h2>
              <p className="instructor-state__text">
                Reconnect to load your courses. This page will reload
                automatically when your connection returns.
              </p>
              <div className="instructor-state__actions">
                <Button variant="outline" disabled>
                  Try again
                </Button>
              </div>
            </div>
          )}

          {isOnline && status === 'loading' && <LoadingState />}

          {isOnline && status === 'error' && (
            <div
              ref={alertRef}
              tabIndex={-1}
              className="instructor-state"
            >
              <Alert tone="error" title={errorCopy.title}>
                {errorCopy.message}
              </Alert>
              <div className="instructor-state__actions">
                <Button onClick={retry}>Try again</Button>
              </div>
            </div>
          )}

          {isOnline && status === 'success' && (
            <>
              <div className="instructor-results__bar">
                <p className="instructor-count" aria-live="polite">
                  {totalCount === 1 ? '1 course' : `${totalCount} courses`}
                </p>
              </div>

              {courses.length > 0 && (
                <ul className="instructor-course-list">
                  {courses.map((course) => (
                    <InstructorCourseCard key={course.id} course={course} />
                  ))}
                </ul>
              )}

              {courses.length > 0 && totalPages > 1 && (
                <InstructorPager
                  page={page}
                  totalPages={totalPages}
                  pageHref={pageHref}
                />
              )}

              {totalCount === 0 && (
                <div className="instructor-state">
                  <Badge tone="amber">No courses yet</Badge>
                  <h2 className="instructor-state__title">
                    You have no courses yet
                  </h2>
                  <p className="instructor-state__text">
                    Start with a title, a price, and the basics. You will add a
                    short description, sections, and lessons next.
                  </p>
                  <div className="instructor-state__actions">
                    <LinkButton to="/instructor/courses/new">
                      Create your first course
                    </LinkButton>
                  </div>
                </div>
              )}

              {isOutOfRange && (
                <div className="instructor-state">
                  <Badge tone="amber">Page not found</Badge>
                  <h2 className="instructor-state__title">
                    No courses on this page
                  </h2>
                  <p className="instructor-state__text">
                    This page is past the end of your course list.
                  </p>
                  <div className="instructor-state__actions">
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

export function InstructorCoursesPage() {
  useEffect(() => {
    document.title = 'My courses — SkillSync';
  }, []);

  return (
    <PublicLayout>
      <InstructorGuard>
        <InstructorCoursesContent />
      </InstructorGuard>
    </PublicLayout>
  );
}
