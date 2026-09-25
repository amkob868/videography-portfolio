import { useCallback, useEffect, useRef, useState } from 'react';
import type { TextTrack } from '@/data/types';
import { mediaUrl } from '@/lib/media';
import { useInView } from '@/hooks/useInView';
import { PlayIcon } from '@/components/ui/Icons';
import styles from './VideoPlayer.module.css';

interface VideoPlayerProps {
  /** Media path (relative to /media). When omitted, the poster is shown with a "coming soon" note. */
  src?: string | undefined;
  /** Media path for the poster frame. */
  poster: string;
  /** Accessible name for the player (e.g. the project title). */
  title: string;
  tracks?: TextTrack[] | undefined;
  /** CSS aspect-ratio, e.g. "16 / 9" (default) or "21 / 9". */
  aspect?: string;
  /** Load metadata immediately instead of waiting until the player scrolls into view. */
  eager?: boolean;
  className?: string;
}

type Status = 'idle' | 'loading' | 'playing' | 'missing';

/**
 * Cinematic 16:9 player for portfolio videos.
 *
 * - Nothing is downloaded until the player is near the viewport (then metadata only).
 * - A poster and a single play control are shown until playback starts.
 * - Native controls take over once playing (keyboard accessible, captions menu, PiP).
 * - Audio is never autoplayed.
 * - If the file is missing (404/403), the poster stays and a quiet note is shown.
 */
export function VideoPlayer({
  src,
  poster,
  title,
  tracks,
  aspect = '16 / 9',
  eager = false,
  className = '',
}: VideoPlayerProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const inView = useInView(wrapRef, { rootMargin: '300px 0px', once: true });
  const [status, setStatus] = useState<Status>(src ? 'idle' : 'missing');

  const shouldLoad = Boolean(src) && (eager || inView);
  const resolvedSrc = src && shouldLoad ? mediaUrl(src) : undefined;

  const play = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    setStatus('loading');
    video.play().catch(() => setStatus('idle'));
  }, []);

  // Reflect the media element's state for the overlay UI.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onPlaying = () => setStatus('playing');
    const onWaiting = () => setStatus((s) => (s === 'playing' ? 'loading' : s));
    const onError = () => setStatus('missing');
    video.addEventListener('playing', onPlaying);
    video.addEventListener('waiting', onWaiting);
    video.addEventListener('error', onError);
    return () => {
      video.removeEventListener('playing', onPlaying);
      video.removeEventListener('waiting', onWaiting);
      video.removeEventListener('error', onError);
    };
  }, [resolvedSrc]);

  const started = status === 'playing' || status === 'loading';

  return (
    <div
      ref={wrapRef}
      className={`${styles.player} ${className}`}
      style={{ aspectRatio: aspect }}
      data-status={status}
    >
      {status === 'missing' ? (
        <img
          className={styles.poster}
          src={mediaUrl(poster)}
          alt=""
          loading="lazy"
          decoding="async"
        />
      ) : (
        // Captions are supported through the `tracks` prop (rendered as <track> below);
        // not every portfolio piece has dialogue or a transcript yet.
        // eslint-disable-next-line jsx-a11y/media-has-caption
        <video
          ref={videoRef}
          className={styles.video}
          poster={mediaUrl(poster)}
          preload={shouldLoad ? 'metadata' : 'none'}
          playsInline
          controls={started}
          controlsList="nodownload"
          aria-label={title}
          crossOrigin={tracks?.length ? 'anonymous' : undefined}
        >
          {resolvedSrc ? <source src={resolvedSrc} type="video/mp4" /> : null}
          {tracks?.map((t) => (
            <track
              key={t.src}
              kind={t.kind ?? 'captions'}
              src={mediaUrl(t.src)}
              srcLang={t.srcLang}
              label={t.label}
              default={t.default}
            />
          ))}
        </video>
      )}

      {status === 'idle' && (
        <button type="button" className={styles.playButton} onClick={play}>
          <span className={styles.playRing}>
            <PlayIcon />
          </span>
          <span className="sr-only">Play {title}</span>
        </button>
      )}

      {status === 'loading' && (
        <div className={styles.loading} role="status" aria-live="polite">
          <span className={styles.spinner} aria-hidden="true" />
          <span className="sr-only">Loading video</span>
        </div>
      )}

      {status === 'missing' && <p className={styles.missing}>video coming soon</p>}
    </div>
  );
}
