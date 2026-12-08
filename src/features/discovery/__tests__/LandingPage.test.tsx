import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../../../app/AuthContext';
import { LandingPage } from '../LandingPage';

describe('LandingPage', () => {
  it('renders Direction A hero with Create account CTA, no search bar, and accessible FAQ accordion', () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <LandingPage />
        </MemoryRouter>
      </AuthProvider>
    );

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Learn a real skill. Prove it with your work.',
      })
    ).toBeInTheDocument();

    expect(screen.queryByRole('search')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /find a course/i })).not.toBeInTheDocument();

    const createAccountLinks = screen.getAllByRole('link', { name: 'Create account' });
    expect(createAccountLinks.length).toBeGreaterThanOrEqual(1);
    expect(createAccountLinks[0]).toHaveAttribute('href', '/register');

    expect(screen.getByText(/Example only — not an active course price/i)).toBeInTheDocument();

    const faqTrigger = screen.getByRole('button', {
      name: /How will payment in parts work\?/i,
    });
    expect(faqTrigger).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(faqTrigger);
    expect(faqTrigger).toHaveAttribute('aria-expanded', 'true');
  });
});
