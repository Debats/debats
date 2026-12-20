import { describe, expect, it } from 'vitest'
import { skillsNamed } from './chantier-agent-skills'

const published = [
  { id: 'skill_a', display_name: 'debats-agent' },
  { id: 'skill_b', display_name: 'contribution-pipeline' },
  { id: 'skill_c', display_name: 'autre-chose' },
]

describe('skillsNamed', () => {
  it('attaches the skills of the account that bear the names asked, in the order asked', () => {
    expect(skillsNamed(published, ['contribution-pipeline', 'debats-agent'])).toEqual([
      { type: 'custom', skill_id: 'skill_b' },
      { type: 'custom', skill_id: 'skill_a' },
    ])
  })

  it('refuses to go on without one of them, and names those missing', () => {
    expect(() =>
      skillsNamed(published, ['debats-agent', 'find-figure-positions', 'find-subject-positions']),
    ).toThrow('find-figure-positions, find-subject-positions')
  })
})
