import { describe, it, expect } from 'vitest'
import {
  ACT_CATALOG,
  ACT_TYPES,
  actKind,
  actTypes,
  deedsByObject,
  objectLabel,
} from './activity-catalog'

describe('the catalogue of the acts', () => {
  it('reads an act a contributor decided as what it was done on and how', () => {
    expect(actKind('StatementAdded')).toEqual({
      object: 'statement',
      deed: 'added',
      phrase: 'a ajouté une prise de position',
    })
  })

  it('reads no act in what only follows from another: a gain, a cascade', () => {
    expect(actKind('ReputationGranted')).toBeNull()
    expect(actKind('StatementMoved')).toBeNull()
    expect(actKind('ArgumentAbsorbed')).toBeNull()
  })

  it('counts a signature once, by the statement it makes', () => {
    expect(actKind('SignatoryAdded')).toBeNull()
  })

  it('reads no act in a type the journal does not know', () => {
    expect(actKind('SomethingElse')).toBeNull()
  })

  it('lists the types that are acts, and only those', () => {
    expect(ACT_TYPES).toContain('StatementAdded')
    expect(ACT_TYPES).not.toContain('ReputationGranted')
    expect(ACT_TYPES).toHaveLength(Object.values(ACT_CATALOG).filter((kind) => kind).length)
  })

  it('says every act as what follows the name of who did it', () => {
    for (const type of ACT_TYPES) expect(actKind(type)?.phrase).toMatch(/^a /)
  })
})

describe('the types of a filter', () => {
  it('gives every act without a filter', () => {
    expect(actTypes({})).toEqual(ACT_TYPES)
  })

  it('keeps the acts on one kind of object', () => {
    expect(actTypes({ object: 'argument' })).toEqual([
      'ArgumentAdded',
      'ArgumentRenamed',
      'ArgumentMergedInto',
      'ArgumentDeleted',
    ])
  })

  it('keeps the acts of one nature', () => {
    expect(actTypes({ object: 'argument', deed: 'removed' })).toEqual([
      'ArgumentMergedInto',
      'ArgumentDeleted',
    ])
  })
})

describe('what was done, by kind of object', () => {
  it('sums the acts of each object by nature, the busiest object first', () => {
    const rows = deedsByObject([
      { type: 'StatementAdded', count: 5 },
      { type: 'StatementEdited', count: 2 },
      { type: 'StatementJoinedDeclaration', count: 1 },
      { type: 'StatementDeleted', count: 1 },
      { type: 'PublicFigureAdded', count: 20 },
    ])

    expect(rows).toEqual([
      { object: 'public_figure', added: 20, edited: 0, removed: 0, total: 20 },
      { object: 'statement', added: 5, edited: 3, removed: 1, total: 9 },
    ])
  })

  it('leaves out what is no act', () => {
    expect(deedsByObject([{ type: 'ReputationGranted', count: 12 }])).toEqual([])
  })

  it('names each kind of object', () => {
    expect(objectLabel('statement')).toBe('Prises de position')
  })
})
