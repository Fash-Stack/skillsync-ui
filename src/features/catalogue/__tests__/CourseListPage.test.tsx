import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../../app/AuthContext';
import { CourseListPage } from '../CourseListPage';
import { formatCoursePrice } from '../catalogueFormat';

function renderPage(initialEntry = '/courses') {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <CourseListPage />
      </MemoryRouter>
    </AuthProvider>
  );
}

function makeCourse(overrides: Record<string, unknown> = {}) {
  return {
    id: '11111111-1111-1111-1111-111111111111',
    instructorId: '22222222-2222-2222-2222-222222222222',
    title: 'Phone Repair Basics',
    shortDescription: 'Fix common phone faults with confidence.',
    level: 'Beginner',
    language: 'English',
    price: 2000000,
    currency: 'NGN',
    status: 'Published',
    publishedAtUtc: '2026-12-01T10:00:00Z',
    ...overrides,
  };
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('CourseListPage', () => {
  it('renders published course cards with price, language, level and links', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      expect(String(input)).toBe('/courses?page=1&pageSize=9');
      return jsonResponse({
        items: [makeCourse()],
        page: 1,
        pageSize: 9,
        totalCount: 1,
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    renderPage();

    expect(
      await screen.findByRole('heading', { name: 'Phone Repair Basics' })
    ).toBeInTheDocument();
    expect(
      screen.getByText('Fix common phone faults with confidence.')
    ).toBeInTheDocument();
    expect(screen.getByText('Beginner')).toBeInTheDocument();
    expect(screen.getByText('English')).toBeInTheDocument();
    expect(
      screen.getByText(formatCoursePrice(2000000, 'NGN'))
    ).toBeInTheDocument();
    expect(screen.getByText('1 course')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Phone Repair Basics' })
    ).toHaveAttribute('href', '/courses/11111111-1111-1111-1111-111111111111');
  });

  it('shows a loading state while the request is in flight', async () => {
    let resolveFetch: (response: Response) => void = () => {};
    const pending = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });
    vi.stubGlobal('fetch', vi.fn(() => pending));

    renderPage();

    expect(screen.getByRole('status')).toHaveTextContent('Loading courses');

    resolveFetch(
      jsonResponse({
        items: [makeCourse()],
        page: 1,
        pageSize: 9,
        totalCount: 1,
      })
    );

    expect(
      await screen.findByRole('heading', { name: 'Phone Repair Basics' })
    ).toBeInTheDocument();
  });

  it('shows an empty state when no courses are published', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({ items: [], page: 1, pageSize: 9, totalCount: 0 })
      )
    );

    renderPage();

    expect(
      await screen.findByRole('heading', {
        name: 'No published courses right now',
      })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute(
      'href',
      '/'
    );
  });

  it('shows an error state and retries the request', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ title: 'Server.Error' }, 500))
      .mockResolvedValueOnce(
        jsonResponse({
          items: [makeCourse()],
          page: 1,
          pageSize: 9,
          totalCount: 1,
        })
      );
    vi.stubGlobal('fetch', fetchMock);

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Something went wrong on our side. Please try again.'
    );

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(
      await screen.findByRole('heading', { name: 'Phone Repair Basics' })
    ).toBeInTheDocument();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });

  it('shows the server error message when a request is refused', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse(
          {
            title: 'Catalogue.CourseForbidden',
            detail: 'You cannot browse this catalogue.',
          },
          403
        )
      )
    );

    renderPage();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('You do not have access');
    expect(alert).toHaveTextContent('You cannot browse this catalogue.');
  });

  it('pages through results using the page query parameter', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/courses?page=1&pageSize=9') {
        return jsonResponse({
          items: [makeCourse({ id: 'a', title: 'First Course' })],
          page: 1,
          pageSize: 9,
          totalCount: 10,
        });
      }
      return jsonResponse({
        items: [makeCourse({ id: 'b', title: 'Second Course' })],
        page: 2,
        pageSize: 9,
        totalCount: 10,
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    renderPage();

    expect(
      await screen.findByRole('heading', { name: 'First Course' })
    ).toBeInTheDocument();
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: 'Next' }));

    expect(
      await screen.findByRole('heading', { name: 'Second Course' })
    ).toBeInTheDocument();
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/courses?page=2&pageSize=9',
      expect.anything()
    );
  });

  it('shows an out-of-range state when the page is past the end', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({ items: [], page: 5, pageSize: 9, totalCount: 10 })
      )
    );

    renderPage('/courses?page=5');

    expect(
      await screen.findByRole('heading', { name: 'No courses on this page' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Go to the first page' })
    ).toHaveAttribute('href', '/courses');
  });

  it('shows an offline state and loads when the connection returns', async () => {
    const onLineSpy = vi
      .spyOn(window.navigator, 'onLine', 'get')
      .mockReturnValue(false);
    const fetchMock = vi.fn(async () =>
      jsonResponse({
        items: [makeCourse()],
        page: 1,
        pageSize: 9,
        totalCount: 1,
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('You are offline');
    expect(fetchMock).not.toHaveBeenCalled();

    onLineSpy.mockReturnValue(true);
    act(() => {
      window.dispatchEvent(new Event('online'));
    });

    expect(
      await screen.findByRole('heading', { name: 'Phone Repair Basics' })
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalled();
  });
});
