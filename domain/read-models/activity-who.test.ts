import { describe, it, expect } from 'vitest'
import { EVERYONE, OTHERS, actorsOf, one, parseWho, whoQuery } from './activity-who'

const ALMA = '6f1c2b9e-3a47-4d0c-9c1e-2b7a5d4e8f10'
const READER = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d'

describe('whose activity is read', () => {
  it('reads everyone when the address says nothing', () => {
    expect(parseWho(undefined)).toEqual(EVERYONE)
  })

  it('reads one contributor by her id, and everyone but the reader', () => {
    expect(parseWho(ALMA)).toEqual(one(ALMA))
    expect(parseWho('sauf-moi')).toEqual(OTHERS)
  })

  it('reads everyone in what is not the id of a contributor: it would reach the database', () => {
    expect(parseWho('alma')).toEqual(EVERYONE)
    expect(parseWho("x' OR 1=1 --")).toEqual(EVERYONE)
  })

  it('writes in an address what reads back the same, and nothing for everyone', () => {
    expect(whoQuery(EVERYONE)).toBeUndefined()
    expect(parseWho(whoQuery(OTHERS))).toEqual(OTHERS)
    expect(parseWho(whoQuery(one(ALMA)))).toEqual(one(ALMA))
  })

  it('keeps the acts of one contributor, or leaves out those of the reader', () => {
    expect(actorsOf(EVERYONE, READER)).toEqual({ actorId: null, exceptActorId: null })
    expect(actorsOf(one(ALMA), READER)).toEqual({ actorId: ALMA, exceptActorId: null })
    expect(actorsOf(OTHERS, READER)).toEqual({ actorId: null, exceptActorId: READER })
  })
})
