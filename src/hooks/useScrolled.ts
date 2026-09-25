import { useEffect, useState } from 'react';

/**
 * True once the page has been scrolled past `threshold` pixels.
 * The scroll listener is passive and the state update is a boolean, so React skips
 * re-rendering on every scroll frame where the value hasn't changed.
 */
export function useScrolled(threshold = 24): boolean {
  const [scrolled, setScrolled] = useState(() => window.scrollY > threshold);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > threshold);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [threshold]);

  return scrolled;
}
