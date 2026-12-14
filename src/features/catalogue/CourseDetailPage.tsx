import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import MuxPlayer from '@mux/mux-player-react/lazy';
import { PublicLayout } from '../../app/PublicLayout';
import { ApiError } from '../../shared/api/apiClient';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { Alert } from '../../ui/Alert';
import { Badge } from '../../ui/Badge';
import { Button, LinkButton } from '../../ui/Button';
import {
  getFreePreviewPlayLink,
  getPublishedCourse,
  type FreePreviewPlayLink,
} from './catalogueApi';
import { formatCoursePrice } from './catalogueFormat';
import './CourseDetailPage.css';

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
    if (error.status === 404) {
      return { title: 'Course not found', message: 'This course is no longer available.' };
    }
    if (error.status !== null && error.status >= 500) {
      return { title: 'Something went wrong', message: 'Something went wrong on our side. Please try again.' };
    }
    return {
      title: 'Could not load course',
      message: error.detail || 'Could not complete your request. Please try again.',
    };
  }
  return { title: 'Could not load course', message: 'Something went wrong. Please try again.' };
}

export function CourseDetailPage() {
  const { courseId = '' } = useParams<{ courseId: string }>();
  const isOnline = useOnlineStatus();
  const [course, setCourse] = useState<Awaited<ReturnType<typeof getPublishedCourse>> | null>(null);
  const [status, setStatus] = useState<LoadStatus>(courseId ? 'loading' : 'error');
  const [error, setError] = useState<unknown>(courseId ? null : new Error('Missing course id'));
  const [reloadKey, setReloadKey] = useState(0);
  const [playingLessonId, setPlayingLessonId] = useState<string | null>(null);
  const [playUrl, setPlayUrl] = useState<string | null>(null);
  const [playLoading, setPlayLoading] = useState(false);
  const [playError, setPlayError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    if (!courseId || !isOnline) return;
    let cancelled = false;
    const load = async () => {
      setStatus('loading');
      setError(null);
      try {
        const result = await getPublishedCourse(courseId);
        if (cancelled) return;
        setCourse(result);
        setStatus('success');
      } catch (cause: unknown) {
        if (cancelled) return;
        setCourse(null);
        setError(cause);
        setStatus('error');
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [courseId, isOnline, reloadKey]);

  useEffect(() => {
    if (status === 'success') headingRef.current?.focus();
  }, [status]);

  const handleWatchPreview = async (lessonId: string) => {
    if (!courseId) return;
    setPlayingLessonId(lessonId);
    setPlayLoading(true);
    setPlayError(null);
    setPlayUrl(null);
    try {
      const link: FreePreviewPlayLink = await getFreePreviewPlayLink(courseId, lessonId);
      setPlayUrl(link.playUrl);
    } catch (cause: unknown) {
      const msg =
        cause instanceof ApiError && cause.code === 'Catalogue.VideoNotReady'
          ? 'Preview video is not ready yet.'
          : cause instanceof ApiError
            ? cause.detail || cause.message
            : 'Could not load the preview.';
      setPlayError(msg);
    } finally {
      setPlayLoading(false);
    }
  };

  if (!isOnline) {
    return (
      <PublicLayout>
        <section className="catalogue-state" role="alert">
          <h1>You are offline</h1>
          <p>Reconnect to view this course.</p>
        </section>
      </PublicLayout>
    );
  }

  if (status === 'loading') {
    return (
      <PublicLayout>
        <div className="container" role="status" aria-live="polite">
          Loading course…
        </div>
      </PublicLayout>
    );
  }

  if (status === 'error' || !course) {
    const copy = describeError(error);
    return (
      <PublicLayout>
        <div className="container catalogue-state">
          <Alert tone="error" title={copy.title}>{copy.message}</Alert>
          <div className="catalogue-state__actions">
            <Button onClick={() => setReloadKey((k) => k + 1)}>Try again</Button>
            <LinkButton to="/courses" variant="outline">Back to courses</LinkButton>
          </div>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <section className="course-detail">
        <div className="container">
          <Link to="/courses" className="instructor-back">Back to courses</Link>
          <h1 ref={headingRef} tabIndex={-1} className="course-detail__title">
            {course.title}
          </h1>
          <p className="course-detail__meta">
            <span>{course.level}</span>
            <span>{course.language}</span>
            <span>{formatCoursePrice(course.price, course.currency)}</span>
          </p>
          {course.shortDescription && (
            <p className="course-detail__desc">{course.shortDescription}</p>
          )}

          {course.sections.map((section) => (
            <div key={section.id} className="course-detail__section">
              <h2 className="course-detail__section-title">{section.title}</h2>
              <ul className="course-detail__lessons">
                {section.lessons.map((lesson) => (
                  <li key={lesson.id} className="course-detail__lesson">
                    <div className="course-detail__lesson-main">
                      <span className="course-detail__lesson-title">{lesson.title}</span>
                      <span className="course-detail__lesson-meta">
                        {lesson.type} · {lesson.durationMinutes} min
                      </span>
                      {lesson.freePreview && (
                        <Badge tone="teal">Free preview</Badge>
                      )}
                    </div>
                    {lesson.type === 'Video' && lesson.freePreview && (
                      <div className="course-detail__preview">
                        {playingLessonId === lesson.id ? (
                          <>
                            {playLoading && <p>Loading preview…</p>}
                            {playError && <Alert tone="error" title="Preview unavailable">{playError}</Alert>}
                            {playUrl && (
                              <MuxPlayer
                                className="course-detail__video"
                                src={playUrl}
                                streamType="on-demand"
                                metadata={{
                                  video_id: lesson.id,
                                  video_title: lesson.title,
                                }}
                                autoPlay
                              />
                            )}
                          </>
                        ) : (
                          <Button
                            variant="outline"
                            size="small"
                            onClick={() => void handleWatchPreview(lesson.id)}
                          >
                            Watch preview
                          </Button>
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {course.sections.length === 0 && (
            <p className="course-detail__empty">No lessons yet.</p>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}