import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PublicLayout } from '../../app/PublicLayout';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { Alert } from '../../ui/Alert';
import { Badge } from '../../ui/Badge';
import { Button, LinkButton } from '../../ui/Button';
import { TextArea } from '../../ui/TextArea';
import { formatCoursePrice } from '../catalogue/catalogueFormat';
import type { CourseDetail } from '../instructor/instructorApi';
import { describeRequestError } from '../instructor/instructorErrors';
import {
  formatCourseDate,
  formatLessonDuration,
} from '../instructor/instructorFormat';
import { getStatusMeta, isInReview } from '../instructor/instructorStatus';
import { AdminGuard } from './AdminGuard';
import {
  approveCourse,
  getReviewCourse,
  returnCourse,
} from './adminApi';
import './AdminPages.css';

type LoadStatus = 'loading' | 'success' | 'error';
type ActionMode = 'none' | 'approve' | 'return';

const RETURN_REASON_MAX = 1000;

function isHttpLink(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
}

function ReviewDetailLoading() {
  return (
    <section className="admin-page" aria-label="Loading course">
      <div className="container">
        <Link to="/admin/reviews" className="admin-back">
          Back to review queue
        </Link>
        <div className="admin-loading" role="status" aria-live="polite">
          <span className="sr-only">Loading course…</span>
          <div
            className="admin-skeleton admin-skeleton--title"
            aria-hidden="true"
          />
          <div className="admin-skeleton" aria-hidden="true" />
          <div className="admin-skeleton" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}

function ReviewCourseContent() {
  const { courseId = '' } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();

  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [status, setStatus] = useState<LoadStatus>(courseId ? 'loading' : 'error');
  const [loadError, setLoadError] = useState<unknown>(
    courseId ? null : new Error('Missing course id')
  );
  const [reloadKey, setReloadKey] = useState(0);

  const [mode, setMode] = useState<ActionMode>('none');
  const [busy, setBusy] = useState<'approve' | 'return' | null>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);

  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const loadAlertRef = useRef<HTMLDivElement | null>(null);
  const actionAlertRef = useRef<HTMLDivElement | null>(null);
  const approveBoxRef = useRef<HTMLDivElement | null>(null);
  const reasonRef = useRef<HTMLTextAreaElement | null>(null);
  const focusedHeadingRef = useRef(false);

  useEffect(() => {
    if (!courseId || !isOnline) return;

    let cancelled = false;

    const load = async () => {
      setStatus('loading');
      setLoadError(null);

      try {
        const result = await getReviewCourse(courseId);
        if (cancelled) return;
        setCourse(result);
        setStatus('success');
      } catch (cause: unknown) {
        if (cancelled) return;
        setCourse(null);
        setLoadError(cause);
        setStatus('error');
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [courseId, isOnline, reloadKey]);

  const reloadCourse = useCallback(async () => {
    const next = await getReviewCourse(courseId);
    setCourse(next);
  }, [courseId]);

  useEffect(() => {
    if (status === 'success' && !focusedHeadingRef.current) {
      focusedHeadingRef.current = true;
      headingRef.current?.focus();
    }
  }, [status]);

  useEffect(() => {
    if (!isOnline || status === 'error') {
      loadAlertRef.current?.focus();
    }
  }, [isOnline, status]);

  useEffect(() => {
    if (actionError) {
      actionAlertRef.current?.focus();
    }
  }, [actionError]);

  useEffect(() => {
    if (mode === 'approve') {
      approveBoxRef.current?.focus();
    } else if (mode === 'return') {
      reasonRef.current?.focus();
    }
  }, [mode]);

  useEffect(() => {
    if (mode === 'none') return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || busy) return;

      const triggerId =
        mode === 'approve' ? 'admin-approve-trigger' : 'admin-return-trigger';

      setMode('none');
      setReasonError(null);
      setActionError(null);
      document.getElementById(triggerId)?.focus();
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [mode, busy]);

  useEffect(() => {
    if (course) {
      document.title = `Review: ${course.title} — SkillSync`;
    }
  }, [course]);

  const openMode = (next: Exclude<ActionMode, 'none'>) => {
    setActionError(null);
    setReasonError(null);
    if (next === 'return') {
      setReason('');
    }
    setMode(next);
  };

  const cancelMode = () => {
    const current = mode;
    setMode('none');
    setReasonError(null);
    setActionError(null);

    const triggerId =
      current === 'approve'
        ? 'admin-approve-trigger'
        : current === 'return'
          ? 'admin-return-trigger'
          : null;

    if (triggerId) {
      document.getElementById(triggerId)?.focus();
    }
  };

  const handleApprove = async () => {
    if (!course || busy) return;

    setBusy('approve');
    setActionError(null);

    try {
      await approveCourse(course.id);
      navigate('/admin/reviews', {
        replace: true,
        state: { approved: true },
      });
    } catch (cause: unknown) {
      setActionError(cause);
    } finally {
      setBusy(null);
    }
  };

  const handleReturn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!course || busy) return;

    const trimmed = reason.trim();

    if (!trimmed) {
      setReasonError('Enter a reason before returning the course.');
      reasonRef.current?.focus();
      return;
    }

    if (reason.length > RETURN_REASON_MAX) {
      setReasonError(`Keep the reason within ${RETURN_REASON_MAX} characters.`);
      reasonRef.current?.focus();
      return;
    }

    setReasonError(null);
    setBusy('return');
    setActionError(null);

    try {
      await returnCourse(course.id, trimmed);
      navigate('/admin/reviews', {
        replace: true,
        state: { returned: true },
      });
    } catch (cause: unknown) {
      setActionError(cause);
    } finally {
      setBusy(null);
    }
  };

  if (!isOnline) {
    return (
      <section className="admin-page" aria-labelledby="review-offline-heading">
        <div className="container">
          <Link to="/admin/reviews" className="admin-back">
            Back to review queue
          </Link>
          <div
            className="admin-state"
            role="alert"
            ref={loadAlertRef}
            tabIndex={-1}
          >
            <Badge tone="amber">No connection</Badge>
            <h1 id="review-offline-heading" className="admin-state__title">
              You are offline
            </h1>
            <p className="admin-state__text">
              Reconnect to review this course. This page will reload
              automatically when your connection returns.
            </p>
            <div className="admin-state__actions">
              <Button variant="outline" disabled>
                Try again
              </Button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (status === 'loading') {
    return <ReviewDetailLoading />;
  }

  if (status === 'error' || !course) {
    const copy = describeRequestError(loadError, 'Could not load this course');

    return (
      <section className="admin-page" aria-labelledby="review-error-heading">
        <div className="container">
          <Link to="/admin/reviews" className="admin-back">
            Back to review queue
          </Link>
          <div className="admin-state" ref={loadAlertRef} tabIndex={-1}>
            <Alert tone="error" title={copy.title}>
              {copy.message}
            </Alert>
            <div className="admin-state__actions">
              <Button onClick={() => setReloadKey((key) => key + 1)}>
                Try again
              </Button>
              <LinkButton to="/admin/reviews" variant="outline">
                Back to review queue
              </LinkButton>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const meta = getStatusMeta(course.status);
  const inReview = isInReview(course.status);
  const createdLabel = formatCourseDate(course.createdAtUtc);
  const publishedLabel = formatCourseDate(course.publishedAtUtc);
  const actionCopy = describeRequestError(
    actionError,
    'Could not complete the review action'
  );

  const sections = [...course.sections].sort(
    (a, b) => a.position - b.position
  );

  return (
    <>
      <section
        className="admin-workspace-hero"
        aria-labelledby="review-heading"
      >
        <div className="container">
          <Link to="/admin/reviews" className="admin-back">
            Back to review queue
          </Link>

          <div className="admin-workspace-hero__badges">
            <Badge tone={meta.tone}>{meta.label}</Badge>
            <Badge tone="teal">{course.level}</Badge>
          </div>

          <h1
            id="review-heading"
            ref={headingRef}
            tabIndex={-1}
            className="admin-workspace-hero__title"
          >
            {course.title}
          </h1>

          <p className="admin-workspace-hero__meta">
            <span>{formatCoursePrice(course.price, course.currency)}</span>
            <span>{course.language}</span>
            {createdLabel && <span>Created {createdLabel}</span>}
          </p>
        </div>
      </section>

      <section className="admin-workspace" aria-label="Review course">
        <div className="container">
          <div className="admin-workspace__layout">
            <aside
              className="admin-workspace__aside"
              aria-label="Review actions"
            >
              <div className="admin-panel">
                <h2 className="admin-panel__title">Status</h2>
                <p className="admin-status-line">
                  <Badge tone={meta.tone}>{meta.label}</Badge>
                </p>
                <p className="admin-panel__text">
                  {inReview
                    ? 'This course is waiting for an administrator review. Approve it to publish it, or return it to the instructor with the changes needed.'
                    : `This course is ${meta.label.toLowerCase()}. Approve and return are only available while it is in review.`}
                </p>
              </div>

              <div className="admin-panel">
                <h2 className="admin-panel__title">Actions</h2>

                {inReview ? (
                  <div className="admin-actions">
                    <Button
                      id="admin-approve-trigger"
                      onClick={() => openMode('approve')}
                      disabled={busy !== null || mode !== 'none'}
                    >
                      Approve and publish
                    </Button>
                    <Button
                      id="admin-return-trigger"
                      variant="outline"
                      onClick={() => openMode('return')}
                      disabled={busy !== null || mode !== 'none'}
                    >
                      Return to instructor
                    </Button>
                  </div>
                ) : (
                  <p className="admin-panel__text">
                    No review actions are available for a course that is not in
                    review.
                  </p>
                )}
              </div>

              {actionError !== null && (
                <div className="admin-alert-block">
                  <Alert
                    ref={actionAlertRef}
                    tone="error"
                    title={actionCopy.title}
                    tabIndex={-1}
                  >
                    {actionCopy.message}
                  </Alert>
                  <div className="admin-alert-block__actions">
                    <Button
                      variant="outline"
                      size="small"
                      onClick={() => {
                        setActionError(null);
                        void reloadCourse().catch(setActionError);
                      }}
                    >
                      Reload course
                    </Button>
                  </div>
                </div>
              )}

              {inReview && mode === 'approve' && (
                <div
                  className="admin-action-box admin-action-box--approve"
                  role="group"
                  aria-labelledby="admin-approve-heading"
                  tabIndex={-1}
                  ref={approveBoxRef}
                >
                  <h3
                    id="admin-approve-heading"
                    className="admin-action-box__title"
                  >
                    Approve and publish this course?
                  </h3>
                  <p>
                    This sets the course status to Published and lists it in the
                    public catalogue.
                  </p>
                  <div className="admin-action-box__actions">
                    <Button
                      variant="primary"
                      onClick={() => void handleApprove()}
                      busy={busy === 'approve'}
                      disabled={busy !== null && busy !== 'approve'}
                    >
                      Yes, approve and publish
                    </Button>
                    <Button
                      variant="outline"
                      onClick={cancelMode}
                      disabled={busy !== null}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}

              {inReview && mode === 'return' && (
                <form
                  className="admin-action-box admin-action-box--return"
                  role="group"
                  aria-labelledby="admin-return-heading"
                  onSubmit={(event) => void handleReturn(event)}
                  noValidate
                >
                  <h3
                    id="admin-return-heading"
                    className="admin-action-box__title"
                  >
                    Return this course to the instructor
                  </h3>

                  <TextArea
                    ref={reasonRef}
                    label="Reason for return"
                    name="admin-return-reason"
                    value={reason}
                    onChange={(event) => {
                      setReason(event.target.value);
                      if (reasonError) setReasonError(null);
                    }}
                    error={reasonError}
                    hint={`Required. Explain what the instructor must change. Up to ${RETURN_REASON_MAX} characters.`}
                    maxLength={RETURN_REASON_MAX}
                    rows={5}
                    disabled={busy !== null}
                    required
                  />

                  <div className="admin-action-box__actions">
                    <Button
                      type="submit"
                      variant="danger"
                      busy={busy === 'return'}
                      disabled={busy !== null && busy !== 'return'}
                    >
                      Return course
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={cancelMode}
                      disabled={busy !== null}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              )}
            </aside>

            <div className="admin-workspace__main">
              <div className="admin-panel">
                <h2 className="admin-panel__title">Course details</h2>
                <dl className="admin-details">
                  <div className="admin-details__row">
                    <dt>Short description</dt>
                    <dd>{course.shortDescription || 'Not provided.'}</dd>
                  </div>
                  <div className="admin-details__row">
                    <dt>Level</dt>
                    <dd>{course.level}</dd>
                  </div>
                  <div className="admin-details__row">
                    <dt>Language</dt>
                    <dd>{course.language}</dd>
                  </div>
                  <div className="admin-details__row">
                    <dt>Price</dt>
                    <dd>
                      {formatCoursePrice(course.price, course.currency)}
                    </dd>
                  </div>
                  <div className="admin-details__row">
                    <dt>Created</dt>
                    <dd>{createdLabel ?? 'Unknown'}</dd>
                  </div>
                  <div className="admin-details__row">
                    <dt>Published</dt>
                    <dd>{publishedLabel ?? 'Not published'}</dd>
                  </div>
                  <div className="admin-details__row">
                    <dt>Instructor ID</dt>
                    <dd className="admin-details__mono">{course.instructorId}</dd>
                  </div>
                  <div className="admin-details__row">
                    <dt>Course ID</dt>
                    <dd className="admin-details__mono">{course.id}</dd>
                  </div>
                </dl>
              </div>

              <div className="admin-panel">
                <h2 className="admin-panel__title">Curriculum</h2>

                {sections.length === 0 ? (
                  <p className="admin-panel__text">
                    No sections have been added.
                  </p>
                ) : (
                  <ol className="admin-section-list">
                    {sections.map((section) => {
                      const lessons = [...section.lessons].sort(
                        (a, b) => a.position - b.position
                      );

                      return (
                        <li key={section.id} className="admin-section">
                          <span className="admin-section__position">
                            Section {section.position}
                          </span>
                          <h3 className="admin-section__title">
                            {section.title}
                          </h3>

                          {lessons.length === 0 ? (
                            <p className="admin-section__empty">
                              No lessons in this section.
                            </p>
                          ) : (
                            <ol className="admin-lesson-list">
                              {lessons.map((lesson) => (
                                <li
                                  key={lesson.id}
                                  className="admin-lesson"
                                >
                                  <div className="admin-lesson__main">
                                    <h4 className="admin-lesson__title">
                                      {lesson.title}
                                    </h4>
                                    <p className="admin-lesson__meta">
                                      <span>{lesson.type}</span>
                                      <span>
                                        {formatLessonDuration(
                                          lesson.durationMinutes
                                        )}
                                      </span>
                                      {lesson.freePreview && (
                                        <Badge tone="teal">Free preview</Badge>
                                      )}
                                    </p>
                                    {lesson.contentLink && (
                                      isHttpLink(lesson.contentLink) ? (
                                        <a
                                          className="admin-lesson__link"
                                          href={lesson.contentLink}
                                          target="_blank"
                                          rel="noreferrer"
                                        >
                                          Open lesson content
                                        </a>
                                      ) : (
                                        <p className="admin-lesson__link">
                                          {lesson.contentLink}
                                        </p>
                                      )
                                    )}
                                  </div>
                                </li>
                              ))}
                            </ol>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function ReviewCoursePage() {
  useEffect(() => {
    document.title = 'Review course — SkillSync';
  }, []);

  return (
    <PublicLayout>
      <AdminGuard>
        <ReviewCourseContent />
      </AdminGuard>
    </PublicLayout>
  );
}
