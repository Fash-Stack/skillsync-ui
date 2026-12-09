import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AdminGuard } from '../AdminGuard';
import {
  renderWithAuth,
  resetAuth,
  signIn,
} from '../../instructor/__tests__/instructorTestUtils';

afterEach(resetAuth);

describe('AdminGuard', () => {
  it('asks signed-out visitors to log in and preserves the return path', () => {
    renderWithAuth(
      <AdminGuard>
        <div>Protected admin content</div>
      </AdminGuard>,
      ['/admin/reviews?page=2']
    );

    expect(
      screen.getByRole('heading', { name: 'Sign in to review courses' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute(
      'href',
      '/login?returnTo=%2Fadmin%2Freviews%3Fpage%3D2'
    );
    expect(
      screen.queryByText('Protected admin content')
    ).not.toBeInTheDocument();
  });

  it('blocks signed-in accounts without the Admin role', () => {
    signIn(['Instructor']);

    renderWithAuth(
      <AdminGuard>
        <div>Protected admin content</div>
      </AdminGuard>,
      ['/admin/reviews']
    );

    expect(
      screen.getByRole('heading', {
        name: "You don't have access to the review area",
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/does not have the Admin role/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByText('Protected admin content')
    ).not.toBeInTheDocument();
  });

  it('renders the protected content for an admin', () => {
    signIn(['Admin']);

    renderWithAuth(
      <AdminGuard>
        <div>Protected admin content</div>
      </AdminGuard>,
      ['/admin/reviews']
    );

    expect(screen.getByText('Protected admin content')).toBeInTheDocument();
  });
});
