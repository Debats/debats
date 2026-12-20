import { describe, expect, it } from 'vitest'
import {
  ARCHIVIST_MEMORY_INSTRUCTIONS,
  ARCHIVIST_SKILLS,
  ARCHIVIST_SYSTEM,
} from './archivist-prompt'
import { MEMORY_INSTRUCTIONS_MAX_LENGTH } from './chantier-agent-prompt'

describe('ARCHIVIST_SYSTEM', () => {
  it('names every skill the archivist is given, so none is attached without being pointed at', () => {
    expect(ARCHIVIST_SKILLS.length).toBeGreaterThan(0)
    for (const skill of ARCHIVIST_SKILLS) expect(ARCHIVIST_SYSTEM).toContain(skill)
  })

  it('sends the archivist to the rules of the site in the repository, as it has no network', () => {
    expect(ARCHIVIST_SYSTEM).toContain('public/guide.md')
    expect(ARCHIVIST_SYSTEM).not.toContain('$DEBATS_URL')
  })
})

describe('ARCHIVIST_MEMORY_INSTRUCTIONS', () => {
  it('fits in what a session takes for the instructions of a store', () => {
    expect(ARCHIVIST_MEMORY_INSTRUCTIONS.length).toBeLessThanOrEqual(MEMORY_INSTRUCTIONS_MAX_LENGTH)
  })

  it('keeps the lessons where the agent of the chantiers reads them, one per file', () => {
    expect(ARCHIVIST_MEMORY_INSTRUCTIONS).toContain('/lecons')
  })
})
