import { site } from '@/data/site';
import styles from './Intro.module.css';

/** One sentence under the navigation, then straight into the work. */
export function Intro() {
  return (
    <section className={styles.intro} aria-label="Introduction">
      <div className="container">
        <h1 className={styles.text}>{site.intro}</h1>
      </div>
    </section>
  );
}
