import { site } from '@/data/site';
import { useLinkHandler } from '@/lib/router';
import styles from './ContactBlock.module.css';

/** End of the home page: a single word and a single address. */
export function ContactBlock() {
  const onLink = useLinkHandler();
  return (
    <section id="contact" className={styles.block} aria-label="Contact">
      <div className="container">
        <h2 className={styles.heading}>Contact</h2>
        <a className={`link ${styles.email}`} href={`mailto:${site.contactEmail}`}>
          {site.contactEmail}
        </a>
        <p className={`muted ${styles.form}`}>
          or{' '}
          <a className="link" href="/contact" onClick={onLink}>
            send a few details about your project
          </a>
        </p>
      </div>
    </section>
  );
}
