import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatCoursePrice } from '../../catalogue/catalogueFormat';
import { ReviewQueuePage } from '../ReviewQueuePage';
import {
  jsonResponse,
  renderWithAuth,
  resetAuth,
  signIn,
} from '../../instructor/__tests__/instructorTestUtils';

function makeReviewCourse(overrides: Record<string, unknown> = {}) {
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
    publishedAtUtc: null,
    ...overrides,
  };
}

function renderPage(initialEntry = '/admin/reviews') {
  signIn(['Admin']);
  return renderWithAuth(<ReviewQueuePage />, [initialEntry]);
}

afterEach(() => {
  resetAuth();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('ReviewQueuePage', () => {
  it('renders courses waiting for review from GET /courses/review', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      expect(String(input)).toBe('/courses/review?page=1&pageSize=10');
      return jsonResponse({
        items: [makeReviewCourse()],
        page: 1,
        pageSize: 10,
        totalCount: 1,
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    renderPage();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Review queue' })
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: 'Phone Repair Basics',
      })
    ).toBeInTheDocument();
    expect(screen.getByText('In review')).toBeInTheDocument();
    expect(screen.getByText('1 course waiting for review')).toBeInTheDocument();
    expect(
      screen.getByText(formatCoursePrice(250000, 'NGN'))
    ).toBeInTheDocument();
    expect(screen.getByText('Beginner')).toBeInTheDocument();
    expect(screen.getByText('English')).toBeInTheDocument();
  });

  it('shows the empty queue state', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({ items: [], page: 1, pageSize: 10, totalCount: 0 })
      )
    );

    renderPage();

    expect(
      await screen.findByRole('heading', {
        name: 'No courses waiting for review',
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/when instructors submit courses for review/i)
    ).toBeInTheDocument();
  });

  it('shows the server detail when the review list request is refused', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse(
          {
            title: 'RequireAdminRole',
            detail: 'Administrator access is required.',
          },
          403
        )
      )
    );

    renderPage();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('You do not have access');
    expect(alert).toHaveTextContent('Administrator access is required.');
  });
});
