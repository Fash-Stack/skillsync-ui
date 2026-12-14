import { useCallback, useEffect, useRef, useState } from 'react';
import * as UpChunk from '@mux/upchunk';
import { ApiError } from '../../shared/api/apiClient';
import { requestVideoUploadLink } from './instructorApi';

export const ALLOWED_VIDEO_TYPES = [
  'video/mp4',
  'video/quicktime',
  'video/webm',
];

export const MAX_VIDEO_SIZE_BYTES = 512 * 1024 * 1024;

const CHUNK_SIZE_KB = 5_120; // ~5 MB chunks

export type VideoUploadPhase =
  | 'idle'
  | 'requesting'
  | 'uploading'
  | 'uploaded'
  | 'cancelled'
  | 'error';

export interface VideoUploadState {
  phase: VideoUploadPhase;
  progress: number;
  error: string | null;
  fileName: string | null;
}

const IDLE_STATE: VideoUploadState = {
  phase: 'idle',
  progress: 0,
  error: null,
  fileName: null,
};

type UpChunkUpload = ReturnType<typeof UpChunk.createUpload>;

export function validateVideoFile(file: File): string | null {
  if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
    return 'Unsupported file type. Use MP4, MOV, or WebM.';
  }

  if (file.size <= 0 || file.size > MAX_VIDEO_SIZE_BYTES) {
    return 'File must be between 1 byte and 512 MB.';
  }

  return null;
}

/**
 * Runs a Mux direct upload with UpChunk for one course: progress, cancel
 * (abort) and cleanup on unmount. UpChunk retries failed chunks itself, so the
 * error event only fires after its retries are exhausted.
 */
export function useVideoUpload(courseId: string, onUploaded: () => void) {
  const [states, setStates] = useState<Record<string, VideoUploadState>>({});
  const uploadsRef = useRef<Record<string, UpChunkUpload>>({});
  const filesRef = useRef<Record<string, File>>({});
  const sessionsRef = useRef<Record<string, number>>({});
  const mountedRef = useRef(true);

  const update = useCallback(
    (lessonId: string, patch: Partial<VideoUploadState>) => {
      if (!mountedRef.current) return;
      setStates((current) => ({
        ...current,
        [lessonId]: { ...(current[lessonId] ?? IDLE_STATE), ...patch },
      }));
    },
    []
  );

  const getState = useCallback(
    (lessonId: string): VideoUploadState =>
      states[lessonId] ?? IDLE_STATE,
    [states]
  );

  const start = useCallback(
    async (lessonId: string, file: File) => {
      filesRef.current[lessonId] = file;

      const validationError = validateVideoFile(file);
      if (validationError) {
        update(lessonId, {
          phase: 'error',
          error: validationError,
          fileName: file.name,
          progress: 0,
        });
        return;
      }

      const session = (sessionsRef.current[lessonId] ?? 0) + 1;
      sessionsRef.current[lessonId] = session;
      const isCurrent = () => sessionsRef.current[lessonId] === session;

      update(lessonId, {
        phase: 'requesting',
        error: null,
        progress: 0,
        fileName: file.name,
      });

      try {
        const link = await requestVideoUploadLink(
          courseId,
          lessonId,
          file.type,
          file.size
        );

        if (!isCurrent() || !mountedRef.current) return;

        const upload = UpChunk.createUpload({
          endpoint: link.uploadUrl,
          file,
          chunkSize: CHUNK_SIZE_KB,
          dynamicChunkSize: true,
        });

        uploadsRef.current[lessonId] = upload;

        upload.on('progress', (event: CustomEvent<number>) => {
          if (!isCurrent()) return;
          update(lessonId, { progress: Math.round(event.detail) });
        });

        upload.on('success', () => {
          if (!isCurrent()) return;
          delete uploadsRef.current[lessonId];
          update(lessonId, {
            phase: 'uploaded',
            progress: 100,
            error: null,
          });
          onUploaded();
        });

        upload.on(
          'error',
          (event: CustomEvent<{ message?: string }>) => {
            if (!isCurrent()) return;
            delete uploadsRef.current[lessonId];
            update(lessonId, {
              phase: 'error',
              error:
                event.detail?.message ?? 'The upload failed. Try again.',
            });
          }
        );

        update(lessonId, { phase: 'uploading' });
      } catch (cause: unknown) {
        if (!isCurrent()) return;
        update(lessonId, {
          phase: 'error',
          error:
            cause instanceof ApiError
              ? cause.detail ?? cause.message
              : 'Could not start the upload. Try again.',
        });
      }
    },
    [courseId, onUploaded, update]
  );

  const cancel = useCallback(
    (lessonId: string) => {
      sessionsRef.current[lessonId] =
        (sessionsRef.current[lessonId] ?? 0) + 1;
      uploadsRef.current[lessonId]?.abort();
      delete uploadsRef.current[lessonId];
      update(lessonId, { phase: 'cancelled' });
    },
    [update]
  );

  /** Retries with the same file. Returns false when no file is remembered. */
  const retry = useCallback(
    (lessonId: string): boolean => {
      const file = filesRef.current[lessonId];
      if (!file) return false;
      void start(lessonId, file);
      return true;
    },
    [start]
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      Object.values(uploadsRef.current).forEach((upload) => upload.abort());
      uploadsRef.current = {};
    };
  }, []);

  const isUploading = Object.values(states).some(
    (state) => state.phase === 'uploading' || state.phase === 'requesting'
  );

  useEffect(() => {
    if (!isUploading) return;

    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', warnBeforeUnload);
    return () => window.removeEventListener('beforeunload', warnBeforeUnload);
  }, [isUploading]);

  return { getState, start, cancel, retry, isUploading };
}
