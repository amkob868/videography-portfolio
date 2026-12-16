import { services } from '@/data/services';
import styles from './Services.module.css';

export function Services() {
  return (
    <section id="services" className="section" aria-label="Services">
      <div className="container">
        <h2 className="section-title">services</h2>
        <div className={styles.layout}>
          <p className={`statement ${styles.lead}`}>
            Shooting, editing and color for live shows, weddings and brands across Arizona.
          </p>
          <ul className={styles.list}>
            {services.map((s) => (
              <li key={s.name} className={styles.item}>
                <h3 className={styles.name}>{s.name.toLowerCase()}</h3>
                <p className={styles.note}>{s.note}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
