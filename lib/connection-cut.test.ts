import { describe, expect, it } from 'vitest'
import { isConnectionCut } from './connection-cut'

describe('isConnectionCut', () => {
  it('knows a request that never got its answer', () => {
    expect(isConnectionCut(new TypeError('Failed to fetch'))).toBe(true)
    expect(isConnectionCut(new TypeError('Load failed'))).toBe(true)
  })

  it('does not take an error of the server for a cut', () => {
    expect(isConnectionCut(new Error('An error occurred in the Server Components render.'))).toBe(
      false,
    )
    expect(isConnectionCut('Failed to fetch')).toBe(false)
  })
})
