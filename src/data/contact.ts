/**
 * Option lists for the contact form. The Lambda validates submissions against the
 * same values (see infra/lambda/contact/options.ts), so keep the two lists in sync.
 */

export const PROJECT_TYPES = [
  'Live Music / Concert',
  'Music Video',
  'Wedding',
  'Commercial / Corporate',
  'Real Estate',
  'Drone / Aerial',
  'Event',
  'Editing / Color only',
  'Other',
] as const;

export const BUDGET_RANGES = [
  '$500 – $1,000',
  '$1,000 – $2,500',
  '$2,500 – $5,000',
  '$5,000 – $10,000',
  '$10,000+',
  'Not sure yet',
] as const;

export type ProjectType = (typeof PROJECT_TYPES)[number];
export type BudgetRange = (typeof BUDGET_RANGES)[number];
