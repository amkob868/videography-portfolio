/**
 * Site identity and contact details. Edit this file to personalise the site.
 * Everything here is PUBLIC (it ends up in the built HTML/JS).
 *
 * Used by: navigation, intro, about, contact, footer, <head> metadata,
 * JSON-LD structured data, sitemap.xml and robots.txt.
 */

export const site = {
  /** Studio / brand name (wordmark in nav, hero and footer; page titles; structured data). */
  brand: 'Hyperreal Media',
  role: 'Videographer / Editor',
  /** Where you are based. Shown in hero/footer. No street address on purpose. */
  location: 'Arizona',
  /** Region for structured data (areaServed). */
  region: 'Arizona, United States',
  availability: 'Available for travel',
  /**
   * Public contact address shown at the bottom of the home page. This is a forwarding
   * address on the site's domain (see infra/lib/mail-stack.ts); the personal inbox it
   * forwards to is never published.
   */
  contactEmail: 'hello@hyperreal-media.com',
  /** Page <title> and OG title. */
  title: 'Hyperreal Media — Arizona Videographer & Editor',
  /** Meta description (keep under ~160 characters). */
  description:
    'Hyperreal Media is an Arizona-based videographer and editor creating cinematic live performance, music video, wedding, commercial, real estate and aerial content.',
  /** Social links. Empty ("") hides that link in the footer and structured data. */
  social: {
    instagram: '',
    youtube: '',
    vimeo: '',
  },
  /**
   * Social share image (1200x630). Lives in /public so it deploys with the site.
   * Replace public/og-image.jpg with a real frame from your work.
   */
  ogImage: '/og-image.jpg',
  /** Media paths (relative to /media). */
  media: {
    /** Full-width photograph in the About section. */
    banner: 'hero-poster.jpg',
    /** Demo reel. Leave empty to hide the Reel section and its nav link until a reel exists. */
    reelVideo: 'demo-reel.mp4' as string,
    reelPoster: 'demo-reel.jpg',
    /** Portrait in the About section. Leave empty to hide the portrait. */
    portrait: '' as string,
  },
  /** One-line introduction under the navigation. */
  intro:
    'Hyperreal Media is a videographer and editor in Arizona, shooting live music, weddings, commercial work, real estate and aerials.',
  /** Heading shown above the reel player. */
  reelTitle: 'Demo Reel 2026',
  reelYear: 2026,
} as const;

export type Site = typeof site;
