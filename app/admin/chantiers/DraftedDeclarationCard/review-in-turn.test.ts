import { describe, expect, it, vi } from 'vitest'
import type { ActionResult } from '../../../actions/validate-draft-action'
import { reviewInTurn } from './review-in-turn'

const accepted: ActionResult = { success: true }
const refused = (error: string): ActionResult => ({ success: false, error })
const cut = () => new TypeError('Failed to fetch')
const noWait = () => Promise.resolve()

describe('reviewInTurn', () => {
  it('reviews the drafts one after the other, telling how many are settled after each', async () => {
    const reviewed: string[] = []
    const onSettled = vi.fn()

    const result = await reviewInTurn(
      ['a', 'b', 'c'],
      (draftId) => {
        reviewed.push(draftId)
        return Promise.resolve(accepted)
      },
      { onSettled, wait: noWait },
    )

    expect(reviewed).toEqual(['a', 'b', 'c'])
    expect(onSettled.mock.calls).toEqual([[1], [2], [3]])
    expect(result).toEqual({ outcome: 'done', settled: 3 })
  })

  it('stops at the first draft refused, the ones before it staying settled', async () => {
    const reviewed: string[] = []

    const result = await reviewInTurn(
      ['a', 'b', 'c'],
      (draftId) => {
        reviewed.push(draftId)
        return Promise.resolve(draftId === 'b' ? refused('Données manquantes.') : accepted)
      },
      { onSettled: () => {}, wait: noWait },
    )

    expect(reviewed).toEqual(['a', 'b'])
    expect(result).toEqual({
      outcome: 'refused',
      settled: 1,
      stoppedAt: 'b',
      error: 'Données manquantes.',
    })
  })

  it('tries a draft again when the connection was cut, after a pause, and goes on', async () => {
    const reviewed: string[] = []
    const wait = vi.fn(noWait)
    let cutOnce = false

    const result = await reviewInTurn(
      ['a', 'b'],
      (draftId) => {
        reviewed.push(draftId)
        if (draftId === 'a' && !cutOnce) {
          cutOnce = true
          return Promise.reject(cut())
        }
        return Promise.resolve(accepted)
      },
      { onSettled: () => {}, wait },
    )

    expect(reviewed).toEqual(['a', 'a', 'b'])
    expect(wait).toHaveBeenCalledOnce()
    expect(result).toEqual({ outcome: 'done', settled: 2 })
  })

  it('stops after three cuts on the same draft, telling how many were settled before it', async () => {
    let tries = 0

    const result = await reviewInTurn(
      ['a', 'b', 'c'],
      (draftId) => {
        if (draftId === 'b') {
          tries += 1
          return Promise.reject(cut())
        }
        return Promise.resolve(accepted)
      },
      { onSettled: () => {}, wait: noWait },
    )

    expect(tries).toBe(3)
    expect(result).toEqual({ outcome: 'cut', settled: 1, stoppedAt: 'b' })
  })

  it('does not try again a review that failed on the server: the error is no cut', async () => {
    let tries = 0

    const reviewing = reviewInTurn(
      ['a'],
      () => {
        tries += 1
        return Promise.reject(new Error('An error occurred in the Server Components render.'))
      },
      { onSettled: () => {}, wait: noWait },
    )

    await expect(reviewing).rejects.toThrow('Server Components render')
    expect(tries).toBe(1)
  })
})
