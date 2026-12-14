import { fireEvent, screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CourseDetail } from '../../instructor/instructorApi';
import { CourseDetailPage } from '../CourseDetailPage';
import {
  jsonResponse,
  renderWithAuth,
  resetAuth,
} from '../../instructor/__tests__/instructorTestUtils';

vi.mock('@mux/mux-player-react/lazy', () => ({
  default: (props: { src?: string }) => (
    <div data-testid="mux-player" data-src={props.src} />
  ),
}));

const PLAY_URL = 'https://stream.mux.com/abc123.m3u8';

function makeCourse(freePreview = true): CourseDetail {
  return {
    id: 'course-1',
    instructorId: 'instructor-user',
    title: 'Phone Repair Basics',
    shortDescription: 'Fix phones.',
    level: 'Beginner',
    language: 'English',
    price: 250000,
    currency: 'NGN',
    status: 'Published',
    createdAtUtc: '2026-12-01T10:00:00Z',
    publishedAtUtc: '2026-12-02T10:00:00Z',
    returnedReason: null,
    sections: [
      {
        id: 'section-1',
        title: 'Getting started',
        position: 1,
        lessons: [
          {
            id: 'lesson-1',
            title: 'Intro video',
            type: 'Video',
            contentLink: 'https://example.com/video',
            durationMinutes: 5,
            freePreview,
            position: 1,
            videoStatus: null,
            durationSeconds: null,
            failureReason: null,
          },
        ],
      },
    ],
  };
}

function mockFetch(previewResponse: () => Response, freePreview = true) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url === '/courses/course-1') {
      return jsonResponse(makeCourse(freePreview));
    }
    if (url === '/courses/course-1/lessons/lesson-1/video/preview-play') {
      return previewResponse();
    }
    throw new Error(`Unexpected request: ${url}`);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function renderPage() {
  return renderWithAuth(
    <Routes>
      <Route path="/courses/:courseId" element={<CourseDetailPage />} />
    </Routes>,
    ['/courses/course-1']
  );
}

afterEach(() => {
  resetAuth();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('CourseDetailPage free preview', () => {
  it('renders the Mux player with the HLS play URL', async () => {
    mockFetch(() => jsonResponse({ playUrl: PLAY_URL }));
    renderPage();

    await screen.findByRole('heading', { name: 'Phone Repair Basics' });
    fireEvent.click(screen.getByRole('button', { name: 'Watch preview' }));

    const player = await screen.findByTestId('mux-player');
    expect(player).toHaveAttribute('data-src', PLAY_URL);
  });

  it('shows a not-ready message when the video is not ready', async () => {
    mockFetch(
      () =>
        jsonResponse(
          {
            title: 'Catalogue.VideoNotReady',
            detail: 'The video is not ready.',
          },
          409
        )
    );
    renderPage();

    await screen.findByRole('heading', { name: 'Phone Repair Basics' });
    fireEvent.click(screen.getByRole('button', { name: 'Watch preview' }));

    expect(
      await screen.findByText('Preview video is not ready yet.')
    ).toBeInTheDocument();
    expect(screen.queryByTestId('mux-player')).toBeNull();
  });

  it('shows no player for a paid lesson', async () => {
    mockFetch(() => jsonResponse({ playUrl: PLAY_URL }), false);
    renderPage();

    await screen.findByRole('heading', { name: 'Phone Repair Basics' });

    expect(
      screen.queryByRole('button', { name: 'Watch preview' })
    ).toBeNull();
    expect(screen.queryByTestId('mux-player')).toBeNull();
  });
});
