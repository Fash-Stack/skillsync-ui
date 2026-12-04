import { useState } from 'react';
import './VideoPoster.css';

interface VideoPosterProps {
  courseTitle: string;
  instructorName: string;
  durationText: string;
  sizeMb: number;
  captionsLanguage: string;
  transcript: string;
  simulateError?: boolean;
}

export function VideoPoster({
  courseTitle,
  instructorName,
  durationText,
  sizeMb,
  captionsLanguage,
  transcript,
  simulateError = false,
}: VideoPosterProps) {
  const [status, setStatus] = useState<'poster' | 'playing' | 'error'>('poster');
  const [isPlaying, setIsPlaying] = useState(false);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [progressSeconds, setProgressSeconds] = useState(0);

  const handleLoadVideo = () => {
    if (simulateError) {
      setStatus('error');
      return;
    }
    setStatus('playing');
    setIsPlaying(true);
  };

  const handleRetry = () => {
    setStatus('playing');
    setIsPlaying(true);
  };

  if (status === 'error') {
    return (
      <div className="video-fallback" role="alert">
        <p className="video-fallback__title">
          Intro video could not load right now.
        </p>
        <p className="video-fallback__text">
          You can still read the course summary, curriculum, and instructor bio below.
        </p>
        <button type="button" className="btn btn--outline btn--small" onClick={handleRetry}>
          Try video again
        </button>
      </div>
    );
  }

  if (status === 'playing') {
    return (
      <div className="video-player" aria-label={`Intro video for ${courseTitle}`}>
        <div className="video-player__stage">
          <div className="video-player__visual">
            <span className="video-player__status">
              {isPlaying ? 'Playing intro preview' : 'Paused'} · {durationText}
            </span>
            <p className="video-player__speaker">{instructorName}</p>
          </div>

          {captionsOn && (
            <div className="video-player__captions" aria-live="polite">
              {transcript}
            </div>
          )}
        </div>

        <div className="video-player__controls">
          <button
            type="button"
            className="btn btn--secondary btn--small"
            onClick={() => setIsPlaying((p) => !p)}
          >
            {isPlaying ? 'Pause' : 'Play'}
          </button>

          <label className="video-player__scrubber">
            <span className="sr-only">Video position</span>
            <input
              type="range"
              min={0}
              max={135}
              value={progressSeconds}
              onChange={(e) => setProgressSeconds(Number(e.target.value))}
            />
          </label>

          <button
            type="button"
            className="btn btn--outline btn--small"
            aria-pressed={captionsOn}
            onClick={() => setCaptionsOn((c) => !c)}
          >
            Captions: {captionsOn ? 'On' : 'Off'}
          </button>

          <button
            type="button"
            className="btn btn--text btn--small"
            onClick={() => setStatus('error')}
          >
            Simulate error
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="video-poster">
      <div className="video-poster__frame">
        <div className="video-poster__meta">
          <span className="badge badge--neutral">Course intro</span>
          <span className="video-poster__size">
            {durationText} · {sizeMb} MB · Captions ({captionsLanguage})
          </span>
        </div>

        <p className="video-poster__caption">
          See how {instructorName} teaches {courseTitle} before you pay.
        </p>

        <button
          type="button"
          className="btn btn--primary video-poster__play"
          onClick={handleLoadVideo}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path d="M6 4.5L15.5 10L6 15.5V4.5Z" />
          </svg>
          Watch intro video ({sizeMb} MB)
        </button>
      </div>
    </div>
  );
}
