import { describe, it, expect } from 'vitest'
import { positionMoveHref } from './position-move'

describe('the address of the page that moves a position', () => {
  it('names the position, then the subject it goes to once chosen', () => {
    expect(positionMoveHref('le-smic', 'geler')).toBe('/s/le-smic/position/geler/deplacer')
    expect(positionMoveHref('le-smic', 'geler', 'les-salaires')).toBe(
      '/s/le-smic/position/geler/deplacer?vers=les-salaires',
    )
  })
})
