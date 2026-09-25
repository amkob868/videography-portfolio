/**
 * Injects <head> metadata (title, description, canonical, Open Graph, Twitter cards)
 * and JSON-LD structured data into index.html at build/dev time, using src/data/site.ts
 * as the single source of truth.
 */
import type { Plugin, HtmlTagDescriptor } from 'vite';
import { site } from '../src/data/site.ts';

function absolute(siteUrl: string, p: string): string {
  return new URL(p, siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`).toString();
}

export function seoPlugin(): Plugin {
  let siteUrl = 'http://localhost:5173';

  return {
    name: 'seo-head',
    configResolved(config) {
      siteUrl = (config.env.VITE_SITE_URL as string | undefined) || siteUrl;
    },
    transformIndexHtml() {
      const ogImage = absolute(siteUrl, site.ogImage);
      const canonical = absolute(siteUrl, '/');
      const sameAs = Object.values(site.social).filter(Boolean);

      const jsonLd = [
        {
          '@context': 'https://schema.org',
          '@type': 'ProfessionalService',
          name: site.brand,
          url: canonical,
          image: ogImage,
          logo: absolute(siteUrl, '/apple-touch-icon.png'),
          areaServed: site.region,
          sameAs,
          address: { '@type': 'PostalAddress', addressRegion: 'AZ', addressCountry: 'US' },
          knowsAbout: [
            'Videography',
            'Video editing',
            'Color grading',
            'Live music video',
            'Commercial video',
            'Real estate video',
            'Aerial videography',
          ],
        },
        {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: site.brand,
          url: canonical,
          description: site.description,
        },
      ];

      const meta = (attrs: Record<string, string>): HtmlTagDescriptor => ({
        tag: 'meta',
        attrs,
        injectTo: 'head',
      });

      return [
        { tag: 'title', children: site.title, injectTo: 'head' },
        meta({ name: 'description', content: site.description }),
        { tag: 'link', attrs: { rel: 'canonical', href: canonical }, injectTo: 'head' },
        meta({ property: 'og:type', content: 'website' }),
        meta({ property: 'og:site_name', content: site.brand }),
        meta({ property: 'og:title', content: site.title }),
        meta({ property: 'og:description', content: site.description }),
        meta({ property: 'og:url', content: canonical }),
        meta({ property: 'og:image', content: ogImage }),
        meta({ property: 'og:image:width', content: '1200' }),
        meta({ property: 'og:image:height', content: '630' }),
        meta({
          property: 'og:image:alt',
          content: `${site.brand} — ${site.role}, ${site.location}`,
        }),
        meta({ name: 'twitter:card', content: 'summary_large_image' }),
        meta({ name: 'twitter:title', content: site.title }),
        meta({ name: 'twitter:description', content: site.description }),
        meta({ name: 'twitter:image', content: ogImage }),
        {
          tag: 'script',
          attrs: { type: 'application/ld+json' },
          children: JSON.stringify(jsonLd),
          injectTo: 'head',
        },
      ];
    },
  };
}
