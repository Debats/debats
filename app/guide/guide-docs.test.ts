import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { guideChapterSlugs, guideChapterTitle, pageHref } from './guide-docs'

const PUBLIC = join(process.cwd(), 'public')
const INDEX = 'guide.md'
const chapterFile = (slug: string) => `guide/${slug}.md`
const read = (file: string) => readFileSync(join(PUBLIC, file), 'utf8')

/** The files a markdown file links to, as paths under public/ */
const linkedFiles = (file: string): string[] =>
  Array.from(read(file).matchAll(/\]\(([^)#]+\.md)(#[^)]*)?\)/g), ([, href]) =>
    join(dirname(file), href),
  )

describe('pageHref', () => {
  it('leads a link between two files of the guide to the page of the file', () => {
    expect(pageHref('guide/sujet.md')).toBe('guide/sujet')
    expect(pageHref('../guide.md')).toBe('../guide')
    expect(pageHref('position.md')).toBe('position')
  })

  it('keeps the rule a link points at within the file', () => {
    expect(pageHref('position.md#le-test')).toBe('position#le-test')
  })

  it('leaves alone a link that is not to a file of the guide', () => {
    expect(pageHref('/contribuer')).toBe('/contribuer')
    expect(pageHref('#plus-bas')).toBe('#plus-bas')
    expect(pageHref('https://exemple.fr/lisez.md')).toBe('https://exemple.fr/lisez.md')
    expect(pageHref('mailto:contact@exemple.fr')).toBe('mailto:contact@exemple.fr')
  })
})

describe('the guide as it is written', () => {
  const slugs = guideChapterSlugs()

  it('has chapters', () => {
    expect(slugs.length).toBeGreaterThan(0)
  })

  it('only links to files that exist', () => {
    const files = [INDEX, ...slugs.map(chapterFile)]
    const broken = files.flatMap((file) =>
      linkedFiles(file)
        .filter((target) => !existsSync(join(PUBLIC, target)))
        .map((target) => `${file} → ${target}`),
    )

    expect(broken).toEqual([])
  })

  it('lists every chapter on its first page: none is a page nothing leads to', () => {
    expect(linkedFiles(INDEX).sort()).toEqual(slugs.map(chapterFile).sort())
  })

  it('numbers the rules of a chapter after the chapter, in a row', () => {
    for (const slug of slugs) {
      const chapter = guideChapterTitle(slug).match(/^(\d+)\. /)?.[1]
      const rules = Array.from(read(chapterFile(slug)).matchAll(/^### (\S+) /gm), ([, n]) => n)

      expect(chapter, slug).toBeDefined()
      expect(rules, slug).toEqual(rules.map((_, index) => `${chapter}.${index + 1}`))
    }
  })
})
