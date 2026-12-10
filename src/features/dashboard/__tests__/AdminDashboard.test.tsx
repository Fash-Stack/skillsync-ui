import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AdminDashboard } from '../AdminDashboard';
import {
  renderWithAuth,
  resetAuth,
  signIn,
  jsonResponse,
  makeCourseListItem,
  pagedResult,
} from './dashboardTestUtils';

afterEach(() => {
  resetAuth();
  vi.restoreAllMocks();
});

describe('AdminDashboard', () => {
  it('shows the access guard for a signed-out user', () => {
    renderWithAuth(<AdminDashboard />, ['/dashboard/admin']);
    expect(
      screen.getByRole('heading', { name: /sign in to review courses/i })
    ).toBeInTheDocument();
  });

  it('shows the access guard for a user without Admin role', () => {
    signIn(['Instructor']);
    renderWithAuth(<AdminDashboard />, ['/dashboard/admin']);
    expect(
      screen.getByRole('heading', {
        name: /you don't have access to the review area/i,
      })
    ).toBeInTheDocument();
  });

  it('shows the dashboard heading and Full review queue CTA', async () => {
    signIn(['Admin']);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(pagedResult([]))
    );

    renderWithAuth(<AdminDashboard />, ['/dashboard/admin']);

    expect(
      await screen.findByRole('heading', { name: /review queue/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /full review queue/i })
    ).toBeInTheDocument();
  });

  it('shows loading skeletons while fetching', () => {
    signIn(['Admin']);
    vi.spyOn(globalThis, 'fetch').mockReturnValue(new Promise(() => {}));

    renderWithAuth(<AdminDashboard />, ['/dashboard/admin']);

    expect(
      screen.getByLabelText(/loading review queue/i)
    ).toBeInTheDocument();
  });

  it('shows the empty state when queue is empty', async () => {
    signIn(['Admin']);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(pagedResult([], 0))
    );

    renderWithAuth(<AdminDashboard />, ['/dashboard/admin']);

    expect(
      await screen.findByText(/no courses waiting for review/i)
    ).toBeInTheDocument();
  });

  it('shows courses in the queue', async () => {
    signIn(['Admin']);
    const courses = [
      makeCourseListItem({
        id: '1',
        title: 'Introduction to Figma',
        status: 'InReview',
        publishedAtUtc: null,
      }),
      makeCourseListItem({
        id: '2',
        title: 'Node.js for Beginners',
        status: 'InReview',
        publishedAtUtc: null,
      }),
    ];
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(pagedResult(courses, 2))
    );

    renderWithAuth(<AdminDashboard />, ['/dashboard/admin']);

    expect(
      await screen.findByText('Introduction to Figma')
    ).toBeInTheDocument();
    expect(screen.getByText('Node.js for Beginners')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /review/i }).length).toBeGreaterThan(0);
  });

  it('shows an error state with retry button when fetch fails', async () => {
    signIn(['Admin']);
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network error'));

    renderWithAuth(<AdminDashboard />, ['/dashboard/admin']);

    expect(
      await screen.findByRole('button', { name: /try again/i })
    ).toBeInTheDocument();
  });

  it('shows a count of courses waiting', async () => {
    signIn(['Admin']);
    const courses = [
      makeCourseListItem({ id: '1', status: 'InReview', publishedAtUtc: null }),
    ];
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(pagedResult(courses, 1))
    );

    renderWithAuth(<AdminDashboard />, ['/dashboard/admin']);

    expect(await screen.findByText('1 course')).toBeInTheDocument();
  });
});
