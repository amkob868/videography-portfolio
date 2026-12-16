import { site } from '@/data/site';
import { VideoPlayer } from '@/components/VideoPlayer/VideoPlayer';
import styles from './Reel.module.css';

/** Demo reel. Plays /media/demo-reel.mp4 with a poster until the viewer presses play. */
export function Reel() {
  if (!site.media.reelVideo) return null;
  return (
    <section id="reel" className="section" aria-label="Reel">
      <div className="container">
        <h2 className="section-title">{site.reelTitle}</h2>
        <div className={styles.frame}>
          <VideoPlayer
            src={site.media.reelVideo}
            poster={site.media.reelPoster}
            title={`${site.brand} — ${site.reelTitle}`}
          />
        </div>
      </div>
    </section>
  );
}
