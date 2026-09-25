import { site } from '@/data/site';
import styles from './Footer.module.css';

/** Minimal footer. Empty social URLs are hidden. */
export function Footer() {
  const socials = [
    { label: 'instagram', href: site.social.instagram },
    { label: 'youtube', href: site.social.youtube },
    { label: 'vimeo', href: site.social.vimeo },
  ].filter((s) => s.href);

  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <p className={styles.who}>
          {site.brand}, based in {site.location}. {site.availability}.
        </p>
        <nav aria-label="Social">
          <ul className={styles.social}>
            {socials.map((s) => (
              <li key={s.label}>
                <a className="link" href={s.href} target="_blank" rel="noopener noreferrer me">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <p className={styles.legal}>
          © {new Date().getFullYear()} {site.brand}
        </p>
      </div>
    </footer>
  );
}
