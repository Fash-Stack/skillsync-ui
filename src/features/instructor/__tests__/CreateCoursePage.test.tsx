import { fireEvent, screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CreateCoursePage } from '../CreateCoursePage';
import {
  jsonResponse,
  renderWithAuth,
  resetAuth,
  signIn,
} from './instructorTestUtils';

afterEach(() => {
  resetAuth();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('CreateCoursePage', () => {
  it('creates a draft with major-unit price converted to minor units', async () => {
    const accessToken = signIn();
    const fetchMock = vi.fn(async () =>
      jsonResponse({ courseId: 'new-course' })
    );
    vi.stubGlobal('fetch', fetchMock);

    renderWithAuth(
      <Routes>
        <Route path="/instructor/courses/new" element={<CreateCoursePage />} />
        <Route path="/instructor/courses/:courseId" element={<div>Workspace route</div>} />
      </Routes>,
      ['/instructor/courses/new']
    );

    expect(
      await screen.findByRole('heading', { name: 'Create a course' })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Course title'), {
      target: { value: 'Phone Repair Basics' },
    });
    fireEvent.change(screen.getByLabelText('Price'), {
      target: { value: '2500' },
    });
    fireEvent.change(screen.getByLabelText('Level'), {
      target: { value: 'Beginner' },
    });

    fireEvent.click(
      screen.getByRole('button', { name: 'Create draft course' })
    );

    expect(await screen.findByText('Workspace route')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      '/courses',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        }),
        body: JSON.stringify({
          title: 'Phone Repair Basics',
          price: 250000,
          currency: 'NGN',
          level: 'Beginner',
          language: 'English',
        }),
      })
    );
  });
});
