import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import { PublicLayout } from '../../app/PublicLayout';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { Alert } from '../../ui/Alert';
import { Badge } from '../../ui/Badge';
import { Button, LinkButton } from '../../ui/Button';
import { formatCoursePrice } from '../catalogue/catalogueFormat';
import { CourseForm, type CourseFormValues } from './CourseForm';
import { CurriculumEditor, CurriculumView } from './CurriculumEditor';
import { InstructorGuard } from './InstructorGuard';
import { describeRequestError } from './instructorErrors';
import { formatCourseDate } from './instructorFormat';
import {
  archiveCourse,
  deleteCourse,
  getInstructorCourse,
  restoreCourse,
  submitCourse,
  updateCourseDetails,
  type CourseDetail,
} from './instructorApi';
import {
  canDeleteDraft,
  getStatusMeta,
  isArchived,
  isDraft,
  isInReview,
  isPublished,
} from './instructorStatus';
import {
  countMissingRules,
  countUnknownRules,
  evaluatePublishRules,
  publishRuleStateLabel,
} from './instructorChecklist';
import './InstructorPages.css';

type LoadStatus = 'loading' | 'success' | 'error';

function WorkspaceLoading() {
  return (
    <section className="instructor-page" aria-label="Loading course">
      <div className="container">
        <Link to="/instructor/courses" className="instructor-back">
          Back to my courses
        </Link>
        <div className="instructor-loading" role="status" aria-live="polite">
          <span className="sr-only">Loading course…</span>
          <div className="instructor-skeleton instructor-skeleton--title" aria-hidden="true" />
          <div className="instructor-skeleton" aria-hidden="true" />
          <div className="instructor-skeleton" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}

function InstructorCourseWorkspaceContent() {
  const { courseId = '' } = useParams<{ courseId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();

  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [status, setStatus] = useState<LoadStatus>(courseId ? 'loading' : 'error');
  const [loadError, setLoadError] = useState<unknown>(
    courseId ? null : new Error('Missing course id')
  );
  const [reloadKey, setReloadKey] = useState(0);

  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [createdFlash, setCreatedFlash] = useState(() =>
    Boolean((location.state as { created?: boolean } | null)?.created)
  );

  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const loadAlertRef = useRef<HTMLDivElement | null>(null);
  const actionAlertRef = useRef<HTMLDivElement | null>(null);
  const deleteConfirmRef = useRef<HTMLDivElement | null>(null);
  const focusedHeadingRef = useRef(false);

  useEffect(() => {
    if (!courseId || !isOnline) return;

    let cancelled = false;

    const load = async () => {
      setStatus('loading');
      setLoadError(null);

      try {
        const result = await getInstructorCourse(courseId);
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
    const next = await getInstructorCourse(courseId);
    setCourse(next);
    setCreatedFlash(false);
  }, [courseId]);

  useEffect(() => {
    if (createdFlash) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [createdFlash, location.pathname, navigate]);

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
    if (confirmDelete) {
      deleteConfirmRef.current?.focus();
    }
  }, [confirmDelete]);

  useEffect(() => {
    if (course) {
      document.title = `${course.title} — Manage — SkillSync`;
    }
  }, [course]);

  const runAction = async (
    key: string,
    action: (id: string) => Promise<void>,
    successMessage: string
  ) => {
    if (!course) return;

    setBusy(key);
    setActionError(null);
    setActionSuccess(null);

    try {
      await action(course.id);
      await reloadCourse();
      setActionSuccess(successMessage);
      headingRef.current?.focus();
    } catch (cause: unknown) {
      setActionError(cause);
    } finally {
      setBusy(null);
    }
  };

  const handleSubmit = () =>
    runAction(
      'submit',
      (id) => submitCourse(id),
      'Course submitted for review. Editing is locked until the review is complete.'
    );

  const handleArchive = () =>
    runAction(
      'archive',
      (id) => archiveCourse(id),
      'Course archived. It is no longer in the catalogue. You can restore it later.'
    );

  const handleRestore = () =>
    runAction(
      'restore',
      (id) => restoreCourse(id),
      'Course restored to draft. You can edit it and submit it for review again.'
    );

  const handleSaveDetails = async (values: CourseFormValues) => {
    if (!course) return;

    const shortDescription = values.shortDescription.trim() || null;

    await updateCourseDetails(course.id, {
      title: values.title,
      shortDescription,
      price: values.priceMinorUnits,
      currency: values.currency,
      level: values.level,
      language: values.language,
    });

    setCourse((current) =>
      current
        ? {
            ...current,
            title: values.title,
            shortDescription,
            price: values.priceMinorUnits,
            currency: values.currency,
            level: values.level,
            language: values.language,
          }
        : current
    );
    setCreatedFlash(false);
  };

  const handleDelete = async () => {
    if (!course) return;

    setBusy('delete');
    setActionError(null);
    setActionSuccess(null);

    try {
      await deleteCourse(course.id);
      navigate('/instructor/courses', {
        replace: true,
        state: { deleted: true },
      });
    } catch (cause: unknown) {
      setActionError(cause);
    } finally {
      setBusy(null);
    }
  };

  const cancelDelete = () => {
    setConfirmDelete(false);
    document.getElementById('delete-course-trigger')?.focus();
  };

  useEffect(() => {
    if (!confirmDelete) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') cancelDelete();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [confirmDelete]);

  if (!isOnline) {
    return (
      <section className="instructor-page" aria-labelledby="workspace-offline-heading">
        <div className="container">
          <Link to="/instructor/courses" className="instructor-back">
            Back to my courses
          </Link>
          <div
            className="instructor-state"
            role="alert"
            ref={loadAlertRef}
            tabIndex={-1}
          >
            <Badge tone="amber">No connection</Badge>
            <h1
              id="workspace-offline-heading"
              className="instructor-state__title"
            >
              You are offline
            </h1>
            <p className="instructor-state__text">
              Reconnect to manage this course. This page will reload
              automatically when your connection returns.
            </p>
            <div className="instructor-state__actions">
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
    return <WorkspaceLoading />;
  }

  if (status === 'error' || !course) {
    const copy = describeRequestError(loadError, 'Could not load this course');

    return (
      <section className="instructor-page" aria-labelledby="workspace-error-heading">
        <div className="container">
          <Link to="/instructor/courses" className="instructor-back">
            Back to my courses
          </Link>
          <div
            className="instructor-state"
            ref={loadAlertRef}
            tabIndex={-1}
          >
            <Alert tone="error" title={copy.title}>
              {copy.message}
            </Alert>
            <div className="instructor-state__actions">
              <Button onClick={() => setReloadKey((key) => key + 1)}>
                Try again
              </Button>
              <LinkButton to="/instructor/courses" variant="outline">
                Back to my courses
              </LinkButton>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const meta = getStatusMeta(course.status);
  const rules = evaluatePublishRules(course);
  const missingRules = countMissingRules(rules);
  const unknownRules = countUnknownRules(rules);
  const deletable = canDeleteDraft(course);
  const createdLabel = formatCourseDate(course.createdAtUtc);
  const publishedLabel = formatCourseDate(course.publishedAtUtc);
  const actionCopy = describeRequestError(
    actionError,
    'Could not complete the action'
  );

  return (
    <>
      <section
        className="instructor-workspace-hero"
        aria-labelledby="workspace-heading"
      >
        <div className="container">
          <Link to="/instructor/courses" className="instructor-back">
            Back to my courses
          </Link>

          <div className="instructor-workspace-hero__badges">
            <Badge tone={meta.tone}>{meta.label}</Badge>
            <Badge tone="teal">{course.level}</Badge>
          </div>

          <h1
            id="workspace-heading"
            ref={headingRef}
            tabIndex={-1}
            className="instructor-workspace-hero__title"
          >
            {course.title || 'Untitled course'}
          </h1>

          <p className="instructor-workspace-hero__meta">
            <span>{formatCoursePrice(course.price, course.currency)}</span>
            <span>{course.language}</span>
            {createdLabel && <span>Created {createdLabel}</span>}
            {publishedLabel && <span>Published {publishedLabel}</span>}
          </p>
        </div>
      </section>

      <section className="instructor-workspace" aria-label="Manage course">
        <div className="container">
          {createdFlash && (
            <Alert tone="success" className="instructor-flash">
              Course created. Add a short description, sections, and lessons,
              then submit it for review.
            </Alert>
          )}

          {actionError !== null && (
            <div className="instructor-alert-block">
              <Alert
                ref={actionAlertRef}
                tone="error"
                title={actionCopy.title}
                tabIndex={-1}
              >
                {actionCopy.message}
              </Alert>
              <div className="instructor-alert-block__actions">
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

          {actionSuccess && (
            <Alert tone="success" className="instructor-flash">
              {actionSuccess}
            </Alert>
          )}

          <div className="instructor-workspace__layout">
            <aside
              className="instructor-workspace__aside"
              aria-label="Course status and actions"
            >
              <div className="instructor-panel">
                <h2 className="instructor-panel__title">Status</h2>
                <p className="instructor-status-line">
                  <Badge tone={meta.tone}>{meta.label}</Badge>
                </p>
                <p className="instructor-panel__text">{meta.summary}</p>
                {!isDraft(course.status) && (
                  <p className="instructor-panel__text">
                    Editing and curriculum changes are locked while the course
                    is {meta.label.toLowerCase()}.
                  </p>
                )}
              </div>

              <div className="instructor-panel">
                <h2 className="instructor-panel__title">Actions</h2>

                {isDraft(course.status) &&
                  (deletable ? (
                    <Button
                      id="delete-course-trigger"
                      variant="danger"
                      onClick={() => setConfirmDelete(true)}
                      disabled={busy !== null}
                    >
                      Delete draft
                    </Button>
                  ) : (
                    <p className="instructor-panel__text">
                      This draft was published before, so it cannot be deleted.
                      Only drafts that were never published can be deleted.
                    </p>
                  ))}

                {isPublished(course.status) && (
                  <Button
                    onClick={() => void handleArchive()}
                    busy={busy === 'archive'}
                    disabled={busy !== null}
                  >
                    Archive course
                  </Button>
                )}

                {isArchived(course.status) && (
                  <Button
                    onClick={() => void handleRestore()}
                    busy={busy === 'restore'}
                    disabled={busy !== null}
                  >
                    Restore to draft
                  </Button>
                )}

                {isInReview(course.status) && (
                  <p className="instructor-panel__text">
                    No actions are available while the course is in review.
                  </p>
                )}

                {isPublished(course.status) && (
                  <p className="instructor-panel__text">
                    Archiving removes the course from the public catalogue. You
                    can restore it later.
                  </p>
                )}

                {isArchived(course.status) && (
                  <p className="instructor-panel__text">
                    Restoring puts the course back into Draft so you can edit it
                    and submit it for review again.
                  </p>
                )}
              </div>

              {isDraft(course.status) && (
                <div
                  className="instructor-panel"
                  aria-labelledby="submit-review-heading"
                >
                  <h2
                    id="submit-review-heading"
                    className="instructor-panel__title"
                  >
                    Submit for review
                  </h2>

                  <p className="instructor-panel__text">
                    The server checks these rules when you submit. Fix every
                    missing rule first.
                  </p>

                  <ul className="instructor-rules">
                    {rules.map((rule) => (
                      <li key={rule.id} className="instructor-rule">
                        <span
                          className={`instructor-rule__state instructor-rule__state--${rule.state}`}
                        >
                          {publishRuleStateLabel(rule.state)}
                        </span>
                        <div>
                          <p className="instructor-rule__label">{rule.label}</p>
                          {rule.detail && (
                            <p className="instructor-rule__detail">
                              {rule.detail}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>

                  {unknownRules > 0 && (
                    <p className="instructor-panel__text">
                      Some rules cannot be checked from this screen. Submit to
                      let the server validate them.
                    </p>
                  )}

                  {missingRules > 0 && (
                    <p className="instructor-panel__text">
                      Fix the{' '}
                      {missingRules === 1
                        ? 'missing rule'
                        : `${missingRules} missing rules`}{' '}
                      above before submitting.
                    </p>
                  )}

                  <Button
                    onClick={() => void handleSubmit()}
                    busy={busy === 'submit'}
                    disabled={busy !== null || missingRules > 0}
                    aria-describedby={
                      missingRules > 0 ? 'submit-review-hint' : undefined
                    }
                  >
                    Submit for review
                  </Button>

                  {missingRules > 0 && (
                    <p id="submit-review-hint" className="instructor-panel__text">
                      You can submit after the missing rules are met.
                    </p>
                  )}
                </div>
              )}

              {confirmDelete && (
                <div className="instructor-confirm-overlay">
                  <div
                    className="instructor-confirm"
                    role="group"
                    aria-labelledby="delete-course-heading"
                    tabIndex={-1}
                    ref={deleteConfirmRef}
                  >
                    <h2
                      id="delete-course-heading"
                      className="instructor-confirm__title"
                    >
                      Delete this draft course?
                    </h2>
                    <p>
                      This permanently removes the course, its sections, and every
                      lesson. This cannot be undone.
                    </p>
                    <div className="instructor-confirm__actions">
                      <Button
                        variant="danger"
                        onClick={() => void handleDelete()}
                        busy={busy === 'delete'}
                        disabled={busy !== null && busy !== 'delete'}
                      >
                        Yes, delete course
                      </Button>
                      <Button
                        variant="outline"
                        onClick={cancelDelete}
                        disabled={busy !== null}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </aside>

            <div className="instructor-workspace__main">
              {isDraft(course.status) ? (
                <>
                  <div className="instructor-panel">
                    <h2 className="instructor-panel__title">Course details</h2>
                    <CourseForm
                      mode="edit"
                      initial={{
                        title: course.title,
                        shortDescription: course.shortDescription,
                        price: course.price,
                        currency: course.currency,
                        level: course.level,
                        language: course.language,
                      }}
                      submitLabel="Save details"
                      successMessage="Course details saved."
                      disabled={busy !== null}
                      onSubmit={handleSaveDetails}
                    />
                  </div>

                  <CurriculumEditor
                    course={course}
                    disabled={busy !== null}
                    onReload={reloadCourse}
                  />
                </>
              ) : (
                <>
                  <div className="instructor-panel">
                    <h2 className="instructor-panel__title">Course details</h2>
                    <dl className="instructor-details">
                      <div className="instructor-details__row">
                        <dt>Short description</dt>
                        <dd>{course.shortDescription || 'Not provided.'}</dd>
                      </div>
                      <div className="instructor-details__row">
                        <dt>Level</dt>
                        <dd>{course.level}</dd>
                      </div>
                      <div className="instructor-details__row">
                        <dt>Language</dt>
                        <dd>{course.language}</dd>
                      </div>
                      <div className="instructor-details__row">
                        <dt>Price</dt>
                        <dd>{formatCoursePrice(course.price, course.currency)}</dd>
                      </div>
                      <div className="instructor-details__row">
                        <dt>Created</dt>
                        <dd>{createdLabel ?? 'Unknown'}</dd>
                      </div>
                      <div className="instructor-details__row">
                        <dt>Published</dt>
                        <dd>{publishedLabel ?? 'Not published'}</dd>
                      </div>
                    </dl>
                  </div>

                  <CurriculumView course={course} />
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function InstructorCourseWorkspacePage() {
  useEffect(() => {
    document.title = 'Manage course — SkillSync';
  }, []);

  return (
    <PublicLayout>
      <InstructorGuard>
        <InstructorCourseWorkspaceContent />
      </InstructorGuard>
    </PublicLayout>
  );
}
