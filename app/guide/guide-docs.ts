import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

/**
 * The guide is a set of markdown files served as they are: `public/guide.md`
 * (the principles and the list of chapters) and `public/guide/<slug>.md` (one
 * chapter each). The pages under /guide render the same files.
 */
const CHAPTERS_DIR = join(process.cwd(), 'public/guide')

export const GUIDE_HREF = '/guide'

export const guideChapterHref = (slug: string): string => `${GUIDE_HREF}/${slug}`

/**
 * The files link to one another as files (`guide/sujet.md`), which is what a
 * reader of the raw files follows. On a page, the same link leads to the
 * page: the address without its extension, the place within it kept.
 */
export const pageHref = (href: string): string =>
  /^([a-z]+:|\/|#)/i.test(href) ? href : href.replace(/\.md(?=#|$)/, '')

/** The chapters that have a page: one per markdown file */
export const guideChapterSlugs = (): string[] =>
  readdirSync(CHAPTERS_DIR)
    .filter((file) => file.endsWith('.md'))
    .map((file) => file.replace(/\.md$/, ''))

/** The title of a chapter, as its file opens: « # 2. Le sujet » */
export const guideChapterTitle = (slug: string): string =>
  readFileSync(join(CHAPTERS_DIR, `${slug}.md`), 'utf8')
    .split('\n')[0]
    .replace(/^#\s+/, '')
