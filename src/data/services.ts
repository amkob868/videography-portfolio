/** Services list for the Services section. Keep copy short. */
export interface Service {
  name: string;
  note: string;
}

export const services: Service[] = [
  { name: 'Videography', note: 'Single or multi-camera production, on location.' },
  { name: 'Video Editing', note: 'Story-first cuts for social, web and broadcast.' },
  { name: 'Color Grading', note: 'Log workflows, look development, delivery-ready grades.' },
  { name: 'Concert / Live Performance', note: 'Multi-cam sets, recaps and full-show captures.' },
  { name: 'Commercial Content', note: 'Brand films, product spots and corporate video.' },
  { name: 'Real Estate', note: 'Listing films and walkthroughs, interior and exterior.' },
  { name: 'Drone / Aerial', note: 'Aerial establishing shots, property and landscape.' },
];
