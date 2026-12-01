import { describe, it, expect } from 'vitest'
import { cohortShares, draftCohort } from './activity-pulse'

describe('the drafts proposed over a period', () => {
  it('reads what became of them, by their status today', () => {
    expect(
      draftCohort([
        { status: 'pending', count: 1879 },
        { status: 'validated', count: 1497 },
        { status: 'revision_requested', count: 51 },
        { status: 'rejected', count: 49 },
      ]),
    ).toEqual({ proposed: 3476, validated: 1497, sentBack: 51, rejected: 49, waiting: 1879 })
  })

  it('counts zero for a status no draft has', () => {
    expect(draftCohort([{ status: 'validated', count: 2 }])).toEqual({
      proposed: 2,
      validated: 2,
      sentBack: 0,
      rejected: 0,
      waiting: 0,
    })
  })

  it('counts a status it does not know among the drafts proposed, and nowhere else', () => {
    expect(draftCohort([{ status: 'archived', count: 3 }]).proposed).toBe(3)
  })

  it('shares the drafts settled out of those proposed: what waits is the rest of the strip', () => {
    const shares = cohortShares(
      draftCohort([
        { status: 'pending', count: 5 },
        { status: 'validated', count: 3 },
        { status: 'rejected', count: 2 },
      ]),
    )

    expect(shares.map(({ key, count, share }) => [key, count, share])).toEqual([
      ['validated', 3, 0.3],
      ['sentBack', 0, 0],
      ['rejected', 2, 0.2],
    ])
  })

  it('shares nothing when nothing was proposed', () => {
    expect(cohortShares(draftCohort([])).every(({ share }) => share === 0)).toBe(true)
  })
})
