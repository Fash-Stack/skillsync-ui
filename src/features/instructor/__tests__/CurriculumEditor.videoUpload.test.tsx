import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CourseDetail } from '../instructorApi';
import { CurriculumEditor } from '../CurriculumEditor';
import { MAX_VIDEO_SIZE_BYTES } from '../useVideoUpload';

interface FakeUpload {
  options: { endpoint: string; file: File };
  handlers: Record<string, (event: { detail?: unknown }) => void>;
  abort: ReturnType<typeof vi.fn>;
}

const upchunkMock = vi.hoisted(() => {
  const uploads: FakeUpload[] = [];
  const createUpload = (options: { endpoint: string; file: File }) => {
    const handlers: Record<string, (event: { detail?: unknown }) => void> = {};
    const upload: FakeUpload = {
      options,
      handlers,
      abort: vi.fn(),
      on: (name: string, fn: (event: { detail?: unknown }) => void) => {
        handlers[name] = fn;
      },
    } as FakeUpload & { on: (name: string, fn: (event: { detail?: unknown }) => void) => void };
    uploads.push(upload);
    return upload;
  };
  return { uploads, createUpload };
});

vi.mock('@mux/upchunk', () => ({ createUpload: upchunkMock.createUpload }));

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function makeCourse(
  videoStatus: string | null = 'None',
  failureReason: string | null = null
): CourseDetail {
  return {
    id: 'course-1',
    instructorId: 'instructor-user',
    title: 'Phone Repair Basics',
    shortDescription: 'Fix phones.',
    level: 'Beginner',
    language: 'English',
    price: 0,
    currency: 'NGN',
    status: 'Draft',
    createdAtUtc: '2026-12-01T10:00:00Z',
    publishedAtUtc: null,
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
            freePreview: false,
            position: 1,
            videoStatus,
            durationSeconds: null,
            failureReason,
          },
        ],
      },
    ],
  };
}

function mockFetch(): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith('/video/upload-link')) {
      return jsonResponse({
        uploadId: 'upload-1',
        uploadUrl: 'https://mux.example/upload',
      });
    }
    throw new Error(`Unexpected request: ${url}`);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function getFileInput(): HTMLInputElement {
  return document.getElementById('video-file-lesson-1') as HTMLInputElement;
}

function makeFile(
  name = 'clip.mp4',
  type = 'video/mp4',
  size?: number
): File {
  const file = new File(['video-bytes'], name, { type });
  if (size !== undefined) {
    Object.defineProperty(file, 'size', { value: size });
  }
  return file;
}

async function renderAndStart(
  course: CourseDetail = makeCourse()
) {
  const onReload = vi.fn().mockResolvedValue(undefined);
  const view = render(
    <CurriculumEditor course={course} disabled={false} onReload={onReload} />
  );

  fireEvent.change(getFileInput(), { target: { files: [makeFile()] } });

  await waitFor(() => expect(upchunkMock.uploads.length).toBe(1));

  return { ...view, onReload, upload: upchunkMock.uploads[0] };
}

beforeEach(() => {
  upchunkMock.uploads.length = 0;
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('CurriculumEditor video upload', () => {
  it('rejects an unsupported file type without calling the API', () => {
    const fetchMock = mockFetch();
    render(
      <CurriculumEditor
        course={makeCourse()}
        disabled={false}
        onReload={vi.fn()}
      />
    );

    fireEvent.change(getFileInput(), {
      target: { files: [makeFile('notes.txt', 'text/plain')] },
    });

    expect(
      screen.getByText('Unsupported file type. Use MP4, MOV, or WebM.')
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(upchunkMock.uploads).toHaveLength(0);
  });

  it('rejects a file larger than 512 MB', () => {
    const fetchMock = mockFetch();
    render(
      <CurriculumEditor
        course={makeCourse()}
        disabled={false}
        onReload={vi.fn()}
      />
    );

    fireEvent.change(getFileInput(), {
      target: {
        files: [makeFile('huge.mp4', 'video/mp4', MAX_VIDEO_SIZE_BYTES + 1)],
      },
    });

    expect(
      screen.getByText('File must be between 1 byte and 512 MB.')
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows progress and reloads the course when the upload succeeds', async () => {
    mockFetch();
    const { upload, onReload } = await renderAndStart();

    act(() => {
      upload.handlers.progress({ detail: 42 });
    });
    expect(screen.getByText(/42%/)).toBeInTheDocument();

    act(() => {
      upload.handlers.success({ detail: undefined });
    });

    expect(onReload).toHaveBeenCalled();
    expect(
      await screen.findByText(/Upload complete\. Processing/)
    ).toBeInTheDocument();
  });

  it('cancels the upload', async () => {
    mockFetch();
    const { upload } = await renderAndStart();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(upload.abort).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Upload cancelled.')).toBeInTheDocument();
  });

  it('aborts the upload when the page unmounts', async () => {
    mockFetch();
    const { upload, unmount } = await renderAndStart();

    unmount();

    expect(upload.abort).toHaveBeenCalledTimes(1);
  });

  it('shows an error with Try again after UpChunk retries fail', async () => {
    mockFetch();
    const { upload } = await renderAndStart();

    act(() => {
      upload.handlers.error({ detail: { message: 'Network error' } });
    });

    expect(screen.getByText('Network error')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Try again' })
    ).toBeInTheDocument();
  });

  it('shows the failure reason and Try again for a Failed video', () => {
    mockFetch();
    render(
      <CurriculumEditor
        course={makeCourse('Failed', 'Video processing failed.')}
        disabled={false}
        onReload={vi.fn()}
      />
    );

    expect(screen.getByText('Video processing failed.')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Try again' })
    ).toBeInTheDocument();
  });

  it('explains a stale Uploading lesson that is not uploading in this browser', () => {
    mockFetch();
    render(
      <CurriculumEditor
        course={makeCourse('Uploading')}
        disabled={false}
        onReload={vi.fn()}
      />
    );

    expect(
      screen.getByText(/still uploading, but no upload is running in this browser/)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Try again' })
    ).toBeInTheDocument();
  });
});
