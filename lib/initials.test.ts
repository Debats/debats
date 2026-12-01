import { describe, it, expect } from 'vitest'
import { initials } from './initials'

describe('initials', () => {
  it('takes the first letter of the first two words of a name', () => {
    expect(initials('Alma Dufour')).toBe('AD')
    expect(initials('Jean-Luc Mélenchon')).toBe('JL')
  })

  it('takes the first two letters of a single word', () => {
    expect(initials('alma')).toBe('AL')
  })

  it('reads an e-mail address by its parts', () => {
    expect(initials('alma@example.org')).toBe('AE')
  })
})
