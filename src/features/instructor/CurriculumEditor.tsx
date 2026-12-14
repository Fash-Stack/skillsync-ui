import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Alert } from '../../ui/Alert';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { Checkbox } from '../../ui/Checkbox';
import { TextField } from '../../ui/TextField';
import { describeRequestError } from './instructorErrors';
import { formatLessonDuration } from './instructorFormat';
import {
  addLesson,
  addSection,
  moveLesson,
  moveSection,
  removeLesson,
  removeSection,
  requestVideoUploadLink,
  type CourseDetail,
  type CourseLesson,
  type CourseSection,
} from './instructorApi';

const VIDEO_TYPE = 'Video';

interface LessonDraft {
  title: string;
  type: string;
  contentLink: string;
  durationMinutes: string;
  freePreview: boolean;
}

const EMPTY_LESSON: LessonDraft = {
  title: '',
  type: VIDEO_TYPE,
  contentLink: '',
  durationMinutes: '0',
  freePreview: false,
};

type LessonField = 'title' | 'type' | 'contentLink' | 'duration';
type LessonErrors = Partial<Record<LessonField, string>>;

type ConfirmState =
  | {
      kind: 'section';
      sectionId: string;
      title: string;
      lessonCount: number;
    }
  | {
      kind: 'lesson';
      sectionId: string;
      lessonId: string;
      title: string;
    };

interface ConfirmTarget {
  state: ConfirmState;
  triggerId: string;
}

interface CurriculumEditorProps {
  course: CourseDetail;
  disabled: boolean;
  onReload: () => Promise<void>;
}

function sortSections(sections: CourseSection[]): CourseSection[] {
  return [...sections].sort((a, b) => a.position - b.position);
}

function sortLessons(lessons: CourseLesson[]): CourseLesson[] {
  return [...lessons].sort((a, b) => a.position - b.position);
}

