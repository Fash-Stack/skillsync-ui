import { useEffect, useRef, useState } from 'react';
import type { CourseDetail } from './instructorApi';

export const VIDEO_POLL_INTERVAL_MS = 5_000;
export const VIDEO_POLL_TIMEOUT_MS = 30 * 60 * 1_000;

const VIDEO_TYPE = 'Video';

function hasPendingVideo(course: CourseDetail): boolean {
  return course.sections.some((section) =>
    section.lessons.some(
      (lesson) =>
        lesson.type === VIDEO_TYPE &&
        (lesson.videoStatus === 'Uploading' ||
          lesson.videoStatus === 'Processing')
    )
  );
}

/**
 * Reloads the course every 5 seconds while any video lesson is Uploading or
 * Processing, stopping on Ready/Failed/None and after ~30 minutes.
 */
export function useCourseVideoPolling(
  course: CourseDetail,
  onReload: () => void | Promise<void>
): { timedOut: boolean } {
  const [timedOut, setTimedOut] = useState(false);
  const startedAtRef = useRef<number | null>(null);
  const onReloadRef = useRef(onReload);

  useEffect(() => {
    onReloadRef.current = onReload;
  }, [onReload]);

  const pending = hasPendingVideo(course);

  useEffect(() => {
    if (!pending) {
      startedAtRef.current = null;
      // oxlint-disable-next-line react/set-state-in-effect -- reset the timeout for a new upload cycle
      setTimedOut(false);
      return;
    }

    if (startedAtRef.current === null) {
      startedAtRef.current = Date.now();
    }

    const intervalId = window.setInterval(() => {
      const startedAt = startedAtRef.current ?? Date.now();

      if (Date.now() - startedAt >= VIDEO_POLL_TIMEOUT_MS) {
        setTimedOut(true);
        window.clearInterval(intervalId);
        return;
      }

      void onReloadRef.current();
    }, VIDEO_POLL_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, [pending]);

  return { timedOut };
}
