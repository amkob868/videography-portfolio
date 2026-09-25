import { useEffect, useState, type RefObject } from 'react';

/**
 * Reports whether an element is (or has been) within the viewport.
 * With `once`, the value latches to true after the first intersection, which is what
 * lazy-loading media wants.
 */
export function useInView(
  ref: RefObject<Element | null>,
  options: { rootMargin?: string; threshold?: number; once?: boolean } = {},
): boolean {
  const { rootMargin = '0px', threshold = 0, once = true } = options;
  // Without IntersectionObserver (very old browsers) treat everything as visible.
  const [inView, setInView] = useState(() => !('IntersectionObserver' in window));

  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            if (once) observer.disconnect();
          } else if (!once) {
            setInView(false);
          }
        }
      },
      { rootMargin, threshold },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, rootMargin, threshold, once]);

  return inView;
}
