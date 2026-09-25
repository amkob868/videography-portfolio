/**
 * A minimal client-side router. The site has exactly two route shapes:
 *   /                 home
 *   /contact          contact page (form)
 *   /work/<slug>      project detail (rendered as an overlay on top of the home page)
 *
 * This avoids a router dependency while still giving deep links, back/forward support
 * and proper document titles.
 */
import { useCallback, useEffect, useState } from 'react';

export type Route =
  | { name: 'home' }
  | { name: 'contact' }
  | { name: 'project'; slug: string }
  | { name: 'not-found' };

export function parseRoute(pathname: string): Route {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/') return { name: 'home' };
  if (path === '/contact') return { name: 'contact' };
  const m = /^\/work\/([a-z0-9-]+)$/i.exec(path);
  if (m?.[1]) return { name: 'project', slug: m[1].toLowerCase() };
  return { name: 'not-found' };
}

const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

/** Push a new path onto history and notify subscribers. */
export function navigate(to: string, options: { replace?: boolean } = {}) {
  if (options.replace) window.history.replaceState(null, '', to);
  else window.history.pushState(null, '', to);
  notify();
}

/** Subscribe to the current route (reacts to pushState/popstate). */
export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.pathname));

  useEffect(() => {
    const update = () => setRoute(parseRoute(window.location.pathname));
    listeners.add(update);
    window.addEventListener('popstate', update);
    return () => {
      listeners.delete(update);
      window.removeEventListener('popstate', update);
    };
  }, []);

  return route;
}

/**
 * Click handler for internal <a> links: intercepts plain left-clicks and routes client-side,
 * while leaving modifier-clicks (open in new tab) and external links alone.
 */
export function useLinkHandler() {
  return useCallback((event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const href = event.currentTarget.getAttribute('href');
    if (!href || !href.startsWith('/') || href.startsWith('//')) return;
    event.preventDefault();
    navigate(href);
  }, []);
}
