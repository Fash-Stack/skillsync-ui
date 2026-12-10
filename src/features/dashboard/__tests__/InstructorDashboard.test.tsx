import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { InstructorDashboard } from '../InstructorDashboard';
import {
  renderWithAuth,
  resetAuth,
  signIn,
  jsonResponse,
  makeInstructorCourse,
  pagedResult,
} from './dashboardTestUtils';

afterEach(() => {
  resetAuth();
  vi.restoreAllMocks();
});

describe('InstructorDashboard', () => {
  it('shows the access guard for a signed-out user', () => {
    renderWithAuth(<InstructorDashboard />, ['/dashboard/instructor']);
    expect(
      screen.getByRole('heading', { name: /sign in to manage your courses/i })
    ).toBeInTheDocument();
  });

  it('shows the access guard for a user without Instructor role', () => {
    signIn([]);
    renderWithAuth(<InstructorDashboard />, ['/dashboard/instructor']);
    expect(
      screen.getByRole('heading', {
        name: /you don't have access to the instructor area/i,
      })
    ).toBeInTheDocument();
  });

  it('shows the dashboard heading and Create a course CTA', async () => {
    signIn(['Instructor']);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(pagedResult([]))
    );

    renderWithAuth(<InstructorDashboard />, ['/dashboard/instructor']);

    expect(
      await screen.findByRole('heading', { name: /your courses/i })
    ).toBeInTheDocument();
    // There may be more than one "Create a course" link (hero + empty state)
    expect(
      screen.getAllByRole('link', { name: /create a course/i }).length
    ).toBeGreaterThan(0);
  });

  it('shows loading skeletons while fetching', () => {
    signIn(['Instructor']);
    vi.spyOn(globalThis, 'fetch').mockReturnValue(new Promise(() => {}));

    renderWithAuth(<InstructorDashboard />, ['/dashboard/instructor']);

    expect(screen.getByLabelText(/loading course counts/i)).toBeInTheDocument();
  });

  it('shows status count cards when courses load', async () => {
    signIn(['Instructor']);
    const courses = [
      makeInstructorCourse({ id: '1', status: 'Draft' }),
      makeInstructorCourse({ id: '2', status: 'Draft' }),
      makeInstructorCourse({ id: '3', status: 'Published', publishedAtUtc: '2026-01-01T00:00:00Z' }),
    ];
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(pagedResult(courses))
    );

    renderWithAuth(<InstructorDashboard />, ['/dashboard/instructor']);

    // Stat cards render the numeric count with aria-label
    expect(await screen.findByLabelText('2 Draft')).toBeInTheDocument();
    expect(screen.getByLabelText('1 Published')).toBeInTheDocument();
    expect(screen.getByLabelText('0 In review')).toBeInTheDocument();
    expect(screen.getByLabelText('0 Archived')).toBeInTheDocument();
  });

  it('shows the empty state when no courses exist', async () => {
    signIn(['Instructor']);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(pagedResult([]))
    );

    renderWithAuth(<InstructorDashboard />, ['/dashboard/instructor']);

    expect(await screen.findByText(/no courses yet/i)).toBeInTheDocument();
  });

  it('shows an error state with retry button when fetch fails', async () => {
    signIn(['Instructor']);
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network error'));

    renderWithAuth(<InstructorDashboard />, ['/dashboard/instructor']);

    expect(
      await screen.findByRole('button', { name: /try again/i })
    ).toBeInTheDocument();
  });

  it('shows recent courses with their status badges', async () => {
    signIn(['Instructor']);
    const courses = [
      makeInstructorCourse({ id: '1', title: 'Intro to Python', status: 'Published', publishedAtUtc: '2026-03-01T00:00:00Z' }),
      makeInstructorCourse({ id: '2', title: 'Advanced Node.js', status: 'Draft' }),
    ];
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(pagedResult(courses))
    );

    renderWithAuth(<InstructorDashboard />, ['/dashboard/instructor']);

    expect(await screen.findByText('Intro to Python')).toBeInTheDocument();
    expect(screen.getByText('Advanced Node.js')).toBeInTheDocument();
    // Both "Draft" and "Published" appear in stat card labels AND recent-list badges
    expect(screen.getAllByText('Draft').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Published').length).toBeGreaterThan(0);
  });

  it('shows the Needs attention section for returned courses', async () => {
    signIn(['Instructor']);
    // returnedReason being non-null is the definitive signal that a course was returned
    const courses = [
      makeInstructorCourse({
        id: '1',
        title: 'Returned Course',
        status: 'Draft',
        returnedReason: 'Please improve the video quality.',
      }),
    ];
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(pagedResult(courses))
    );

    renderWithAuth(<InstructorDashboard />, ['/dashboard/instructor']);

    expect(
      await screen.findByText(/needs your attention/i)
    ).toBeInTheDocument();
    expect(screen.getAllByText('Returned Course').length).toBeGreaterThan(0);
  });
});
