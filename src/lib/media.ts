/**
 * Resolve a media path to a URL.
 *
 *   mediaUrl('concert-performance.mp4') -> '/media/concert-performance.mp4'
 *
 * In production, CloudFront serves /media/* from the private media S3 bucket.
 * In development, the Vite dev server serves ./media at /media/*.
 * Set VITE_MEDIA_BASE_URL (e.g. your CloudFront domain) to load media from elsewhere.
 */
const base = (import.meta.env.VITE_MEDIA_BASE_URL as string | undefined)?.replace(/\/+$/, '') ?? '';

export function mediaUrl(path: string): string {
  if (/^(https?:)?\/\//.test(path) || path.startsWith('data:')) return path;
  const clean = path.replace(/^\/?(media\/)?/, '');
  return `${base}/media/${clean}`;
}
