import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatCoursePrice } from '../../catalogue/catalogueFormat';
import { InstructorCoursesPage } from '../InstructorCoursesPage';
import {
  jsonResponse,
  renderWithAuth,
  resetAuth,
  signIn,
} from './instructorTestUtils';

function makeCourse(overrides: Record<string, unknown> = {}) {
  return {
    id: 'course-1',
    instructorId: 'instructor-user',
    title: 'Phone Repair Basics',
    shortDescription: 'Fix common phone faults with confidence.',
    level: 'Beginner',
    language: 'English',
    price: 250000,
    currency: 'NGN',
    status: 'Draft',
    publishedAtUtc: null,
    ...overrides,
  };
}

function renderPage(initialEntry = '/instructor/courses') {
  signIn();
  return renderWithAuth(<InstructorCoursesPage />, [initialEntry]);
}

afterEach(() => {
  resetAuth();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('InstructorCoursesPage', () => {
  it('renders the instructor course list with status and management links', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      expect(String(input)).toBe('/courses/mine?page=1&pageSize=10');
      return jsonResponse({
        items: [makeCourse()],
        page: 1,
        pageSize: 10,
        totalCount: 1,
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    renderPage();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'My courses' })
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: 'Phone Repair Basics',
      })
    ).toBeInTheDocument();
    expect(screen.getByText('Draft')).toBeInTheDocument();
    expect(screen.getByText('1 course')).toBeInTheDocument();
    expect(
      screen.getByText(formatCoursePrice(250000, 'NGN'))
    ).toBeInTheDocument();
    expect(screen.getByText('Beginner')).toBeInTheDocument();
    expect(screen.getByText('English')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open course' })).toHaveAttribute(
      'href',
      '/instructor/courses/course-1'
    );
  });

  it('shows the empty state with a create link', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({ items: [], page: 1, pageSize: 10, totalCount: 0 })
      )
    );

    renderPage();

    expect(
      await screen.findByRole('heading', { name: 'You have no courses yet' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Create your first course' })
    ).toHaveAttribute('href', '/instructor/courses/new');
  });

  it('shows the server detail when the request is refused', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse(
          {
            title: 'Catalogue.InstructorForbidden',
            detail: 'Instructor access is required.',
          },
          403
        )
      )
    );

    renderPage();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('You do not have access');
    expect(alert).toHaveTextContent('Instructor access is required.');
  });
});
