import { describe, it, expect } from 'vitest'
import { EVERYONE, OTHERS, one } from './activity-who'
import {
  ACTS_PER_PAGE,
  DAYS_PER_PAGE,
  FOLD_ABOVE,
  RecordedAct,
  busiestDays,
  entriesByDay,
  entriesOf,
  journalDays,
  journalHref,
  pageOfDays,
  parseJournalView,
  payloadLabel,
  quoteOf,
  entityOf,
} from './journal'

/** A contributor's id, as an address carries it */
const ALMA = '6f1c2b9e-3a47-4d0c-9c1e-2b7a5d4e8f10'

const act = (id: number, at: string, overrides: Partial<RecordedAct> = {}): RecordedAct => ({
  id,
  type: 'StatementAdded',
  streamType: 'statement',
  streamId: `stream-${id}`,
  actorId: 'alma',
  at: new Date(at),
  payload: {},
  ...overrides,
})

describe('the view of the journal', () => {
  it('shows everything on its first page when the address says nothing', () => {
    expect(parseJournalView({})).toEqual({
      who: EVERYONE,
      object: null,
      deed: null,
      day: null,
      page: 1,
    })
  })

  it('reads who, on what, which nature, which day and which page', () => {
    expect(
      parseJournalView({
        qui: ALMA,
        quoi: 'prises-de-position',
        acte: 'ajouts',
        jour: '2026-11-24',
        page: '3',
      }),
    ).toEqual({
      who: one(ALMA),
      object: 'statement',
      deed: 'added',
      day: '2026-11-24',
      page: 3,
    })
  })

  it('ignores what it cannot read', () => {
    expect(
      parseJournalView({ quoi: 'licornes', acte: 'miracles', jour: 'hier', page: '-2' }),
    ).toEqual({ who: EVERYONE, object: null, deed: null, day: null, page: 1 })
  })

  it('refuses a day that is no day of the calendar', () => {
    expect(parseJournalView({ jour: '2026-13-45' }).day).toBeNull()
  })

  it('writes an address that reads back as the same view', () => {
    const view = parseJournalView({
      qui: ALMA,
      quoi: 'affiliations',
      acte: 'retraits',
      jour: '2026-11-24',
      page: '2',
    })

    const href = journalHref(view)

    expect(href).toBe(
      `/admin/journal?qui=${ALMA}&quoi=affiliations&acte=retraits&jour=2026-11-24&page=2`,
    )
    const params = Object.fromEntries(new URL(href, 'https://debats.co').searchParams)
    expect(parseJournalView(params)).toEqual(view)
  })

  it('reads everyone but who reads the journal, and writes it back', () => {
    const view = parseJournalView({ qui: 'sauf-moi', quoi: 'sujets' })

    expect(view.who).toEqual(OTHERS)
    expect(journalHref(view)).toBe('/admin/journal?qui=sauf-moi&quoi=sujets')
  })

  it('writes nothing for what is not chosen, nor for the first page', () => {
    expect(journalHref({})).toBe('/admin/journal')
    expect(journalHref({ who: EVERYONE, page: 1 })).toBe('/admin/journal')
  })
})

describe('the entries of the journal', () => {
  it('gathers what one contributor did at one instant: one command, one entry', () => {
    const entries = entriesOf(
      [
        act(3, '2026-11-29T18:09:23.916Z'),
        act(2, '2026-11-29T18:09:23.916Z', { type: 'ArgumentAdded' }),
        act(1, '2026-11-29T18:09:23.226Z', { type: 'OrganisationAdded' }),
      ],
      [],
    )

    expect(entries.map((entry) => entry.acts.map(({ id }) => id))).toEqual([[2, 3], [1]])
  })

  it('reads the most recent entry first', () => {
    const entries = entriesOf([act(1, '2026-11-28T10:00:00Z'), act(2, '2026-11-29T10:00:00Z')], [])

    expect(entries.map((entry) => entry.acts[0].id)).toEqual([2, 1])
  })

  it('keeps apart what two contributors did at the same instant', () => {
    const entries = entriesOf(
      [act(1, '2026-11-29T10:00:00Z'), act(2, '2026-11-29T10:00:00Z', { actorId: 'bruno' })],
      [],
    )

    expect(entries).toHaveLength(2)
  })

  it('gives an entry the reputation its command granted', () => {
    const [entry] = entriesOf(
      [act(1, '2026-11-29T10:00:00Z')],
      [
        { actorId: 'alma', at: new Date('2026-11-29T10:00:00Z'), amount: 50 },
        { actorId: 'alma', at: new Date('2026-11-29T10:00:00Z'), amount: 1 },
        { actorId: 'alma', at: new Date('2026-11-29T11:00:00Z'), amount: 50 },
        { actorId: 'bruno', at: new Date('2026-11-29T10:00:00Z'), amount: 50 },
      ],
    )

    expect(entry.gained).toBe(51)
  })

  it('files the entries under the day of the site they fall on', () => {
    // 23:30 UTC is already the next day in Paris
    const byDay = entriesByDay(
      entriesOf([act(2, '2026-11-29T23:30:00Z'), act(1, '2026-11-29T12:00:00Z')], []),
    )

    expect(Array.from(byDay.keys())).toEqual(['2026-11-30', '2026-11-29'])
  })
})

