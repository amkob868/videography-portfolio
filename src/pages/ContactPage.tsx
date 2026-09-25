import { useEffect } from 'react';
import { site } from '@/data/site';
import { Contact } from '@/sections/Contact/Contact';
import styles from './ContactPage.module.css';

/** /contact — the enquiry form on its own page. */
export function ContactPage() {
  useEffect(() => {
    const previous = document.title;
    document.title = `Contact — ${site.brand}`;
    window.scrollTo({ top: 0, behavior: 'instant' });
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <div className={styles.page}>
      <Contact />
    </div>
  );
}
