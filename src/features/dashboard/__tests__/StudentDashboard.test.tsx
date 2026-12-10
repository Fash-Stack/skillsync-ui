import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StudentDashboard } from '../StudentDashboard';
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

describe('StudentDashboard', () => {
  it('redirects to login when not authenticated', () => {
    renderWithAuth(<StudentDashboard />, ['/dashboard/student']);
    // Component renders null and fires a navigate; no dashboard heading
    expect(screen.queryByRole('heading', { name: /welcome back/i })).toBeNull();
  });

  it('shows welcome heading and Browse courses button when signed in', async () => {
    signIn([]);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(pagedResult([]))
    );

    renderWithAuth(<StudentDashboard />, ['/dashboard/student']);

    expect(
      await screen.findByRole('heading', { name: /welcome back/i })
    ).toBeInTheDocument();
    // "Browse courses" appears in hero CTA and sidebar nav — both are correct
    expect(
      screen.getAllByRole('link', { name: /browse courses/i }).length
    ).toBeGreaterThan(0);
  });

  it('shows a loading skeleton while courses fetch', async () => {
    signIn([]);
    // Never resolves so skeleton persists
    vi.spyOn(globalThis, 'fetch').mockReturnValue(new Promise(() => {}));

    renderWithAuth(<StudentDashboard />, ['/dashboard/student']);

    // The skeleton region has aria-label "Loading courses"
    expect(
      await screen.findByLabelText(/loading courses/i)
    ).toBeInTheDocument();
  });

  it('shows a course strip when courses load successfully', async () => {
    signIn([]);
    const course = makeCourseListItem({ title: 'React Fundamentals' });
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(pagedResult([course]))
    );

    renderWithAuth(<StudentDashboard />, ['/dashboard/student']);

    expect(await screen.findByText('React Fundamentals')).toBeInTheDocument();
  });

  it('shows an empty state when no courses are published', async () => {
    signIn([]);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(pagedResult([]))
    );

    renderWithAuth(<StudentDashboard />, ['/dashboard/student']);

    expect(
      await screen.findByText(/no published courses right now/i)
    ).toBeInTheDocument();
  });

  it('shows an error state and retry button when the fetch fails', async () => {
    signIn([]);
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network error'));

    renderWithAuth(<StudentDashboard />, ['/dashboard/student']);

    expect(await screen.findByRole('button', { name: /try again/i })).toBeInTheDocument();
  });

  it('shows the My learning coming-soon card', async () => {
    signIn([]);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(pagedResult([]))
    );

    renderWithAuth(<StudentDashboard />, ['/dashboard/student']);

    expect(await screen.findByText(/coming soon/i)).toBeInTheDocument();
    expect(
      screen.getByText(/joining courses, tracking your progress/i)
    ).toBeInTheDocument();
  });
});
