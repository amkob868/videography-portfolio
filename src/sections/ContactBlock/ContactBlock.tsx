import { site } from '@/data/site';
import { ContactForm } from '@/components/ContactForm/ContactForm';
import styles from './ContactBlock.module.css';

/** End of the home page: the address on the left, the enquiry form on the right. */
export function ContactBlock() {
  return (
    <section id="contact" className={styles.block} aria-label="Contact">
      <div className="container">
        <div className={styles.layout}>
          <div className={styles.aside}>
            <h2 className={styles.heading}>Contact</h2>
            <a className={`link ${styles.email}`} href={`mailto:${site.contactEmail}`}>
              {site.contactEmail}
            </a>
            <p className={`muted ${styles.note}`}>
              Or send a few details about your project and you’ll hear back within a couple of
              days. Based in {site.location}, travelling anywhere the work is.
            </p>
          </div>
          <ContactForm />
        </div>
      </div>
    </section>
  );
}
