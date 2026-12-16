import { ContactForm } from '@/components/ContactForm/ContactForm';
import styles from './Contact.module.css';

export function Contact() {
  return (
    <section className="section" aria-label="Contact">
      <div className="container">
        <h2 className="section-title">contact</h2>
        <div className={styles.layout}>
          <div className={styles.aside}>
            <p className={`statement ${styles.lead}`}>Tell me about the project.</p>
            <p className="muted">
              Dates, location and what you need delivered are enough to start. You’ll hear back
              within a couple of days.
            </p>
          </div>
          <ContactForm />
        </div>
      </div>
    </section>
  );
}