export function CurriculumEditor({
  course,
  disabled,
  onReload,
}: CurriculumEditorProps) {
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [newSectionError, setNewSectionError] = useState<string | null>(null);

  const [openLessonFor, setOpenLessonFor] = useState<string | null>(null);
  const [lessonDraft, setLessonDraft] = useState<LessonDraft>(EMPTY_LESSON);
  const [lessonErrors, setLessonErrors] = useState<LessonErrors>({});

  const [confirm, setConfirm] = useState<ConfirmTarget | null>(null);
  const [focusNonce, setFocusNonce] = useState(0);

  type UploadState = {
    status: 'idle' | 'requesting' | 'uploading' | 'processing' | 'error';
    progress: number;
    error: string | null;
    fileName: string | null;
  };
  const [uploadStates, setUploadStates] = useState<Record<string, UploadState>>({});

  const getUploadState = (lessonId: string): UploadState =>
    uploadStates[lessonId] ?? {
      status: 'idle',
      progress: 0,
      error: null,
      fileName: null,
    };

  const setUploadState = (lessonId: string, next: Partial<UploadState>) => {
    setUploadStates((current) => ({
      ...current,
      [lessonId]: { ...getUploadState(lessonId), ...next },
    }));
  };
  const focusTargetRef = useRef<string | null>(null);

  const confirmRef = useRef<HTMLDivElement | null>(null);
  const errorRef = useRef<HTMLDivElement | null>(null);
  const sectionTitleRef = useRef<HTMLInputElement | null>(null);
  const lessonTitleRef = useRef<HTMLInputElement | null>(null);
  const lessonTypeRef = useRef<HTMLInputElement | null>(null);
  const lessonContentRef = useRef<HTMLInputElement | null>(null);
  const lessonDurationRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (error) {
      errorRef.current?.focus();
    }
  }, [error]);

  useEffect(() => {
    if (openLessonFor) {
      lessonTitleRef.current?.focus();
    }
  }, [openLessonFor]);

  useEffect(() => {
    if (confirm) {
      confirmRef.current?.focus();
    }
  }, [confirm]);

  useEffect(() => {
    const target = focusTargetRef.current;
    if (!target) return;

    focusTargetRef.current = null;
    document.getElementById(target)?.focus();
  }, [course, focusNonce]);

  const scheduleFocus = (target: string) => {
    focusTargetRef.current = target;
    setFocusNonce((value) => value + 1);
  };

  const isBusy = busyKey !== null;
  const actionsDisabled = disabled || isBusy;
  const errorCopy = describeRequestError(
    error,
    'Could not change the curriculum'
  );

  const run = async (
    key: string,
    action: () => Promise<void>,
    successMessage: string
  ): Promise<boolean> => {
    setBusyKey(key);
    setError(null);
    setSuccess(null);

    try {
      await action();
      setSuccess(successMessage);
      await onReload();
      return true;
    } catch (cause: unknown) {
      setSuccess(null);
      setError(cause);
      return false;
    } finally {
      setBusyKey(null);
    }
  };

  const handleUploadVideo = async (lesson: CourseLesson, file: File) => {
    const allowed = ['video/mp4', 'video/quicktime', 'video/webm'];
    if (!allowed.includes(file.type)) {
      setUploadState(lesson.id, {
        status: 'error',
        error: 'Unsupported file type. Use MP4, MOV, or WebM.',
        fileName: file.name,
      });
      return;
    }
    const maxSize = 512 * 1024 * 1024;
    if (file.size <= 0 || file.size > maxSize) {
      setUploadState(lesson.id, {
        status: 'error',
        error: 'File must be between 1 byte and 512 MB.',
        fileName: file.name,
      });
      return;
    }

    setUploadState(lesson.id, {
      status: 'requesting',
      progress: 0,
      error: null,
      fileName: file.name,
    });

    try {
      const link = await requestVideoUploadLink(
        course.id,
        lesson.id,
        file.type,
        file.size
      );
      setUploadState(lesson.id, { status: 'uploading', progress: 0 });

      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('PUT', link.uploadUrl);
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const pct = Math.round((event.loaded / event.total) * 100);
            setUploadState(lesson.id, { progress: pct });
          }
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve();
          } else {
            reject(new Error(`Upload failed (${xhr.status})`));
          }
        };
        xhr.onerror = () => reject(new Error('Upload failed due to a network error.'));
        xhr.send(file);
      });

      setUploadState(lesson.id, {
        status: 'processing',
        progress: 100,
        error: null,
      });
      await onReload();
    } catch (cause: unknown) {
      const message =
        cause instanceof Error
          ? cause.message
          : 'Could not upload the video. Please try again.';
      setUploadState(lesson.id, { status: 'error', error: message });
    }
  };

  const focusLessonField = (field: LessonField) => {
    const target = {
      title: lessonTitleRef,
      type: lessonTypeRef,
      contentLink: lessonContentRef,
      duration: lessonDurationRef,
    }[field];

    target.current?.focus();
  };

  const handleAddSection = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (actionsDisabled) return;

    const title = newSectionTitle.trim();

    if (!title || title.length > 200) {
      setNewSectionError('Enter a section title between 1 and 200 characters.');
      sectionTitleRef.current?.focus();
      return;
    }

    setNewSectionError(null);

    let newSectionId = '';

    const ok = await run(
      'add-section',
      async () => {
        const result = await addSection(course.id, { title });
        newSectionId = result.sectionId;
        setNewSectionTitle('');
      },
      'Section added.'
    );

    if (ok && newSectionId) {
      scheduleFocus(`section-${newSectionId}`);
    }
  };

  const handleMoveSection = async (
    section: CourseSection,
    direction: 'up' | 'down'
  ) => {
    if (actionsDisabled) return;

    const newPosition = section.position + (direction === 'up' ? -1 : 1);

    const ok = await run(
      `move-section-${section.id}-${direction}`,
      () => moveSection(course.id, section.id, newPosition),
      `Section moved ${direction}.`
    );

    if (ok) {
      scheduleFocus(`section-${section.id}`);
    }
  };

  const openLessonForm = (sectionId: string) => {
    setOpenLessonFor(sectionId);
    setLessonDraft({ ...EMPTY_LESSON });
    setLessonErrors({});
  };

  const handleAddLesson = async (
    event: FormEvent<HTMLFormElement>,
    section: CourseSection
  ) => {
    event.preventDefault();

    if (actionsDisabled) return;

    const errors: LessonErrors = {};
    const title = lessonDraft.title.trim();

    if (!title || title.length > 200) {
      errors.title = 'Enter a lesson title between 1 and 200 characters.';
    }

    const type = lessonDraft.type.trim();

    if (!type || type.length > 32) {
      errors.type = 'Enter a lesson type of 1 to 32 characters.';
    }

    const contentLink = lessonDraft.contentLink.trim();

    if (!contentLink || contentLink.length > 512) {
      errors.contentLink = 'Enter a content link of 1 to 512 characters.';
    }

    const rawDuration = lessonDraft.durationMinutes.trim();
    const duration = Number(rawDuration);

    if (
      !/^\d+$/.test(rawDuration) ||
      !Number.isSafeInteger(duration) ||
      duration < 0
    ) {
      errors.duration = 'Enter a whole number of minutes, zero or more.';
    }

    if (Object.keys(errors).length > 0) {
      setLessonErrors(errors);

      const order: LessonField[] = ['title', 'type', 'contentLink', 'duration'];

      for (const field of order) {
        if (errors[field]) {
          focusLessonField(field);
          break;
        }
      }

      return;
    }

    setLessonErrors({});

    let newLessonId = '';

    const ok = await run(
      `add-lesson-${section.id}`,
      async () => {
        const result = await addLesson(course.id, section.id, {
          title,
          type,
          contentLink,
          durationMinutes: duration,
          freePreview: lessonDraft.freePreview,
        });
        newLessonId = result.lessonId;
        setOpenLessonFor(null);
        setLessonDraft({ ...EMPTY_LESSON });
      },
      'Lesson added.'
    );

    if (ok && newLessonId) {
      scheduleFocus(`lesson-${newLessonId}`);
    }
  };

  const handleMoveLesson = async (
    section: CourseSection,
    lesson: CourseLesson,
    direction: 'up' | 'down'
  ) => {
    if (actionsDisabled) return;

    const newPosition = lesson.position + (direction === 'up' ? -1 : 1);

    const ok = await run(
      `move-lesson-${lesson.id}-${direction}`,
      () => moveLesson(course.id, section.id, lesson.id, newPosition),
      `Lesson moved ${direction}.`
    );

    if (ok) {
      scheduleFocus(`lesson-${lesson.id}`);
    }
  };

  const openConfirm = (state: ConfirmState, triggerId: string) => {
    setConfirm({ state, triggerId });
  };

  const cancelConfirm = () => {
    const triggerId = confirm?.triggerId;

    setConfirm(null);

    if (triggerId) {
      scheduleFocus(triggerId);
    }
  };

  useEffect(() => {
    if (!confirm) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') cancelConfirm();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [confirm]);

  const handleConfirmDelete = async () => {
    if (!confirm || actionsDisabled) return;

    const current = confirm.state;

    if (current.kind === 'section') {
      const ok = await run(
        `delete-section-${current.sectionId}`,
        () => removeSection(course.id, current.sectionId),
        'Section deleted.'
      );

      if (ok) {
        setConfirm(null);
        scheduleFocus('curriculum-heading');
      }
    } else {
      const ok = await run(
        `delete-lesson-${current.lessonId}`,
        () => removeLesson(course.id, current.sectionId, current.lessonId),
        'Lesson deleted.'
      );

      if (ok) {
        setConfirm(null);
        scheduleFocus(`section-${current.sectionId}`);
      }
    }
  };

  const sections = sortSections(course.sections);

  return (
    <div className="instructor-panel" aria-busy={isBusy}>
      <div className="instructor-curriculum__header">
        <h2
          id="curriculum-heading"
          tabIndex={-1}
          className="instructor-panel__title"
        >
          Curriculum
        </h2>
        <p className="instructor-panel__text">
          Add sections in the order learners should follow. Every section needs
          at least one lesson before you can submit the course.
        </p>
      </div>

      {error !== null && (
        <div className="instructor-alert-block">
          <Alert
            ref={errorRef}
            tone="error"
            title={errorCopy.title}
            tabIndex={-1}
          >
            {errorCopy.message}
          </Alert>
          <div className="instructor-alert-block__actions">
            <Button
              variant="outline"
              size="small"
              onClick={() => {
                setError(null);
                void onReload().catch(setError);
              }}
            >
              Reload course
            </Button>
          </div>
        </div>
      )}

      {success && (
        <Alert tone="success" className="instructor-form__alert">
          {success}
        </Alert>
      )}

      {confirm && (
        <div className="instructor-confirm-overlay">
          <div
            className="instructor-confirm"
            role="group"
            aria-labelledby="curriculum-confirm-heading"
            tabIndex={-1}
            ref={confirmRef}
          >
            <h3 id="curriculum-confirm-heading" className="instructor-confirm__title">
              {confirm.state.kind === 'section'
                ? `Delete the section "${confirm.state.title}"?`
                : `Delete the lesson "${confirm.state.title}"?`}
            </h3>
            <p>
              {confirm.state.kind === 'section'
                ? `This also deletes ${
                    confirm.state.lessonCount === 1
                      ? '1 lesson'
                      : `${confirm.state.lessonCount} lessons`
                  } inside it. This cannot be undone.`
                : 'This cannot be undone.'}
            </p>
            <div className="instructor-confirm__actions">
              <Button
                variant="danger"
                onClick={() => void handleConfirmDelete()}
                busy={busyKey?.startsWith('delete-') ?? false}
                disabled={disabled || (isBusy && !busyKey?.startsWith('delete-'))}
              >
                {confirm.state.kind === 'section'
                  ? 'Yes, delete section'
                  : 'Yes, delete lesson'}
              </Button>
              <Button
                variant="outline"
                onClick={cancelConfirm}
                disabled={isBusy}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {sections.length === 0 ? (
        <p className="instructor-panel__text">
          No sections yet. Add the first section below.
        </p>
      ) : (
        <ol className="instructor-section-list">
          {sections.map((section, sectionIndex) => {
            const lessons = sortLessons(section.lessons);

            return (
              <li key={section.id} className="instructor-section">
                <div className="instructor-section__header">
                  <div className="instructor-section__identity">
                    <span className="instructor-section__position">
                      Section {section.position}
                    </span>
                    <h3
                      id={`section-${section.id}`}
                      tabIndex={-1}
                      className="instructor-section__title"
                    >
                      {section.title}
                    </h3>
                  </div>

                  <div className="instructor-section__actions">
                    <Button
                      variant="outline"
                      size="small"
                      onClick={() => void handleMoveSection(section, 'up')}
                      disabled={actionsDisabled || sectionIndex === 0}
                      busy={busyKey === `move-section-${section.id}-up`}
                      aria-label={`Move section ${section.title} up`}
                    >
                      Move up
                    </Button>
                    <Button
                      variant="outline"
                      size="small"
                      onClick={() => void handleMoveSection(section, 'down')}
                      disabled={
                        actionsDisabled || sectionIndex === sections.length - 1
                      }
                      busy={busyKey === `move-section-${section.id}-down`}
                      aria-label={`Move section ${section.title} down`}
                    >
                      Move down
                    </Button>
                    <Button
                      id={`delete-section-${section.id}`}
                      variant="outline"
                      size="small"
                      onClick={() =>
                        openConfirm(
                          {
                            kind: 'section',
                            sectionId: section.id,
                            title: section.title,
                            lessonCount: lessons.length,
                          },
                          `delete-section-${section.id}`
                        )
                      }
                      disabled={actionsDisabled}
                      aria-label={`Delete section ${section.title}`}
                    >
                      Delete section
                    </Button>
                  </div>
                </div>

                {lessons.length === 0 ? (
                  <p className="instructor-section__empty">
                    No lessons in this section yet.
                  </p>
                ) : (
                  <ol className="instructor-lesson-list">
                    {lessons.map((lesson, lessonIndex) => (
                      <li key={lesson.id} className="instructor-lesson">
                        <div className="instructor-lesson__main">
                          <h4
                            id={`lesson-${lesson.id}`}
                            tabIndex={-1}
                            className="instructor-lesson__title"
                          >
                            {lesson.title}
                          </h4>
                          <p className="instructor-lesson__meta">
                            <span>{lesson.type}</span>
                            <span>
                              {formatLessonDuration(lesson.durationMinutes)}
                            </span>
                            {lesson.freePreview && (
                              <Badge tone="teal">Free preview</Badge>
                            )}
                          </p>
                          {lesson.type === VIDEO_TYPE && (
                            <div className="instructor-lesson__video">
                              {(() => {
                                const state = getUploadState(lesson.id);
                                if (state.status === 'processing') {
                                  return (
                                    <p className="instructor-lesson__note">
                                      Video uploaded. Processing on the server —
                                      this may take a few minutes.
                                    </p>
                                  );
                                }
                                if (state.status === 'uploading') {
                                  return (
                                    <p className="instructor-lesson__note">
                                      Uploading {state.fileName ?? 'video'}…{' '}
                                      {state.progress}%
                                    </p>
                                  );
                                }
                                if (state.status === 'requesting') {
                                  return (
                                    <p className="instructor-lesson__note">
                                      Preparing upload…
                                    </p>
                                  );
                                }
                                return (
                                  <>
                                    {state.error && (
                                      <p className="instructor-lesson__note instructor-lesson__note--error">
                                        {state.error}
                                      </p>
                                    )}
                                    <label className="instructor-lesson__upload">
                                      <span className="sr-only">
                                        Upload video for {lesson.title}
                                      </span>
                                      <input
                                        type="file"
                                        accept="video/mp4,video/quicktime,video/webm"
                                        disabled={actionsDisabled}
                                        onChange={(event) => {
                                          const file = event.target.files?.[0];
                                          if (file) {
                                            void handleUploadVideo(lesson, file);
                                          }
                                          event.target.value = '';
                                        }}
                                      />
                                      <span className="ui-btn ui-btn--outline ui-btn--small">
                                        Upload video
                                      </span>
                                    </label>
                                  </>
                                );
                              })()}
                            </div>
                          )}
                        </div>

                        <div className="instructor-lesson__actions">
                          <Button
                            variant="outline"
                            size="small"
                            onClick={() =>
                              void handleMoveLesson(section, lesson, 'up')
                            }
                            disabled={actionsDisabled || lessonIndex === 0}
                            busy={busyKey === `move-lesson-${lesson.id}-up`}
                            aria-label={`Move lesson ${lesson.title} up`}
                          >
                            Move up
                          </Button>
                          <Button
                            variant="outline"
                            size="small"
                            onClick={() =>
                              void handleMoveLesson(section, lesson, 'down')
                            }
                            disabled={
                              actionsDisabled ||
                              lessonIndex === lessons.length - 1
                            }
                            busy={busyKey === `move-lesson-${lesson.id}-down`}
                            aria-label={`Move lesson ${lesson.title} down`}
                          >
                            Move down
                          </Button>
                          <Button
                            id={`delete-lesson-${lesson.id}`}
                            variant="outline"
                            size="small"
                            onClick={() =>
                              openConfirm(
                                {
                                  kind: 'lesson',
                                  sectionId: section.id,
                                  lessonId: lesson.id,
                                  title: lesson.title,
                                },
                                `delete-lesson-${lesson.id}`
                              )
                            }
                            disabled={actionsDisabled}
                            aria-label={`Delete lesson ${lesson.title}`}
                          >
                            Delete lesson
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}

                {openLessonFor === section.id ? (
                  <form
                    className="instructor-add-lesson"
                    onSubmit={(event) => void handleAddLesson(event, section)}
                    noValidate
                  >
                    <h4 className="instructor-add-lesson__title">
                      Add a lesson to “{section.title}”
                    </h4>

                    <div className="instructor-form__row">
                      <TextField
                        ref={lessonTitleRef}
                        label="Lesson title"
                        name={`lesson-title-${section.id}`}
                        value={lessonDraft.title}
                        onChange={(event) => {
                          setLessonDraft((current) => ({
                            ...current,
                            title: event.target.value,
                          }));
                          if (lessonErrors.title) {
                            setLessonErrors((current) => ({
                              ...current,
                              title: undefined,
                            }));
                          }
                        }}
                        error={lessonErrors.title}
                        hint="Up to 200 characters."
                        maxLength={200}
                        disabled={actionsDisabled}
                        required
                      />

                      <TextField
                        ref={lessonTypeRef}
                        label="Lesson type"
                        name={`lesson-type-${section.id}`}
                        value={lessonDraft.type}
                        onChange={(event) => {
                          setLessonDraft((current) => ({
                            ...current,
                            type: event.target.value,
                          }));
                          if (lessonErrors.type) {
                            setLessonErrors((current) => ({
                              ...current,
                              type: undefined,
                            }));
                          }
                        }}
                        error={lessonErrors.type}
                        hint="Use 'Video' for video lessons, then upload the file after creating the lesson."
                        maxLength={32}
                        disabled={actionsDisabled}
                        required
                      />
                    </div>

                    <TextField
                      ref={lessonContentRef}
                      label="Content link"
                      name={`lesson-content-${section.id}`}
                      value={lessonDraft.contentLink}
                      onChange={(event) => {
                        setLessonDraft((current) => ({
                          ...current,
                          contentLink: event.target.value,
                        }));
                        if (lessonErrors.contentLink) {
                          setLessonErrors((current) => ({
                            ...current,
                            contentLink: undefined,
                          }));
                        }
                      }}
                      error={lessonErrors.contentLink}
                        hint="For non-video lessons, link to the lesson content."
                      maxLength={512}
                      disabled={actionsDisabled}
                      required
                    />

                    <div className="instructor-form__row">
                      <TextField
                        ref={lessonDurationRef}
                        label="Duration (minutes)"
                        name={`lesson-duration-${section.id}`}
                        type="number"
                        inputMode="numeric"
                        min="0"
                        step="1"
                        value={lessonDraft.durationMinutes}
                        onChange={(event) => {
                          setLessonDraft((current) => ({
                            ...current,
                            durationMinutes: event.target.value,
                          }));
                          if (lessonErrors.duration) {
                            setLessonErrors((current) => ({
                              ...current,
                              duration: undefined,
                            }));
                          }
                        }}
                        error={lessonErrors.duration}
                        hint="A whole number of minutes."
                        disabled={actionsDisabled}
                        required
                      />

                      <Checkbox
                        label="Free preview"
                        hint="Learners can see this lesson before buying."
                        name={`lesson-free-${section.id}`}
                        checked={lessonDraft.freePreview}
                        onChange={(event) =>
                          setLessonDraft((current) => ({
                            ...current,
                            freePreview: event.target.checked,
                          }))
                        }
                        disabled={actionsDisabled}
                      />
                    </div>

                    <div className="instructor-form__actions">
                      <Button
                        type="submit"
                        busy={busyKey === `add-lesson-${section.id}`}
                        disabled={disabled || (isBusy && busyKey !== `add-lesson-${section.id}`)}
                      >
                        Add lesson
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setOpenLessonFor(null)}
                        disabled={isBusy}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                ) : (
                  <Button
                    variant="secondary"
                    size="small"
                    onClick={() => openLessonForm(section.id)}
                    disabled={actionsDisabled}
                    aria-label={`Add a lesson to ${section.title}`}
                  >
                    Add lesson
                  </Button>
                )}
              </li>
            );
          })}
        </ol>
      )}

      <form className="instructor-add-section" onSubmit={handleAddSection} noValidate>
        <h3 className="instructor-add-section__title">Add a section</h3>

        <TextField
          ref={sectionTitleRef}
          label="Section title"
          name="new-section-title"
          value={newSectionTitle}
          onChange={(event) => {
            setNewSectionTitle(event.target.value);
            if (newSectionError) setNewSectionError(null);
          }}
          error={newSectionError}
          hint="Up to 200 characters."
          maxLength={200}
          disabled={actionsDisabled}
          required
        />

        <div className="instructor-form__actions">
          <Button
            type="submit"
            busy={busyKey === 'add-section'}
            disabled={disabled || (isBusy && busyKey !== 'add-section')}
          >
            Add section
          </Button>
        </div>
      </form>
    </div>
  );
}

export function CurriculumView({ course }: { course: CourseDetail }) {
  const sections = sortSections(course.sections);

  return (
    <div className="instructor-panel">
      <h2 className="instructor-panel__title">Curriculum</h2>

      {sections.length === 0 ? (
        <p className="instructor-panel__text">No sections have been added.</p>
      ) : (
        <ol className="instructor-section-list">
          {sections.map((section) => {
            const lessons = sortLessons(section.lessons);

            return (
              <li key={section.id} className="instructor-section">
                <span className="instructor-section__position">
                  Section {section.position}
                </span>
                <h3 className="instructor-section__title">{section.title}</h3>

                {lessons.length === 0 ? (
                  <p className="instructor-section__empty">
                    No lessons in this section.
                  </p>
                ) : (
                  <ol className="instructor-lesson-list">
                    {lessons.map((lesson) => (
                      <li key={lesson.id} className="instructor-lesson">
                        <div className="instructor-lesson__main">
                          <h4 className="instructor-lesson__title">
                            {lesson.title}
                          </h4>
                          <p className="instructor-lesson__meta">
                            <span>{lesson.type}</span>
                            <span>
                              {formatLessonDuration(lesson.durationMinutes)}
                            </span>
                            {lesson.freePreview && (
                              <Badge tone="teal">Free preview</Badge>
                            )}
                          </p>
                           {lesson.type === VIDEO_TYPE && (
                            <p className="instructor-lesson__note">
                              Video lessons are uploaded in edit mode.
                            </p>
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
  );
}
