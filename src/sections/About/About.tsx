import { site } from '@/data/site';
import { mediaUrl } from '@/lib/media';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import styles from './About.module.css';

/**
 * Short bio. Replace the paragraphs with your own; keep them short.
 * The portrait comes from site.media.portrait; the wide photograph from site.media.banner.
 */
export function About() {
  return (
    <section id="about" className="section" aria-label="About">
      <div className="container">
        <h2 className="section-title">about</h2>
        <figure className={styles.banner}>
          <ResponsiveImage
            src={site.media.banner}
            alt="Aerial view of desert mountains at sunset near Phoenix, Arizona"
            sizes="(min-width: 1720px) 1560px, 100vw"
            wide
            loading="lazy"
            decoding="async"
            width={2560}
            height={940}
          />
        </figure>

        <div className={styles.layout}>
          {site.media.portrait && (
            <figure className={styles.portrait}>
              <img
                src={mediaUrl(site.media.portrait)}
                alt={`Behind the camera with ${site.brand}`}
                loading="lazy"
                decoding="async"
                width={1200}
                height={1500}
              />
            </figure>
          )}
          <div className={styles.text}>
            <p className={`statement ${styles.lead}`}>
              Cinematic live performance, commercial, real estate and branded content, made in
              Arizona.
            </p>
            <p>
              {site.brand} shoots and cuts small-crew productions across Arizona and on the road:
              concerts and sessions, weddings, commercial and corporate work, listings and aerials.
            </p>
            <p>
              The approach is simple: plan carefully, keep the crew light, and let the footage carry
              the story. Every project is shot with the edit in mind and graded to a considered,
              natural look.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
