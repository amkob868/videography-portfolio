/**
 * Emits sitemap.xml and robots.txt into the build output, generated from the
 * project list so every /work/<slug> route is discoverable.
 */
import type { Plugin } from 'vite';
import { projects } from '../src/data/projects.ts';

export function sitemapPlugin(): Plugin {
  let siteUrl = 'http://localhost:5173';

  return {
    name: 'sitemap',
    apply: 'build',
    configResolved(config) {
      siteUrl = ((config.env.VITE_SITE_URL as string | undefined) || siteUrl).replace(/\/+$/, '');
    },
    generateBundle() {
      const today = new Date().toISOString().slice(0, 10);
      const urls = [
        { loc: `${siteUrl}/`, priority: '1.0' },
        { loc: `${siteUrl}/contact`, priority: '0.8' },
        ...projects.map((p) => ({ loc: `${siteUrl}/work/${p.slug}`, priority: '0.7' })),
      ];
      const xml =
        `<?xml version="1.0" encoding="UTF-8"?>\n` +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
        urls
          .map(
            (u) =>
              `  <url><loc>${u.loc}</loc><lastmod>${today}</lastmod><priority>${u.priority}</priority></url>`,
          )
          .join('\n') +
        `\n</urlset>\n`;

      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: xml });
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`,
      });
    },
  };
}
