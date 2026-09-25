import { services } from '@/data/services';
import styles from './Services.module.css';

export function Services() {
  return (
    <section id="services" className="section" aria-label="Services">
      <div className="container">
        <h2 className="section-title">services</h2>
        <div className={styles.layout}>
          <p className={`statement ${styles.lead}`}>
            Production and post, together or separately. Shoot only, edit only, or the whole thing.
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
