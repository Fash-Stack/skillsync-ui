import { fireEvent, screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CourseDetail } from '../instructorApi';
import { InstructorCourseWorkspacePage } from '../InstructorCourseWorkspacePage';
import {
  jsonResponse,
  renderWithAuth,
  resetAuth,
  signIn,
} from './instructorTestUtils';

function makeCourse(overrides: Partial<CourseDetail> = {}): CourseDetail {
  return {
    id: 'course-1',
    instructorId: 'instructor-user',
    title: 'Phone Repair Basics',
    shortDescription: null,
    level: 'Beginner',
    language: 'English',
    price: 250000,
    currency: 'NGN',
    status: 'Draft',
    createdAtUtc: '2026-12-01T10:00:00Z',
    publishedAtUtc: null,
    sections: [],
    returnedReason: null,
    ...overrides,
  };
}

function makeSection(
  id: string,
  title: string,
  position: number
): CourseDetail['sections'][number] {
  return { id, title, position, lessons: [] };
}

function renderWorkspace(courseId = 'course-1') {
  signIn();
  return renderWithAuth(
    <Routes>
      <Route
        path="/instructor/courses/:courseId"
        element={<InstructorCourseWorkspacePage />}
      />
      <Route path="/instructor/courses" element={<div>Courses route</div>} />
    </Routes>,
    [`/instructor/courses/${courseId}`]
  );
}

function mockFetch(
  handler: (url: string, method: string) => Response | Promise<Response>
) {
  const fetchMock = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit) =>
      handler(String(input), init?.method ?? 'GET')
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  resetAuth();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('InstructorCourseWorkspacePage', () => {
  it('shows the publish checklist and blocks submit for an incomplete draft', async () => {
    mockFetch((url, method) => {
      expect(url).toBe('/courses/course-1');
      expect(method).toBe('GET');
      return jsonResponse(makeCourse());
    });

    renderWorkspace();

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Phone Repair Basics',
      })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit for review' })).toBeDisabled();
    expect(
      screen.getByText('Add a short description in the course details above.')
    ).toBeInTheDocument();
    expect(screen.getByText('Add a section below.')).toBeInTheDocument();
    expect(
      screen.getByText('No sections yet. Add the first section below.')
    ).toBeInTheDocument();
  });

  it('submits a complete draft and shows the success message', async () => {
    const course = makeCourse({
      shortDescription: 'Fix common phone faults with confidence.',
      sections: [
        {
          id: 'section-1',
          title: 'Getting started',
          position: 1,
          lessons: [
            {
              id: 'lesson-1',
              title: 'Tools you need',
              type: 'Article',
              contentLink: 'https://example.com/tools',
              durationMinutes: 10,
              freePreview: true,
              position: 1,
              videoStatus: null,
              durationSeconds: null,
              failureReason: null,
            },
          ],
        },
      ],
    });

    const fetchMock = mockFetch((url, method) => {
      if (url === '/courses/course-1' && method === 'GET') {
        return jsonResponse(course);
      }
      if (url === '/courses/course-1/submit' && method === 'POST') {
        return new Response(null, { status: 204 });
      }
      throw new Error(`Unexpected request: ${method} ${url}`);
    });

    renderWorkspace();

    const submit = await screen.findByRole('button', {
      name: 'Submit for review',
    });
    expect(submit).toBeEnabled();

    fireEvent.click(submit);

    expect(
      await screen.findByText(/Course submitted for review/)
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      '/courses/course-1/submit',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('shows the server message when a section move is refused', async () => {
    const course = makeCourse({
      sections: [
        makeSection('section-1', 'Getting started', 1),
        makeSection('section-2', 'Diagnostics', 2),
      ],
    });

    const fetchMock = mockFetch((url, method) => {
      if (url === '/courses/course-1' && method === 'GET') {
        return jsonResponse(course);
      }
      if (
        url === '/courses/course-1/sections/section-1/position' &&
        method === 'PUT'
      ) {
        return jsonResponse(
          {
            title: 'Catalogue.CourseChanged',
            detail: 'This course changed. Reload it and try again.',
          },
          409
        );
      }
      throw new Error(`Unexpected request: ${method} ${url}`);
    });

    renderWorkspace();

    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Move section Getting started down',
      })
    );

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('The server refused this change');
    expect(alert).toHaveTextContent(
      'This course changed. Reload it and try again.'
    );
    expect(fetchMock).toHaveBeenCalledWith(
      '/courses/course-1/sections/section-1/position',
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ newPosition: 2 }),
      })
    );
  });

  it('confirms a draft deletion and returns to the course list', async () => {
    const fetchMock = mockFetch((url, method) => {
      if (url === '/courses/course-1' && method === 'GET') {
        return jsonResponse(makeCourse());
      }
      if (url === '/courses/course-1' && method === 'DELETE') {
        return new Response(null, { status: 204 });
      }
      throw new Error(`Unexpected request: ${method} ${url}`);
    });

    renderWorkspace();

    fireEvent.click(
      await screen.findByRole('button', { name: 'Delete draft' })
    );

    expect(
      screen.getByRole('heading', { name: 'Delete this draft course?' })
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Yes, delete course' })
    );

    expect(await screen.findByText('Courses route')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      '/courses/course-1',
      expect.objectContaining({ method: 'DELETE' })
    );
  });
});
