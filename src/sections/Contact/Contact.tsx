import { site } from '@/data/site';
import { ContactForm } from '@/components/ContactForm/ContactForm';
import styles from './Contact.module.css';

export function Contact() {
  return (
    <section className="section" aria-label="Contact">
      <div className="container">
        <h2 className="section-title">contact</h2>
        <div className={styles.layout}>
          <div className={styles.aside}>
            <p className={`statement ${styles.lead}`}>
              Have a show, a shoot or a story? <em>Let’s talk.</em>
            </p>
            <p className="muted">
              Send a few details and you’ll hear back within a couple of days. Based in{' '}
              {site.location}, travelling anywhere the work is.
            </p>
          </div>
          <ContactForm />
        </div>
      </div>
    </section>
  );
}
