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
 * Placeholder entries below use SVG posters from media/placeholders and have no video yet.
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
    title: 'Premier Garage',
    slug: 'premier-garage',
    category: 'Commercial',
    client: 'Premier Garage',
    // year: 2025, // TODO: add the year
    thumbnail: 'premier-garage.jpg',
    video: 'premier-garage.mp4',
    loop: 'loops/premier-garage-0625-11.mp4',
    description:
      'Thirty-second spot for a custom garage cabinetry company, following an install from empty bay to finished storage wall. Crew coverage, product details and a closing call to action.\n\nTODO: replace with your own notes on the shoot.',
    credits: { 'Camera / Edit': 'Hyperreal Media' },
  },
  {
    title: 'Rino, live at Westside Blues & Jazz',
    slug: 'rino-live',
    category: 'Live Music',
    client: 'Rino', // TODO: confirm artist name
    // year: 2025, // TODO
    thumbnail: 'rino.jpg',
    video: 'rino.mp4',
    loop: 'loops/rino-04-09.mp4',
    description:
      'Live set captured at Westside Blues & Jazz. Handheld coverage from the floor with a locked wide, cut to the board mix.\n\nTODO: replace with your own notes on the show.',
    credits: { 'Camera / Edit': 'Hyperreal Media' },
  },
  {
    title: 'Ranch Wedding',
    slug: 'ranch-wedding',
    category: 'Wedding',
    client: 'Private',
    // year: 2025, // TODO
    thumbnail: 'wedding-film.jpg',
    video: 'wedding-film.mp4',
    loop: 'loops/wedding-film-04-09.mp4',
    description:
      'Highlight film for an outdoor ranch wedding: portraits under the trees, the walk from the ceremony, and a string-lit reception. Documentary coverage through the last dance.\n\nTODO: replace with the couple’s first names and venue if you have permission.',
    credits: { 'Camera / Edit': 'Hyperreal Media' },
  },
  {
    title: 'Valley Aerials',
    slug: 'valley-aerials',
    category: 'Drone',
    // year: 2025, // TODO
    thumbnail: 'editing-reel.jpg',
    video: 'editing-reel.mp4',
    loop: 'loops/editing-reel-06-11.mp4',
    description:
      'Aerial study of Phoenix and Tempe: downtown grids from directly above, Camelback at midday, and the Tempe Town Lake bridges at sunset.',
    credits: { 'Pilot / Edit / Color': 'Hyperreal Media' },
  },
  {
    title: 'Static Bloom',
    slug: 'static-bloom',
    category: 'Music Video',
    client: 'Artist TBD',
    year: 2026,
    thumbnail: 'placeholders/music-video.svg',
    description:
      'Narrative music video shot across two nights in the high desert. Practical lighting, anamorphic glass, and a single-take chorus.\n\nReplace with the real artist, track and production notes.',
    credits: { Director: 'Hyperreal Media', DP: 'Hyperreal Media', Edit: 'Hyperreal Media' },
  },
  {
    title: 'Corjl — Brand Film',
    slug: 'corjl-brand-film',
    category: 'Commercial',
    client: 'Corjl',
    year: 2025,
    thumbnail: 'placeholders/commercial.svg',
    description:
      'A short brand film and a set of social cutdowns for a software company. Office and team footage, interview segments and product screen capture.',
    credits: { 'Director / Camera': 'Hyperreal Media', Edit: 'Hyperreal Media' },
  },
  {
    title: 'Hillside Modern',
    slug: 'hillside-modern',
    category: 'Real Estate',
    client: 'Listing agent TBD',
    year: 2025,
    thumbnail: 'placeholders/real-estate.svg',
    description:
      'Listing film combining interior gimbal walkthroughs with aerial approach shots. Delivered in horizontal and vertical formats for the MLS and social.',
    credits: { 'Camera / Drone / Edit': 'Hyperreal Media' },
  },
  {
    title: 'Monsoon',
    slug: 'monsoon',
    category: 'Cinematic',
    year: 2024,
    thumbnail: 'placeholders/cinematic.svg',
    description:
      'Personal short built from timelapse and long-lens storm footage across a single monsoon season. Sound design from field recordings.',
    credits: { Everything: 'Hyperreal Media' },
  },
  {
    title: 'Office Hours',
    slug: 'office-hours',
    category: 'Commercial',
    client: 'Corjl',
    year: 2024,
    thumbnail: 'placeholders/corporate.svg',
    description:
      'Recruiting and culture piece shot over two days in the office. Natural light, minimal crew, cut to a 60-second spot and a 2-minute long form.',
    credits: { 'Camera / Edit': 'Hyperreal Media' },
  },
];

/** Projects shown in the home page grid, in order. */
export const featuredProjects = projects.filter((p) => p.featured !== false);

export function getProjectBySlug(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}
