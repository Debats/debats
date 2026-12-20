import { describe, expect, it } from 'vitest'
import { aLesson } from '../use-cases/chantier-test-helpers'
import {
  LESSON_TEXT_MAX_LENGTH,
  LESSON_TITLE_MAX_LENGTH,
  aboutLesson,
  lessonIn,
  memoryOf,
  parseProposedLesson,
} from './chantier-lessons'

describe('parseProposedLesson', () => {
  it('takes a title and a text, trimmed', () => {
    expect(
      parseProposedLesson({
        title: '  Un porte-parole parle pour son organisation ',
        text: ' La phrase compte deux fois. ',
      }),
    ).toEqual({
      lesson: {
        title: 'Un porte-parole parle pour son organisation',
        text: 'La phrase compte deux fois.',
      },
    })
  })

  it('refuses a lesson without a title or without a text', () => {
    expect(parseProposedLesson({ text: 'Sans titre' })).toHaveProperty('error')
    expect(parseProposedLesson({ title: 'Sans texte', text: '   ' })).toHaveProperty('error')
    expect(parseProposedLesson(null)).toHaveProperty('error')
  })

  it('refuses a title or a text too long to be read as one lesson', () => {
    expect(
      parseProposedLesson({ title: 'x'.repeat(LESSON_TITLE_MAX_LENGTH + 1), text: 'Texte' }),
    ).toHaveProperty('error')
    expect(
      parseProposedLesson({ title: 'Titre', text: 'x'.repeat(LESSON_TEXT_MAX_LENGTH + 1) }),
    ).toHaveProperty('error')
  })
})

describe('memoryOf', () => {
  it('files the lesson under its title, told apart by its identifier', () => {
    expect(
      memoryOf(
        aLesson({
          id: '0f3a9c2e-1111-2222-3333-444455556666',
          title: 'Une tribune, un texte entier',
        }),
        'Éoliennes',
      ).path,
    ).toBe('/lecons/une-tribune-un-texte-entier-0f3a9c2e.md')
  })

  it('files a title made of nothing a path can hold under its identifier alone', () => {
    expect(
      memoryOf(aLesson({ id: '0f3a9c2e-1111-2222-3333-444455556666', title: '« ? »' }), 'Éoliennes')
        .path,
    ).toBe('/lecons/0f3a9c2e.md')
  })

  it('keeps the title, the text and the chantier it was learnt on', () => {
    const { content } = memoryOf(
      aLesson({
        title: 'Une tribune, un texte entier',
        text: 'Tous les signataires, une seule déclaration.',
      }),
      'Éoliennes',
    )
    expect(content).toContain('# Une tribune, un texte entier')
    expect(content).toContain('Tous les signataires, une seule déclaration.')
    expect(content).toContain('« Éoliennes »')
  })
})

describe('lessonIn', () => {
  it('reads back the title, the text and where it was learnt from a lesson the site wrote', () => {
    const memory = memoryOf(
      aLesson({
        title: 'Une tribune, un texte entier',
        text: 'Tous les signataires.\n\nUne seule déclaration.',
      }),
      'Éoliennes',
    )
    expect(lessonIn(memory)).toEqual({
      path: memory.path,
      title: 'Une tribune, un texte entier',
      text: 'Tous les signataires.\n\nUne seule déclaration.',
      origin: 'Appris sur le chantier « Éoliennes ».',
    })
  })

  it('keeps the origin of a merged lesson however the archivist worded it', () => {
    const lesson = lessonIn({
      path: '/lecons/fusion.md',
      content: '# Fusion\n\nLe texte.\n\nAppris sur les chantiers « A » et « B ».\n',
    })
    expect(lesson).toMatchObject({
      text: 'Le texte.',
      origin: 'Appris sur les chantiers « A » et « B ».',
    })
  })

  it('reads a lesson that says nothing of where it was learnt', () => {
    expect(lessonIn({ path: '/lecons/x.md', content: '# Titre\n\nLe texte.' })).toMatchObject({
      title: 'Titre',
      text: 'Le texte.',
      origin: null,
    })
  })

  it('finds no lesson in a file without a title', () => {
    expect(lessonIn({ path: '/notes.md', content: 'Une note libre.' })).toBeNull()
  })
})

describe('aboutLesson', () => {
  it('names the lesson and its file ahead of what the person asks', () => {
    expect(aboutLesson({ path: '/lecons/fusion.md', title: 'Fusion' }, 'Raccourcis-la.')).toBe(
      'À propos de la leçon « Fusion » (/lecons/fusion.md) :\n\nRaccourcis-la.',
    )
  })
})
