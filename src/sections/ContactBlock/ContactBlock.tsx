import { site } from '@/data/site';
import styles from './ContactBlock.module.css';

/** End of the home page: a single word and a single address. */
export function ContactBlock() {
  return (
    <section id="contact" className={styles.block} aria-label="Contact">
      <div className="container">
        <h2 className={styles.heading}>Contact</h2>
        <a className={`link ${styles.email}`} href={`mailto:${site.contactEmail}`}>
          {site.contactEmail}
        </a>
      </div>
    </section>
  );
}
