import { useEffect, useRef } from 'react';
import { projects, getProjectBySlug } from '@/data/projects';
import { site } from '@/data/site';
import { CATEGORY_LABELS } from '@/data/types';
import { mediaUrl } from '@/lib/media';
import { navigate, useLinkHandler } from '@/lib/router';
import { useLockBodyScroll } from '@/hooks/useLockBodyScroll';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { VideoPlayer } from '@/components/VideoPlayer/VideoPlayer';
import { ArrowIcon, CloseIcon } from '@/components/ui/Icons';
import styles from './ProjectOverlay.module.css';

interface ProjectOverlayProps {
  slug: string;
}

/**
 * Full-screen project detail, rendered on top of the home page at /work/<slug>.
 * Works as a modal (focus trap, Escape, scroll lock) and as a deep-linkable page.
 */
export function ProjectOverlay({ slug }: ProjectOverlayProps) {
  const project = getProjectBySlug(slug);
  const dialogRef = useRef<HTMLDivElement>(null);
  const onLink = useLinkHandler();

  useLockBodyScroll(true);
  useFocusTrap(dialogRef, true);

  const close = () => navigate('/#work');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Document title + scroll to top when switching projects (prev/next).
  useEffect(() => {
    const previous = document.title;
    document.title = project ? `${project.title} — ${site.brand}` : `Not found — ${site.brand}`;
    dialogRef.current?.scrollTo({ top: 0, behavior: 'instant' });
    return () => {
      document.title = previous;
    };
  }, [project]);

  const index = project ? projects.indexOf(project) : -1;
  const prev = index > 0 ? projects[index - 1] : undefined;
  const next = index >= 0 && index < projects.length - 1 ? projects[index + 1] : undefined;

  return (
    <div
      ref={dialogRef}
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-title"
      tabIndex={-1}
    >
      <div className={styles.bar}>
        <a href="/#work" className={styles.back} onClick={onLink}>
          <ArrowIcon className={styles.backArrow} />
          <span>work</span>
        </a>
        <button type="button" className={styles.close} onClick={close} data-autofocus>
          <span className={styles.closeLabel}>close</span>
          <CloseIcon />
        </button>
      </div>

      {!project ? (
        <div className={`container ${styles.notFound}`}>
          <p className="muted">404</p>
          <h1 id="project-title" className="statement">
            Project not found
          </h1>
          <a href="/#work" className="link" onClick={onLink}>
            Back to selected work
          </a>
        </div>
      ) : (
        <article className={styles.article}>
          <div className={styles.media}>
            <VideoPlayer
              src={project.video}
              poster={project.thumbnail}
              title={project.title}
              tracks={project.tracks}
              eager
            />
          </div>

          <div className={`container ${styles.body}`}>
            <header className={styles.header}>
              <p className="muted">{CATEGORY_LABELS[project.category]}</p>
              <h1 id="project-title" className={`statement ${styles.title}`}>
                {project.title}
              </h1>
            </header>

            <div className={styles.description}>
              {project.description.split(/\n\s*\n/).map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>

            <dl className={styles.details}>
              {project.client && (
                <div>
                  <dt>Client</dt>
                  <dd>{project.client}</dd>
                </div>
              )}
              <div>
                <dt>Category</dt>
                <dd>{CATEGORY_LABELS[project.category]}</dd>
              </div>
              {project.year && (
                <div>
                  <dt>Year</dt>
                  <dd>{project.year}</dd>
                </div>
              )}
              {project.credits &&
                Object.entries(project.credits).map(([role, name]) => (
                  <div key={role}>
                    <dt>{role}</dt>
                    <dd>{name}</dd>
                  </div>
                ))}
            </dl>

            {project.stills && project.stills.length > 0 && (
              <section className={styles.stills} aria-label="Stills">
                <ul>
                  {project.stills.map((still) => (
                    <li key={still.src} style={{ aspectRatio: still.aspect ?? '16 / 9' }}>
                      <img
                        src={mediaUrl(still.src)}
                        alt={still.alt}
                        loading="lazy"
                        decoding="async"
                      />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {project.additionalVideos && project.additionalVideos.length > 0 && (
              <section className={styles.more} aria-label="More from this project">
                {project.additionalVideos.map((v) => (
                  <div key={v.src}>
                    <h2 className={`muted ${styles.moreTitle}`}>{v.title}</h2>
                    <VideoPlayer
                      src={v.src}
                      poster={v.poster ?? project.thumbnail}
                      title={v.title}
                      tracks={v.tracks}
                    />
                  </div>
                ))}
              </section>
            )}

            <nav className={styles.pager} aria-label="Other projects">
              {prev ? (
                <a href={`/work/${prev.slug}`} onClick={onLink} className={styles.pagerLink}>
                  <span className="muted">previous</span>
                  <span className={styles.pagerTitle}>{prev.title}</span>
                </a>
              ) : (
                <span />
              )}
              {next ? (
                <a
                  href={`/work/${next.slug}`}
                  onClick={onLink}
                  className={`${styles.pagerLink} ${styles.pagerNext}`}
                >
                  <span className="muted">next</span>
                  <span className={styles.pagerTitle}>{next.title}</span>
                </a>
              ) : (
                <span />
              )}
            </nav>
          </div>
        </article>
      )}
    </div>
  );
}
