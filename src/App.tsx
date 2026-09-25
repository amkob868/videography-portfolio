import { Nav } from '@/components/Nav/Nav';
import { Footer } from '@/components/Footer/Footer';
import { ProjectOverlay } from '@/components/ProjectOverlay/ProjectOverlay';
import { Home } from '@/pages/Home';
import { ContactPage } from '@/pages/ContactPage';
import { useRoute } from '@/lib/router';

export default function App() {
  const route = useRoute();

  // Project details (and unknown /work/* slugs) render as an overlay above the home page,
  // so deep links work and closing returns the visitor to where they were.
  const overlaySlug =
    route.name === 'project' ? route.slug : route.name === 'not-found' ? '' : null;
  const overlayOpen = overlaySlug !== null;

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Nav />
      <main id="main" inert={overlayOpen}>
        {route.name === 'contact' ? <ContactPage /> : <Home />}
      </main>
      <Footer />
      {overlayOpen && <ProjectOverlay slug={overlaySlug} />}
    </>
  );
}
