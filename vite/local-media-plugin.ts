/**
 * Dev/preview-only middleware that serves the local ./media directory at /media/*.
 *
 * In production, CloudFront routes /media/* to the private media S3 bucket, so media is
 * intentionally NOT part of the Vite build output (public/). This plugin mirrors that
 * behaviour locally, including HTTP Range requests so MP4 seeking works in the browser.
 */
import { createReadStream, statSync } from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

const MIME: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.vtt': 'text/vtt; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.gif': 'image/gif',
};

export function localMediaPlugin(options: { dir?: string; prefix?: string } = {}): Plugin {
  const prefix = options.prefix ?? '/media/';
  const root = path.resolve(process.cwd(), options.dir ?? 'media');

  const handler = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const url = req.url ?? '';
    if (!url.startsWith(prefix) || (req.method !== 'GET' && req.method !== 'HEAD')) {
      return next();
    }

    const rel = decodeURIComponent(url.slice(prefix.length).split('?')[0] ?? '');
    const filePath = path.normalize(path.join(root, rel));
    // Prevent path traversal outside the media directory.
    if (!filePath.startsWith(root + path.sep)) {
      res.statusCode = 403;
      return res.end('Forbidden');
    }

    let size: number;
    try {
      const stat = statSync(filePath);
      if (!stat.isFile()) throw new Error('not a file');
      size = stat.size;
    } catch {
      res.statusCode = 404;
      return res.end('Not found');
    }

    const type = MIME[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream';
    res.setHeader('Content-Type', type);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'no-cache');

    const range = req.headers.range;
    const match = range ? /^bytes=(\d*)-(\d*)$/.exec(range) : null;
    if (match) {
      const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
      const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= size) {
        res.statusCode = 416;
        res.setHeader('Content-Range', `bytes */${size}`);
        return res.end();
      }
      res.statusCode = 206;
      res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
      res.setHeader('Content-Length', String(end - start + 1));
      if (req.method === 'HEAD') return res.end();
      return createReadStream(filePath, { start, end }).pipe(res);
    }

    res.statusCode = 200;
    res.setHeader('Content-Length', String(size));
    if (req.method === 'HEAD') return res.end();
    return createReadStream(filePath).pipe(res);
  };

  return {
    name: 'local-media',
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}
