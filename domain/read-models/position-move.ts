import { positionHref } from './hrefs'

/**
 * The page that moves a position to another subject: the position's own
 * address followed by `/deplacer`, then `?vers=<the subject it goes to>` once
 * it is chosen.
 */
export const positionMoveHref = (
  subjectSlug: string,
  positionSlug: string,
  toSlug?: string,
): string =>
  `${positionHref(subjectSlug, positionSlug)}/deplacer${toSlug ? `?vers=${encodeURIComponent(toSlug)}` : ''}`
