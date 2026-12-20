import { describe, expect, it } from 'vitest'
import { aLesson } from '../use-cases/chantier-test-helpers'
import {
  LESSON_TEXT_MAX_LENGTH,
  LESSON_TITLE_MAX_LENGTH,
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
