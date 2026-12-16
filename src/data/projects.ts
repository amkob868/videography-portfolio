/**
 * Portfolio projects. Add a new object to this array to add a project.
 *
 * Media paths are relative to the media root:
 *   - locally:      ./media/<path>            (served by the Vite dev server at /media/<path>)
 *   - production:   s3://<media-bucket>/<path> (served by CloudFront at /media/<path>)
 *
 * To add a project:
 *   1. Drop `my-project.mp4` and `my-project.jpg` (16:9 poster) into ./media/
 *   2. Add an entry below with video: 'my-project.mp4', thumbnail: 'my-project.jpg'
 *      (optional: `npm run loop -- media/my-project.mp4 --start 10 --duration 6` and loop: 'loops/my-project.mp4')
 *   3. Run `npm run upload:media` (uploads new media only; nothing is deleted)
 *
 * The order of this array is the order shown in the Selected Work grid.
 */
import type { Project } from './types.ts';

export const projects: Project[] = [
  {
    title: 'Philip, live at Westside Blues & Jazz',
    slug: 'philip-live',
    category: 'Live Music',
    client: 'Westside Blues & Jazz',
    year: 2026,
    thumbnail: 'philip.jpg',
    video: 'philip.mp4',
    loop: 'loops/philip-20-06.mp4',
    description:
      'Full-set live performance film from Westside Blues & Jazz: a blues guitarist and his band under the club\u2019s red curtains and neon. Multi-angle coverage cut to the performance, with the room\u2019s own colour left intact.',
    credits: { 'Camera / Edit': 'Hyperreal Media' },
  },
  {
    title: 'Demo Reel 2026',
    slug: 'demo-reel-2026',
    category: 'Reel',
    year: 2026,
    thumbnail: 'demo-reel.jpg',
    video: 'demo-reel.mp4',
    loop: 'loops/demo-reel-57-06.mp4',
    description:
      'Selected work from 2026 in one cut: live sets, weddings, commercial spots and aerials across Arizona.',
    credits: { 'Camera / Edit': 'Hyperreal Media' },
  },
  {
    title: 'Premier Garage',
    slug: 'premier-garage',
    category: 'Commercial',
    client: 'Premier Garage',
    thumbnail: 'premier-garage.jpg',
    video: 'premier-garage.mp4',
    loop: 'loops/premier-garage-0625-11.mp4',
    description:
      'Thirty-second spot for a custom garage cabinetry company, following an install from empty bay to finished storage wall. Crew coverage, product details and a closing call to action.',
    credits: { 'Camera / Edit': 'Hyperreal Media' },
  },
  {
    title: 'Rino, live at Westside Blues & Jazz',
    slug: 'rino-live',
    category: 'Live Music',
    client: 'Rino',
    thumbnail: 'rino.jpg',
    video: 'rino.mp4',
    loop: 'loops/rino-04-09.mp4',
    description:
      'Live set captured at Westside Blues & Jazz. Handheld coverage from the floor with a locked wide, cut to the board mix.',
    credits: { 'Camera / Edit': 'Hyperreal Media' },
  },
  {
    title: 'Ranch Wedding',
    slug: 'ranch-wedding',
    category: 'Wedding',
    client: 'Private',
    thumbnail: 'wedding-film.jpg',
    video: 'wedding-film.mp4',
    loop: 'loops/wedding-film-04-09.mp4',
    description:
      'Highlight film for an outdoor ranch wedding: portraits under the trees, the walk from the ceremony, and a string-lit reception. Documentary coverage through the last dance.',
    credits: { 'Camera / Edit': 'Hyperreal Media' },
  },
  {
    title: 'Bad Blues, live at The Rhythm Room',
    slug: 'bad-blues-live',
    category: 'Live Music',
    client: 'Bad Blues',
    year: 2026,
    thumbnail: 'bad-blues.jpg',
    video: 'bad-blues.mp4',
    loop: 'loops/bad-blues-20-06.mp4',
    description:
      'Live set from The Rhythm Room in Phoenix: a blues-rock trio in front of the club\u2019s painted backdrop. Handheld coverage from the lip of the stage with a locked wide, cut to the performance.',
    credits: { 'Camera / Edit': 'Hyperreal Media' },
  },
];

/** Projects shown in the home page grid, in order. */
export const featuredProjects = projects.filter((p) => p.featured !== false);

export function getProjectBySlug(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}
