import { describe, expect, it } from 'vitest'
import { markedText } from './search-excerpt'

describe('markedText', () => {
  it('marks the word searched where the excerpt holds it, whatever its accents and capitals', () => {
    expect(markedText('La Laïcité à l’école', 'laicite')).toEqual([
      { text: 'La ', found: false },
      { text: 'Laïcité', found: true },
      { text: ' à l’école', found: false },
    ])
  })

  it('marks each word of the query, each time it occurs', () => {
    expect(markedText('taxer les riches, taxer le capital', 'capital taxer')).toEqual([
      { text: 'taxer', found: true },
      { text: ' les riches, ', found: false },
      { text: 'taxer', found: true },
      { text: ' le ', found: false },
      { text: 'capital', found: true },
    ])
  })

  it('marks once what two words of the query cover together', () => {
    expect(markedText('le nucléaire', 'nucle nucleaire')).toEqual([
      { text: 'le ', found: false },
      { text: 'nucléaire', found: true },
    ])
  })

  it('marks a word where a word starts, as the search finds it, never inside another', () => {
    expect(markedText('Le gouvernement et le RN', 'rn')).toEqual([
      { text: 'Le gouvernement et le ', found: false },
      { text: 'RN', found: true },
    ])
  })

  it('reads the words of a query as the search does, whatever joins them', () => {
    expect(markedText('fondé par Jean-Luc Mélenchon', 'jean-luc')).toEqual([
      { text: 'fondé par ', found: false },
      { text: 'Jean', found: true },
      { text: '-', found: false },
      { text: 'Luc', found: true },
      { text: ' Mélenchon', found: false },
    ])
  })

  it('keeps its place after a letter that folds into two', () => {
    expect(markedText('un cœur de cible', 'cible')).toEqual([
      { text: 'un cœur de ', found: false },
      { text: 'cible', found: true },
    ])
  })

  it('marks the words in a name as in an excerpt: the row tells why it was found', () => {
    expect(markedText('Emmanuel Macron', 'macron retraite')).toEqual([
      { text: 'Emmanuel ', found: false },
      { text: 'Macron', found: true },
    ])
    expect(markedText('La réforme des retraites', 'macron retraite')).toEqual([
      { text: 'La réforme des ', found: false },
      { text: 'retraite', found: true },
      { text: 's', found: false },
    ])
  })

  it('leaves whole an excerpt that holds none of the words', () => {
    expect(markedText('Le montant du SMIC', 'retraite')).toEqual([
      { text: 'Le montant du SMIC', found: false },
    ])
  })

  it('reads a query as a text, never as a pattern', () => {
    expect(markedText('a.b (cd)', '(c.)')).toEqual([{ text: 'a.b (cd)', found: false }])
    expect(markedText('a.b (cd)', '(cd)')).toEqual([
      { text: 'a.b (', found: false },
      { text: 'cd', found: true },
      { text: ')', found: false },
    ])
  })
})
