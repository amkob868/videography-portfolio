import { useEffect, useRef, useState } from 'react';
import type { Project } from '@/data/types';
import { CATEGORY_LABELS } from '@/data/types';
import { mediaUrl } from '@/lib/media';
import { useLinkHandler } from '@/lib/router';
import { useInView } from '@/hooks/useInView';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import styles from './ProjectCard.module.css';

interface ProjectCardProps {
  project: Project;
  /** Load the poster eagerly (first row) instead of lazily. */
  eager?: boolean;
}

/** True when the user has asked their browser to save data. */
const saveData = () =>
  Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);

/**
 * A still in the grid. If the project has a `loop`, a short muted clip plays over the still
 * whenever the tile is on screen (and pauses when it scrolls away). No caption: the title
 * appears over the image on hover/focus, and under it on touch devices.
 */
export function ProjectCard({ project, eager = false }: ProjectCardProps) {
  const onClick = useLinkHandler();
  const frameRef = useRef<HTMLSpanElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const inView = useInView(frameRef, { rootMargin: '200px 0px', once: false });
  // Latches once the tile has been near the viewport: the loop's source is attached only then,
  // so the page never downloads every loop up front, and stays attached so scrolling back is instant.
  const seen = useInView(frameRef, { rootMargin: '200px 0px', once: true });
  const reducedMotion = useReducedMotion();
  const [loopFailed, setLoopFailed] = useState(false);
  const [playing, setPlaying] = useState(false);

  const wantsLoop = Boolean(project.loop) && !reducedMotion && !loopFailed && !saveData();
  const loopSrc = wantsLoop && seen ? mediaUrl(project.loop!) : undefined;

  // Play while visible, pause while off screen.
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !loopSrc) return;
    if (inView) v.play().catch(() => undefined);
    else v.pause();
  }, [inView, loopSrc]);

  const meta = [CATEGORY_LABELS[project.category], project.client].filter(Boolean).join(', ');

  return (
    <li className={styles.card}>
      <a href={`/work/${project.slug}`} className={styles.link} onClick={onClick}>
        <span ref={frameRef} className={styles.frame}>
          <ResponsiveImage
            className={styles.poster}
            src={project.thumbnail}
            alt={`${project.title} — ${CATEGORY_LABELS[project.category]} still`}
            sizes="(min-width: 1100px) 33vw, (min-width: 640px) 50vw, 100vw"
            loading={eager ? 'eager' : 'lazy'}
            fetchPriority={eager ? 'high' : undefined}
            decoding="async"
            width={1600}
            height={900}
          />
          {wantsLoop && (
            <video
              ref={videoRef}
              className={`${styles.loop} ${playing ? styles.loopVisible : ''}`}
              muted
              loop
              playsInline
              preload="none"
              disablePictureInPicture
              aria-hidden="true"
              tabIndex={-1}
              onPlaying={() => setPlaying(true)}
              onError={() => setLoopFailed(true)}
            >
              {loopSrc ? <source src={loopSrc} type="video/mp4" /> : null}
            </video>
          )}
          <span className={styles.title} aria-hidden="true">
            {project.title}
          </span>
        </span>
        <span className={styles.caption}>
          <span className="sr-only">{project.title}, </span>
          <span className={styles.captionText}>
            {project.title} <span className={styles.captionMeta}>{meta}</span>
          </span>
        </span>
      </a>
    </li>
  );
}
