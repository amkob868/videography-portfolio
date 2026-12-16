import { useEffect, useId, useRef, useState } from 'react';
import { site } from '@/data/site';
import { useLockBodyScroll } from '@/hooks/useLockBodyScroll';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { navigate, useRoute } from '@/lib/router';
import lockup from '@/assets/brand/hyperreal-media-horizontal.svg';
import styles from './Nav.module.css';

/** Section links scroll on the home page; `contact` is its own page. */
const LINKS = [
  { label: 'work', id: 'work' },
  { label: 'reel', id: 'reel' },
  { label: 'services', id: 'services' },
  { label: 'about', id: 'about' },
].filter((l) => l.id !== 'reel' || site.media.reelVideo);
const CONTACT_PATH = '/contact';

/** Fixed navigation on a paper band: logo left, lowercase section links right. */
export function Nav() {
  const route = useRoute();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<string | null>(null);
  const menuId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useLockBodyScroll(open);
  useFocusTrap(panelRef, open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = () => mq.matches && setOpen(false);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Underline the section currently in view.
  useEffect(() => {
    const sections = LINKS.map((l) => document.getElementById(l.id)).filter(
      Boolean,
    ) as HTMLElement[];
    if (!sections.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setCurrent(visible.target.id);
      },
      { rootMargin: '-40% 0px -50% 0px', threshold: [0, 0.1, 0.5] },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [route.name]);

  const goContact = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setOpen(false);
    if (route.name !== 'contact') navigate(CONTACT_PATH);
  };

  const goTo = (id: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setOpen(false);
    const scroll = () => document.getElementById(id)?.scrollIntoView({ block: 'start' });
    if (route.name !== 'home') {
      navigate(`/#${id}`);
      window.setTimeout(scroll, 30);
    } else {
      window.history.replaceState(null, '', `#${id}`);
      scroll();
    }
  };

  const goHome = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setOpen(false);
    if (route.name !== 'home') navigate('/');
    window.setTimeout(() => window.scrollTo({ top: 0 }), 30);
  };

  return (
    <header className={`${styles.nav} ${open ? styles.open : ''}`}>
      <nav className={styles.inner} aria-label="Primary">
        <a href="/" className={styles.brand} onClick={goHome} aria-label={`${site.brand} — home`}>
          <img className={styles.lockup} src={lockup} alt="" width={1600} height={230} />
        </a>

        <ul className={styles.links}>
          {LINKS.map((l) => (
            <li key={l.id}>
              <a
                href={`/#${l.id}`}
                onClick={goTo(l.id)}
                aria-current={current === l.id ? 'true' : undefined}
              >
                {l.label}
              </a>
            </li>
          ))}
          <li>
            <a
              href={CONTACT_PATH}
              onClick={goContact}
              aria-current={route.name === 'contact' ? 'page' : undefined}
            >
              contact
            </a>
          </li>
        </ul>

        <button
          type="button"
          className={styles.toggle}
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? 'close' : 'menu'}
        </button>
      </nav>

      <div
        id={menuId}
        ref={panelRef}
        className={styles.panel}
        hidden={!open}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        tabIndex={-1}
      >
        <ul className={styles.panelLinks}>
          {LINKS.map((l, i) => (
            <li key={l.id}>
              <a href={`/#${l.id}`} onClick={goTo(l.id)} data-autofocus={i === 0 ? '' : undefined}>
                {l.label}
              </a>
            </li>
          ))}
          <li>
            <a href={CONTACT_PATH} onClick={goContact}>
              contact
            </a>
          </li>
        </ul>
        <div className={styles.panelFoot}>
          <span className="muted">
            {site.brand} · {site.location}
          </span>
        </div>
      </div>
    </header>
  );
}
