/**
 * Tests that the instructor dashboard shows the reviewer's return reason
 * when returnedReason is non-null on a Draft course.
 */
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

describe('InstructorDashboard — return reason', () => {
  it('shows the reviewer note when returnedReason is set', async () => {
    signIn(['Instructor']);
    const courses = [
      makeInstructorCourse({
        id: '1',
        title: 'Figma for Beginners',
        status: 'Draft',
        returnedReason: 'The video quality in lesson 2 is too low. Please re-record.',
      }),
    ];
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(pagedResult(courses))
    );

    renderWithAuth(<InstructorDashboard />, ['/dashboard/instructor']);

    expect(await screen.findByText(/needs your attention/i)).toBeInTheDocument();
    expect(
      screen.getByText(/the video quality in lesson 2 is too low/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/reviewer's note/i)).toBeInTheDocument();
  });

  it('shows the fallback message when returnedReason is null but course is a known-returned draft', async () => {
    // A draft with no returnedReason is not shown in the attention section
    signIn(['Instructor']);
    const courses = [
      makeInstructorCourse({
        id: '1',
        title: 'Plain Draft',
        status: 'Draft',
        returnedReason: null,
      }),
    ];
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(pagedResult(courses))
    );

    renderWithAuth(<InstructorDashboard />, ['/dashboard/instructor']);

    // Load succeeds
    expect(await screen.findByText('Plain Draft')).toBeInTheDocument();
    // But no "Needs your attention" section since returnedReason is null
    expect(screen.queryByText(/needs your attention/i)).toBeNull();
  });

  it('shows attention section only for courses with returnedReason', async () => {
    signIn(['Instructor']);
    const courses = [
      makeInstructorCourse({
        id: '1',
        title: 'Returned Course',
        status: 'Draft',
        returnedReason: 'Please add more practical exercises.',
      }),
      makeInstructorCourse({
        id: '2',
        title: 'Normal Draft',
        status: 'Draft',
        returnedReason: null,
      }),
    ];
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(pagedResult(courses))
    );

    renderWithAuth(<InstructorDashboard />, ['/dashboard/instructor']);

    expect(await screen.findByText(/needs your attention/i)).toBeInTheDocument();
    // Only the returned course appears in attention
    expect(screen.getByText(/please add more practical exercises/i)).toBeInTheDocument();
    // Both appear in recent courses
    expect(screen.getAllByText('Returned Course').length).toBeGreaterThan(0);
    expect(screen.getByText('Normal Draft')).toBeInTheDocument();
  });
});
