import { useMemo, useState } from 'react';
import { featuredProjects } from '@/data/projects';
import { CATEGORIES, CATEGORY_LABELS, type Category } from '@/data/types';
import { ProjectCard } from '@/components/ProjectCard/ProjectCard';
import styles from './SelectedWork.module.css';

type Filter = 'All' | Category;

/** Uniform grid of stills with a row of lowercase filters above it. */
export function SelectedWork() {
  const [filter, setFilter] = useState<Filter>('All');

  const filters = useMemo<Filter[]>(
    () => [
      'All',
      // The reel sits in the grid under "all" but is not a filter of its own.
      ...CATEGORIES.filter(
        (c) => c !== 'Reel' && featuredProjects.some((p) => p.category === c),
      ),
    ],
    [],
  );
  const visible =
    filter === 'All' ? featuredProjects : featuredProjects.filter((p) => p.category === filter);

  return (
    <section id="work" className={styles.work} aria-label="Selected work">
      <div className="container">
        <div className={styles.filters} role="group" aria-label="Filter projects by category">
          {filters.map((f) => (
            <button
              key={f}
              type="button"
              className={styles.filter}
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
            >
              {f === 'All' ? 'all' : CATEGORY_LABELS[f].toLowerCase()}
            </button>
          ))}
        </div>

        <ul className={styles.grid}>
          {visible.map((project, i) => (
            <ProjectCard key={project.slug} project={project} eager={i < 3} />
          ))}
        </ul>

        {visible.length === 0 && <p className="muted">Nothing here yet.</p>}
      </div>
    </section>
  );
}
