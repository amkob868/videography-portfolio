/**
 * Shared data types for portfolio content.
 * Keep this file free of React/browser imports: it is also used by the Vite
 * build plugins (sitemap / SEO) which run in Node.
 */

export const CATEGORIES = [
  'Reel',
  'Live Music',
  'Music Video',
  'Wedding',
  'Commercial',
  'Real Estate',
  'Drone',
  'Cinematic',
] as const;

export type Category = (typeof CATEGORIES)[number];

/** Human-friendly labels for categories (used in filters, cards and meta). */
export const CATEGORY_LABELS: Record<Category, string> = {
  Reel: 'Reel',
  'Live Music': 'Live Music / Concerts',
  'Music Video': 'Music Videos',
  Wedding: 'Weddings',
  Commercial: 'Commercial / Corporate',
  'Real Estate': 'Real Estate',
  Drone: 'Drone',
  Cinematic: 'Cinematic / Personal',
};

/** A caption/subtitle track for a video (WebVTT). */
export interface TextTrack {
  /** Media path, e.g. "captions/desert-light.en.vtt" (resolved through mediaUrl()). */
  src: string;
  /** BCP 47 language, e.g. "en". */
  srcLang: string;
  label: string;
  kind?: 'captions' | 'subtitles';
  default?: boolean;
}

/** An extra video shown on a project detail (e.g. a second cut, BTS). */
export interface ProjectVideo {
  title: string;
  /** Media path relative to /media, e.g. "wedding-highlight.mp4". */
  src: string;
  /** Media path for the poster image. */
  poster?: string;
  tracks?: TextTrack[];
}

/** A still image shown in a project's gallery. */
export interface ProjectStill {
  /** Media path relative to /media, e.g. "stills/desert-01.jpg". */
  src: string;
  alt: string;
  /** Aspect ratio as "w/h" for layout stability; defaults to 16/9. */
  aspect?: string;
}

export interface Project {
  /** Display title. */
  title: string;
  /** URL slug: /work/<slug>. Lowercase, hyphenated, unique. */
  slug: string;
  category: Category;
  /** Client, artist, venue or brand. Omit for personal work. */
  client?: string;
  year?: number;
  /** Poster/thumbnail media path, e.g. "thumbs/concert.jpg". Ideally 16:9, >= 1600px wide. */
  thumbnail: string;
  /** Main MP4 media path, e.g. "concert-performance.mp4". Optional while footage is pending. */
  video?: string;
  /**
   * Optional short muted loop that plays in the grid whenever the tile is on screen.
   * Make one with `npm run loop -- media/<file>.mp4 --start 12 --duration 6`
   * (writes media/loops/<file>.mp4, 540p, no audio, a few MB).
   */
  loop?: string;
  /** One or two short paragraphs. Plain text; paragraphs separated by blank lines. */
  description: string;
  /** Role → names. e.g. { "Director": "Alex", "Colorist": "Alex" }. */
  credits?: Record<string, string>;
  /** Caption tracks for the main video. */
  tracks?: TextTrack[];
  stills?: ProjectStill[];
  additionalVideos?: ProjectVideo[];
  /** Show in the "Selected Work" grid on the home page. Defaults to true. */
  featured?: boolean;
}
