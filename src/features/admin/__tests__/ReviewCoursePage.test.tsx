import { fireEvent, screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CourseDetail } from '../../instructor/instructorApi';
import { ReviewCoursePage } from '../ReviewCoursePage';
import {
  jsonResponse,
  renderWithAuth,
  resetAuth,
  signIn,
} from '../../instructor/__tests__/instructorTestUtils';

function makeCourse(overrides: Partial<CourseDetail> = {}): CourseDetail {
  return {
    id: 'course-1',
    instructorId: 'instructor-user',
    title: 'Phone Repair Basics',
    shortDescription: 'Fix common phone faults with confidence.',
    level: 'Beginner',
    language: 'English',
    price: 250000,
    currency: 'NGN',
    status: 'InReview',
    createdAtUtc: '2026-12-01T10:00:00Z',
    publishedAtUtc: null,
    sections: [
      {
        id: 'section-1',
        title: 'Getting started',
        position: 1,
        lessons: [
          {
            id: 'lesson-1',
            title: 'Tools you need',
            type: 'Video',
            contentLink: 'https://example.com/tools',
            durationMinutes: 10,
            freePreview: true,
            position: 1,
            videoStatus: 'Ready',
            durationSeconds: 90,
            failureReason: null,
          },
        ],
      },
    ],
    returnedReason: null,
    ...overrides,
  };
}

function renderReview(courseId = 'course-1') {
  signIn(['Admin']);
  return renderWithAuth(
    <Routes>
      <Route
        path="/admin/reviews/:courseId"
        element={<ReviewCoursePage />}
      />
      <Route path="/admin/reviews" element={<div>Queue route</div>} />
    </Routes>,
    [`/admin/reviews/${courseId}`]
  );
}

function mockFetch(
  handler: (
    url: string,
    method: string,
    init?: RequestInit
  ) => Response | Promise<Response>
) {
  const fetchMock = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit) =>
      handler(String(input), init?.method ?? 'GET', init)
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  resetAuth();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('ReviewCoursePage', () => {
  it('shows the whole course and the review actions for an in-review course', async () => {
    mockFetch((url, method) => {
      expect(url).toBe('/courses/course-1');
      expect(method).toBe('GET');
      return jsonResponse(makeCourse());
    });

    renderReview();

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Phone Repair Basics',
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText('Fix common phone faults with confidence.')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Getting started' })
    ).toBeInTheDocument();
    expect(screen.getByText('Tools you need')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Approve and publish' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Return to instructor' })
    ).toBeInTheDocument();
  });

  it('confirms before approving and posts to the approve endpoint', async () => {
    const fetchMock = mockFetch((url, method) => {
      if (url === '/courses/course-1' && method === 'GET') {
        return jsonResponse(makeCourse());
      }
      if (url === '/courses/course-1/approve' && method === 'POST') {
        return new Response(null, { status: 204 });
      }
      throw new Error(`Unexpected request: ${method} ${url}`);
    });

    renderReview();

    fireEvent.click(
      await screen.findByRole('button', { name: 'Approve and publish' })
    );

    expect(
      await screen.findByRole('heading', {
        name: 'Approve and publish this course?',
      })
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Yes, approve and publish' })
    );

    expect(await screen.findByText('Queue route')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      '/courses/course-1/approve',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('requires a return reason and posts it to the return endpoint', async () => {
    const fetchMock = mockFetch((url, method, init) => {
      if (url === '/courses/course-1' && method === 'GET') {
        return jsonResponse(makeCourse());
      }
      if (url === '/courses/course-1/return' && method === 'POST') {
        const body = JSON.parse((init?.body as string) ?? '{}');
        expect(body.reason).toBe('Please add a final quiz.');
        return new Response(null, { status: 204 });
      }
      throw new Error(`Unexpected request: ${method} ${url}`);
    });

    renderReview();

    fireEvent.click(
      await screen.findByRole('button', { name: 'Return to instructor' })
    );

    const reasonInput = await screen.findByLabelText('Reason for return');

    fireEvent.click(screen.getByRole('button', { name: 'Return course' }));
    expect(
      await screen.findByText('Enter a reason before returning the course.')
    ).toBeInTheDocument();

    fireEvent.change(reasonInput, {
      target: { value: 'Please add a final quiz.' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Return course' }));

    expect(await screen.findByText('Queue route')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      '/courses/course-1/return',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('shows the server message when the action is refused', async () => {
    mockFetch((url, method) => {
      if (url === '/courses/course-1' && method === 'GET') {
        return jsonResponse(makeCourse());
      }
      if (url === '/courses/course-1/approve' && method === 'POST') {
        return jsonResponse(
          {
            title: 'Catalogue.CourseNotInReview',
            detail: 'Only courses in review can be approved or returned.',
          },
          409
        );
      }
      throw new Error(`Unexpected request: ${method} ${url}`);
    });

    renderReview();

    fireEvent.click(
      await screen.findByRole('button', { name: 'Approve and publish' })
    );
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Yes, approve and publish',
      })
    );

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('The server refused this change');
    expect(alert).toHaveTextContent(
      'Only courses in review can be approved or returned.'
    );
  });
});
