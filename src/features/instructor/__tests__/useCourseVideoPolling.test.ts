import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CourseDetail } from '../instructorApi';
import {
  useCourseVideoPolling,
  VIDEO_POLL_INTERVAL_MS,
  VIDEO_POLL_TIMEOUT_MS,
} from '../useCourseVideoPolling';

function makeCourse(videoStatus: string | null): CourseDetail {
  return {
    id: 'course-1',
    instructorId: 'instructor-user',
    title: 'Phone Repair Basics',
    shortDescription: null,
    level: 'Beginner',
    language: 'English',
    price: 0,
    currency: 'NGN',
    status: 'Draft',
    createdAtUtc: '2026-12-01T10:00:00Z',
    publishedAtUtc: null,
    returnedReason: null,
    sections: [
      {
        id: 'section-1',
        title: 'Getting started',
        position: 1,
        lessons: [
          {
            id: 'lesson-1',
            title: 'Intro video',
            type: 'Video',
            contentLink: 'https://example.com/video',
            durationMinutes: 5,
            freePreview: false,
            position: 1,
            videoStatus,
            durationSeconds: null,
            failureReason: videoStatus === 'Failed' ? 'Video processing failed.' : null,
          },
        ],
      },
    ],
  };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useCourseVideoPolling', () => {
  it('reloads every 5 seconds while a video is Uploading, then stops when Ready', () => {
    const onReload = vi.fn();
    const uploading = makeCourse('Uploading');

    const { rerender } = renderHook(
      ({ course }) => useCourseVideoPolling(course, onReload),
      { initialProps: { course: uploading } }
    );

    act(() => {
      vi.advanceTimersByTime(VIDEO_POLL_INTERVAL_MS);
    });
    expect(onReload).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(VIDEO_POLL_INTERVAL_MS);
    });
    expect(onReload).toHaveBeenCalledTimes(2);

    rerender({ course: makeCourse('Ready') });
    act(() => {
      vi.advanceTimersByTime(VIDEO_POLL_INTERVAL_MS * 3);
    });
    expect(onReload).toHaveBeenCalledTimes(2);
  });

  it('stops polling when the video is Failed', () => {
    const onReload = vi.fn();
    const failed = makeCourse('Failed');

    const { rerender } = renderHook(
      ({ course }) => useCourseVideoPolling(course, onReload),
      { initialProps: { course: makeCourse('Processing') } }
    );

    act(() => {
      vi.advanceTimersByTime(VIDEO_POLL_INTERVAL_MS);
    });
    expect(onReload).toHaveBeenCalledTimes(1);

    rerender({ course: failed });
    act(() => {
      vi.advanceTimersByTime(VIDEO_POLL_INTERVAL_MS * 3);
    });
    expect(onReload).toHaveBeenCalledTimes(1);
  });

  it('does not poll when no video is uploading or processing', () => {
    const onReload = vi.fn();

    renderHook(() => useCourseVideoPolling(makeCourse('Ready'), onReload));

    act(() => {
      vi.advanceTimersByTime(VIDEO_POLL_INTERVAL_MS * 5);
    });
    expect(onReload).not.toHaveBeenCalled();
  });

  it('sets timedOut after 30 minutes and stops polling', () => {
    const onReload = vi.fn();

    const { result } = renderHook(() =>
      useCourseVideoPolling(makeCourse('Processing'), onReload)
    );

    act(() => {
      vi.advanceTimersByTime(VIDEO_POLL_TIMEOUT_MS);
    });

    expect(result.current.timedOut).toBe(true);
    const callsAtTimeout = onReload.mock.calls.length;
    expect(callsAtTimeout).toBeGreaterThan(0);

    act(() => {
      vi.advanceTimersByTime(VIDEO_POLL_INTERVAL_MS * 3);
    });
    expect(onReload).toHaveBeenCalledTimes(callsAtTimeout);
  });
});
