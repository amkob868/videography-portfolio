import { useLayoutEffect } from 'react';

/** Locks page scrolling while `locked` is true (used by the mobile menu and project overlay). */
export function useLockBodyScroll(locked: boolean) {
  useLayoutEffect(() => {
    if (!locked) return;
    const { scrollY } = window;
    document.body.classList.add('scroll-locked');
    document.body.style.top = `-${scrollY}px`;
    document.body.style.position = 'fixed';
    document.body.style.width = '100%';
    return () => {
      document.body.classList.remove('scroll-locked');
      document.body.style.top = '';
      document.body.style.position = '';
      document.body.style.width = '';
      window.scrollTo({ top: scrollY, behavior: 'instant' });
    };
  }, [locked]);
}
