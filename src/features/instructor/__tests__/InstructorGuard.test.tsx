import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { InstructorGuard } from '../InstructorGuard';
import { renderWithAuth, resetAuth, signIn } from './instructorTestUtils';

afterEach(resetAuth);

describe('InstructorGuard', () => {
  it('asks signed-out visitors to log in and preserves the return path', () => {
    renderWithAuth(
      <InstructorGuard>
        <div>Protected instructor content</div>
      </InstructorGuard>,
      ['/instructor/courses?page=2']
    );

    expect(
      screen.getByRole('heading', { name: 'Sign in to manage your courses' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute(
      'href',
      '/login?returnTo=%2Finstructor%2Fcourses%3Fpage%3D2'
    );
    expect(
      screen.queryByText('Protected instructor content')
    ).not.toBeInTheDocument();
  });

  it('blocks signed-in accounts without the Instructor role', () => {
    signIn(['Learner']);

    renderWithAuth(
      <InstructorGuard>
        <div>Protected instructor content</div>
      </InstructorGuard>,
      ['/instructor/courses']
    );

    expect(
      screen.getByRole('heading', {
        name: "You don't have access to the instructor area",
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/does not have the Instructor role/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByText('Protected instructor content')
    ).not.toBeInTheDocument();
  });

  it('renders the protected content for an instructor', () => {
    signIn();

    renderWithAuth(
      <InstructorGuard>
        <div>Protected instructor content</div>
      </InstructorGuard>,
      ['/instructor/courses']
    );

    expect(screen.getByText('Protected instructor content')).toBeInTheDocument();
  });
});
