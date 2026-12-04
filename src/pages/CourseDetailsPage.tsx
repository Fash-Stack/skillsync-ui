import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { InstructorCard } from '../components/InstructorCard';
import { Layout } from '../components/Layout';
import { PathDiagram } from '../components/PathDiagram';
import { VideoPoster } from '../components/VideoPoster';
import { useDemo } from '../context/DemoContext';
import {
  FEATURED_COURSE_SLUG,
  SAMPLE_INSTRUCTORS,
  formatNaira,
  getCourseBySlug,
  getSimilarCourses,
  type Lesson,
} from '../data/sampleData';
import './CourseDetailsPage.css';

export function CourseDetailsPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { isEnrolled, enrollInCourse, unenrollFromCourse } = useDemo();

  const activeSlug = slug ?? FEATURED_COURSE_SLUG;
  const course = getCourseBySlug(activeSlug);
  const instructor = course ? SAMPLE_INSTRUCTORS[course.instructorId] : undefined;
  const enrolled = course ? isEnrolled(course.slug) : false;

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const [previewLesson, setPreviewLesson] = useState<Lesson | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const lastPreviewTriggerRef = useRef<HTMLButtonElement | null>(null);
  const unavailableHeadingRef = useRef<HTMLHeadingElement | null>(null);

  // Initialize first curriculum section open when course changes
  useEffect(() => {
    if (course && course.curriculum.length > 0) {
      setOpenSections({ [course.curriculum[0].id]: true });
    }
  }, [course?.slug]);

  // Update page title on navigation
  useEffect(() => {
    if (course && course.published) {
      document.title = `${course.title} — SkillSync`;
    } else {
      document.title = 'This course is not available — SkillSync';
      unavailableHeadingRef.current?.focus();
    }
  }, [course]);

  // Manage native dialog open/close and return focus to opener
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (previewLesson) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
      lastPreviewTriggerRef.current?.focus();
    }
  }, [previewLesson]);

  // Auto-hide polite toast
  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const toggleSection = (sectionId: string) => {
    setOpenSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  };

  const handleOpenPreview = (lesson: Lesson, trigger?: HTMLButtonElement | null) => {
    if (trigger) {
      lastPreviewTriggerRef.current = trigger;
    }
    setPreviewLesson(lesson);
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    try {
      if (navigator.share && course) {
        await navigator.share({
          title: course.title,
          text: course.oneLineResult,
          url: shareUrl,
        });
        return;
      }
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
      }
      setToastMessage('Course link copied');
    } catch {
      setToastMessage('Copy the web address from your browser bar to share');
    }
  };

  const handlePrimaryAction = () => {
    if (!course) return;
    if (enrolled) {
      navigate(`/learn/${course.slug}`);
      return;
    }
    // Guest pressing Join goes to Register and returns here
    navigate(`/register?returnTo=${encodeURIComponent(`/courses/${course.slug}`)}`);
  };

  // Unavailable / unpublished state
  if (!course || !course.published || !instructor) {
    const similar = getSimilarCourses(activeSlug);
    return (
      <Layout>
        <div className="container course-unavailable">
          <h1 ref={unavailableHeadingRef} tabIndex={-1}>
            This course is not available
          </h1>
          <p className="course-unavailable__text">
            It may have been unpublished by the instructor or the link may be out of date.
          </p>

          {similar.length > 0 && (
            <section aria-labelledby="similar-courses-heading" className="course-unavailable__similar">
              <h2 id="similar-courses-heading">Available courses</h2>
              <ul className="similar-list">
                {similar.map((item) => (
                  <li key={item.slug} className="card similar-card">
                    <h3>
                      <Link to={`/courses/${item.slug}`}>{item.title}</Link>
                    </h3>
                    <p className="similar-card__result">{item.oneLineResult}</p>
                    <p className="similar-card__meta">
                      {item.level} · {item.totalLessons} lessons · {formatNaira(item.priceNaira)}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </Layout>
    );
  }

  // Find first free preview lesson
  const firstFreeLesson =
    course.curriculum.flatMap((s) => s.lessons).find((l) => l.isFreePreview) ?? null;

  const pathSteps = [
    {
      label: 'Lessons',
      detail: `${course.totalLessons} short lessons (${course.totalDurationText}) you can watch on low data or save offline.`,
      status: 'next' as const,
    },
    {
      label: 'Project',
      detail: course.projectSummary,
      status: 'upcoming' as const,
    },
    {
      label: 'Certificate',
      detail: course.certificateSummary,
      status: 'upcoming' as const,
    },
  ];

  return (
    <Layout hasBottomBar>
      <div className="container">
        {/* Presenter helper strip to test course states */}
        <div className="demo-controls" aria-label="Presentation state controls">
          <span className="demo-controls__title">Check states:</span>
          <button
            type="button"
            className="btn btn--outline btn--small"
            onClick={() =>
              enrolled ? unenrollFromCourse(course.slug) : enrollInCourse(course.slug)
            }
          >
            View as: {enrolled ? 'Enrolled student' : 'Guest'}
          </button>
          <Link to="/courses/archived-legacy-course" className="demo-controls__link">
            Test unavailable course
          </Link>
        </div>

        <div className="course-layout">
          <div className="course-main">
            {/* 1. Title and one-line result */}
            <header className="course-hero">
              <p className="course-category">{course.category}</p>
              <h1>{course.title}</h1>
              <p className="course-result">{course.oneLineResult}</p>
            </header>

            {/* 2. Instructor (compact top reference) */}
            <div className="course-top-instructor">
              <span>Taught by </span>
              <Link to={`/instructors/${instructor.id}`} className="course-top-instructor__link">
                {instructor.name}
              </Link>
              <span className="course-top-instructor__skill"> · {instructor.skillLine}</span>
            </div>

            {/* 3. Intro video (click to load) */}
            <section className="course-section" aria-label="Course intro video">
              <VideoPoster
                courseTitle={course.title}
                instructorName={instructor.name}
                durationText={course.introVideo.durationText}
                sizeMb={course.introVideo.sizeMb}
                captionsLanguage={course.introVideo.captionsLanguage}
                transcript={course.introVideo.transcript}
              />
            </section>

            {/* 4. Facts */}
            <section className="course-section" aria-labelledby="facts-heading">
              <h2 id="facts-heading" className="sr-only">
                Course facts
              </h2>
              <dl className="facts-grid">
                <div className="fact-item">
                  <dt>Level</dt>
                  <dd>{course.level}</dd>
                </div>
                <div className="fact-item">
                  <dt>Language</dt>
                  <dd>{course.language}</dd>
                </div>
                <div className="fact-item">
                  <dt>Lessons</dt>
                  <dd>{course.totalLessons} lessons</dd>
                </div>
                <div className="fact-item">
                  <dt>Total time</dt>
                  <dd>{course.totalDurationText}</dd>
                </div>
                <div className="fact-item">
                  <dt>Download size</dt>
                  <dd>{course.totalSizeMb} MB total</dd>
                </div>
              </dl>
            </section>

            {/* 5. Price box (inline on phone; sticky right column on desktop) */}
            <aside className="price-box price-box--mobile card" aria-label="Course price and actions">
              <div className="price-box__amount-row">
                <span className="price-box__price">{formatNaira(course.priceNaira)}</span>
                {course.weeklyPlanNaira && course.weeklyPlanParts && (
                  <span className="price-box__plan">
                    or {formatNaira(course.weeklyPlanNaira)} a week ({course.weeklyPlanParts} parts)
                  </span>
                )}
              </div>

              <div className="price-box__actions">
                <button
                  type="button"
                  className="btn btn--primary price-box__primary"
                  onClick={handlePrimaryAction}
                >
                  {enrolled ? 'Continue course' : 'Join course'}
                </button>

                {firstFreeLesson && (
                  <button
                    type="button"
                    className="btn btn--secondary"
                    onClick={(e) => handleOpenPreview(firstFreeLesson, e.currentTarget)}
                  >
                    Try a free lesson
                  </button>
                )}

                <button
                  type="button"
                  className="btn btn--outline"
                  onClick={handleShare}
                >
                  Share
                </button>
              </div>
            </aside>

            {/* 6. What you will be able to do */}
            <section className="course-section" aria-labelledby="outcomes-heading">
              <h2 id="outcomes-heading">What you will be able to do</h2>
              <ul className="outcomes-list">
                {course.outcomes.map((outcome) => (
                  <li key={outcome} className="outcomes-list__item">
                    <svg
                      className="outcomes-list__icon"
                      width="20"
                      height="20"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M8.2 14.2L4 10l1.4-1.4 2.8 2.8 6.4-6.4L16 6.4l-7.8 7.8z" />
                    </svg>
                    <span>{outcome}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* 7. Curriculum with free lesson marked */}
            <section className="course-section" aria-labelledby="curriculum-heading">
              <h2 id="curriculum-heading">Curriculum</h2>
              <div className="curriculum-list">
                {course.curriculum.map((section) => {
                  const isOpen = Boolean(openSections[section.id]);
                  const panelId = `panel-${section.id}`;
                  return (
                    <div key={section.id} className="accordion-item">
                      <h3 className="accordion-item__heading">
                        <button
                          type="button"
                          className="accordion-trigger"
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() => toggleSection(section.id)}
                        >
                          <span className="accordion-trigger__title">{section.title}</span>
                          <span className="accordion-trigger__state">
                            {isOpen ? 'Open' : 'Closed'}
                          </span>
                        </button>
                      </h3>

                      {isOpen && (
                        <ul id={panelId} className="lesson-list">
                          {section.lessons.map((lesson) => (
                            <li key={lesson.id} className="lesson-row">
                              <div className="lesson-row__main">
                                <div className="lesson-row__title-wrap">
                                  <span className="lesson-row__title">{lesson.title}</span>
                                  {lesson.isFreePreview && (
                                    <span className="badge badge--accent">Free lesson</span>
                                  )}
                                </div>
                                <p className="lesson-row__meta">
                                  {lesson.durationMinutes} min · {lesson.sizeMb} MB
                                </p>
                              </div>

                              {lesson.isFreePreview && (
                                <button
                                  type="button"
                                  className="btn btn--secondary btn--small"
                                  onClick={(e) => handleOpenPreview(lesson, e.currentTarget)}
                                >
                                  Try free
                                </button>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 8. Project and certificate (the Path) */}
            <section className="course-section" aria-labelledby="path-heading">
              <h2 id="path-heading">Project and certificate</h2>
              <p className="section-intro">
                Every SkillSync course follows one clear path from watching to proof.
              </p>
              <PathDiagram steps={pathSteps} />
            </section>

            {/* 9. Instructor bio */}
            <section className="course-section" aria-labelledby="instructor-heading">
              <h2 id="instructor-heading">Your instructor</h2>
              <InstructorCard instructor={instructor} showBio />
            </section>

            {/* 10. Questions about payment and refunds */}
            <section className="course-section" aria-labelledby="faq-heading">
              <h2 id="faq-heading">Questions about payment and refunds</h2>
              <dl className="faq-list">
                {course.faqs.map((faq) => (
                  <div key={faq.question} className="faq-item card">
                    <dt className="faq-item__question">{faq.question}</dt>
                    <dd className="faq-item__answer">{faq.answer}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>

          {/* Desktop sticky right price box */}
          <aside className="course-sidebar" aria-label="Course price and enrolment">
            <div className="price-box price-box--desktop card">
              <div className="price-box__amount-row">
                <span className="price-box__price">{formatNaira(course.priceNaira)}</span>
                {course.weeklyPlanNaira && course.weeklyPlanParts && (
                  <span className="price-box__plan">
                    or from {formatNaira(course.weeklyPlanNaira)} a week ({course.weeklyPlanParts} parts)
                  </span>
                )}
              </div>

              <p className="price-box__summary">
                {course.totalLessons} lessons · {course.totalDurationText} · {course.totalSizeMb} MB
              </p>

              <div className="price-box__actions">
                <button
                  type="button"
                  className="btn btn--primary price-box__primary"
                  onClick={handlePrimaryAction}
                >
                  {enrolled ? 'Continue course' : 'Join course'}
                </button>

                {firstFreeLesson && (
                  <button
                    type="button"
                    className="btn btn--secondary"
                    onClick={(e) => handleOpenPreview(firstFreeLesson, e.currentTarget)}
                  >
                    Try a free lesson
                  </button>
                )}

                <button
                  type="button"
                  className="btn btn--outline"
                  onClick={handleShare}
                >
                  Share course
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Phone bottom bar (price + main action) */}
      <div className="mobile-bottom-bar" aria-label="Course quick join">
        <div className="mobile-bottom-bar__inner">
          <div className="mobile-bottom-bar__price">
            <span className="mobile-bottom-bar__amount">{formatNaira(course.priceNaira)}</span>
            {course.weeklyPlanNaira && (
              <span className="mobile-bottom-bar__plan">
                or {formatNaira(course.weeklyPlanNaira)}/wk
              </span>
            )}
          </div>
          <button
            type="button"
            className="btn btn--primary mobile-bottom-bar__btn"
            onClick={handlePrimaryAction}
          >
            {enrolled ? 'Continue course' : 'Join course'}
          </button>
        </div>
      </div>

      {/* Native dialog for Free lesson preview */}
      <dialog
        ref={dialogRef}
        className="preview-dialog"
        aria-labelledby="preview-dialog-title"
        onClose={() => setPreviewLesson(null)}
      >
        {previewLesson && (
          <div className="preview-dialog__content">
            <div className="preview-dialog__header">
              <span className="badge badge--accent">Free lesson</span>
              <button
                type="button"
                className="btn btn--outline btn--small"
                onClick={() => setPreviewLesson(null)}
              >
                Close
              </button>
            </div>
            <h2 id="preview-dialog-title">{previewLesson.title}</h2>
            <p className="preview-dialog__meta">
              {previewLesson.durationMinutes} min · {previewLesson.sizeMb} MB · Captions included
            </p>
            <div className="preview-dialog__video">
              <p className="preview-dialog__video-label">
                Free lesson preview ({previewLesson.sizeMb} MB)
              </p>
              <p className="preview-dialog__summary">{previewLesson.summary}</p>
            </div>
            <div className="preview-dialog__footer">
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  setPreviewLesson(null);
                  handlePrimaryAction();
                }}
              >
                {enrolled ? 'Continue course' : 'Join full course'}
              </button>
            </div>
          </div>
        )}
      </dialog>

      {/* Polite toast notification */}
      {toastMessage && (
        <div className="toast" role="status" aria-live="polite">
          <span>{toastMessage}</span>
          <button
            type="button"
            className="btn btn--text btn--small"
            style={{ color: '#ffffff' }}
            onClick={() => setToastMessage(null)}
          >
            Dismiss
          </button>
        </div>
      )}
    </Layout>
  );
}