describe('the days of the journal', () => {
  it('counts the acts of each day, the most recent day first', () => {
    const days = journalDays([
      { day: '2026-11-28', type: 'StatementAdded', count: 2 },
      { day: '2026-11-29', type: 'StatementAdded', count: 1 },
      { day: '2026-11-28', type: 'PublicFigureEdited', count: 3 },
    ])

    expect(days.map(({ day, count }) => [day, count])).toEqual([
      ['2026-11-29', 1],
      ['2026-11-28', 5],
    ])
    expect(days[1].deeds.map(({ object }) => object)).toEqual(['public_figure', 'statement'])
  })

  it('folds a day too heavy to be read line by line', () => {
    const [light, heavy] = journalDays([
      { day: '2026-11-25', type: 'StatementAdded', count: FOLD_ABOVE },
      { day: '2026-11-24', type: 'StatementAdded', count: FOLD_ABOVE + 1 },
    ])

    expect(light.folded).toBe(false)
    expect(heavy.folded).toBe(true)
  })

  it('leaves the echoes out of a day', () => {
    expect(journalDays([{ day: '2026-11-24', type: 'ReputationGranted', count: 9 }])).toEqual([])
  })

  it('ranks the heaviest days, the most recent of equals first', () => {
    const days = journalDays([
      { day: '2026-11-23', type: 'StatementAdded', count: 3 },
      { day: '2026-11-24', type: 'StatementAdded', count: 9 },
      { day: '2026-11-25', type: 'StatementAdded', count: 3 },
    ])

    expect(busiestDays(days, 2).map(({ day }) => day)).toEqual(['2026-11-24', '2026-11-25'])
  })

  it('turns the days by pages, and says when more are left', () => {
    const days = journalDays(
      Array.from({ length: DAYS_PER_PAGE + 1 }, (_, index) => ({
        day: `2026-10-${String(index + 1).padStart(2, '0')}`,
        type: 'StatementAdded',
        count: 1,
      })),
    )

    expect(pageOfDays(days, 1).days).toHaveLength(DAYS_PER_PAGE)
    expect(pageOfDays(days, 1).more).toBe(true)
    expect(pageOfDays(days, 2).days.map(({ day }) => day)).toEqual(['2026-10-01'])
    expect(pageOfDays(days, 2).more).toBe(false)
  })

  it('reads a day open by pages of acts', () => {
    expect(ACTS_PER_PAGE).toBeGreaterThan(FOLD_ABOVE)
  })
})

describe('what an act carries', () => {
  it('names what the act wrote, by its title or its name', () => {
    expect(payloadLabel({ title: 'Pour', slug: 'pour' })).toBe('Pour')
    expect(payloadLabel({ name: 'Ministre' })).toBe('Ministre')
  })

  it('names nothing when the act wrote no name', () => {
    expect(payloadLabel({ subjectId: 'abc' })).toBeNull()
    expect(payloadLabel(null)).toBeNull()
    expect(payloadLabel({ title: '  ' })).toBeNull()
  })

  it('reads the words a statement quotes', () => {
    expect(
      quoteOf({ content: { kind: 'declaration', quote: 'Nous avons besoin de stabilité.' } }),
    ).toBe('Nous avons besoin de stabilité.')
  })

  it('reads no words in a statement that quotes none, nor in anything else', () => {
    expect(quoteOf({ content: { kind: 'vote' } })).toBeNull()
    expect(quoteOf({ title: 'Pour' })).toBeNull()
  })

  it('reads the entity a review speaks of: the stream is the entity', () => {
    expect(
      entityOf(
        act(1, '2026-11-29T10:00:00Z', {
          type: 'Confirmed',
          streamType: 'review',
          streamId: 'statement-1',
          payload: { entityType: 'statement' },
        }),
      ),
    ).toEqual({ type: 'statement', id: 'statement-1' })
  })

  it('reads the entity of any other act as its own stream', () => {
    expect(entityOf(act(1, '2026-11-29T10:00:00Z', { streamId: 's1' }))).toEqual({
      type: 'statement',
      id: 's1',
    })
  })

  it('knows no entity for a review that does not say what it speaks of', () => {
    expect(
      entityOf(
        act(1, '2026-11-29T10:00:00Z', {
          type: 'FlagsSettled',
          streamType: 'review',
          payload: {},
        }),
      ),
    ).toBeNull()
  })
})
