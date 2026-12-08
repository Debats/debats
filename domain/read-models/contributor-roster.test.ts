import { describe, it, expect } from 'vitest'
import { Rank } from '../reputation/permissions'
import {
  Account,
  activeDays,
  contributorsHref,
  countActive,
  pendingInvitations,
  rosterOf,
  waitingDays,
} from './contributor-roster'

const account = (id: string, overrides: Partial<Account> = {}): Account => ({
  id,
  name: id,
  reputation: 0,
  joinedAt: new Date('2026-03-12T10:00:00Z'),
  ...overrides,
})

const NOTHING = { counts: [], lastActs: [], dayCounts: [] }
const DAYS = { first: '2026-11-28', last: '2026-11-30' }

describe('the roster of the contributors', () => {
  it('gives each account its rank, its acts of the period and the last thing it did', () => {
    const [row] = rosterOf(
      [account('alma', { reputation: 12_000 })],
      {
        counts: [{ actorId: 'alma', count: 7 }],
        lastActs: [{ actorId: 'alma', at: new Date('2026-11-30T09:00:00Z') }],
        dayCounts: [{ actorId: 'alma', day: '2026-11-29', count: 7 }],
      },
      DAYS,
    )

    expect(row).toMatchObject({
      id: 'alma',
      rank: Rank.Idealiste,
      acts: 7,
      lastActAt: new Date('2026-11-30T09:00:00Z'),
    })
    expect(row.series).toEqual([
      { day: '2026-11-28', count: 0 },
      { day: '2026-11-29', count: 7 },
      { day: '2026-11-30', count: 0 },
    ])
  })

  it('keeps an account that did nothing, with no last act', () => {
    const [row] = rosterOf([account('bruno')], NOTHING, DAYS)

    expect(row).toMatchObject({ acts: 0, lastActAt: null })
    expect(row.series.every(({ count }) => count === 0)).toBe(true)
  })

  it('reads the busiest account first, then the highest reputation', () => {
    const rows = rosterOf(
      [
        account('quiet', { reputation: 500 }),
        account('busy', { reputation: 10 }),
        account('known', { reputation: 9_000 }),
      ],
      { ...NOTHING, counts: [{ actorId: 'busy', count: 3 }] },
      DAYS,
    )

    expect(rows.map(({ id }) => id)).toEqual(['busy', 'known', 'quiet'])
  })

  it('does not credit an account with what the site wrote by itself', () => {
    const [row] = rosterOf(
      [account('alma')],
      { ...NOTHING, counts: [{ actorId: null, count: 4 }] },
      DAYS,
    )

    expect(row.acts).toBe(0)
  })

  it('counts who did something in the period', () => {
    const rows = rosterOf(
      [account('alma'), account('bruno')],
      { ...NOTHING, counts: [{ actorId: 'alma', count: 1 }] },
      DAYS,
    )

    expect(countActive(rows)).toBe(1)
  })

  it('counts the days an account did something on', () => {
    expect(
      activeDays([
        { day: '2026-11-28', count: 0 },
        { day: '2026-11-29', count: 7 },
        { day: '2026-11-30', count: 1 },
      ]),
    ).toBe(2)
  })
})

describe('the address of the roster', () => {
  it('writes only what is not the default', () => {
    expect(contributorsHref({ period: 'month' })).toBe('/admin/contributeurs')
    expect(contributorsHref({ period: 'week', actorId: 'alma' })).toBe(
      '/admin/contributeurs?periode=7j&qui=alma',
    )
  })
})

describe('the invitations nobody answered', () => {
  const invitation = (id: string, createdAt: string, sentAt = createdAt) => ({
    id,
    inviterId: 'alma',
    inviteeName: `Invité·e ${id}`,
    status: 'pending' as const,
    createdAt: new Date(createdAt),
    sentAt: new Date(sentAt),
  })
  const today = new Date('2026-12-01T10:00:00Z')

  it('reads the most recent first, with who invited and since how many days', () => {
    const pending = pendingInvitations(
      [invitation('old', '2026-04-16T10:00:00Z'), invitation('new', '2026-11-30T23:07:00Z')],
      new Map([['alma', 'Alma D.']]),
      today,
    )

    expect(pending).toEqual([
      {
        id: 'new',
        inviteeName: 'Invité·e new',
        inviterName: 'Alma D.',
        invitedAt: new Date('2026-11-30T23:07:00Z'),
        resentAt: null,
        waiting: 0,
        expired: false,
      },
      {
        id: 'old',
        inviteeName: 'Invité·e old',
        inviterName: 'Alma D.',
        invitedAt: new Date('2026-04-16T10:00:00Z'),
        resentAt: null,
        waiting: 229,
        expired: true,
      },
    ])
  })

  it('counts the wait in days of the site, not in hours', () => {
    // Sent at 23:07 UTC, that is 00:07 the next day in Paris
    expect(waitingDays(new Date('2026-11-30T23:07:00Z'), today)).toBe(0)
    expect(waitingDays(new Date('2026-11-30T12:00:00Z'), today)).toBe(1)
  })

  it('waits since the first invitation, but expires seven days after it was last sent', () => {
    const [pending] = pendingInvitations(
      [invitation('resent', '2026-04-16T10:00:00Z', '2026-11-28T10:00:00Z')],
      new Map(),
      today,
    )

    expect(pending).toMatchObject({
      invitedAt: new Date('2026-04-16T10:00:00Z'),
      resentAt: new Date('2026-11-28T10:00:00Z'),
      waiting: 229,
      expired: false,
    })
  })

  it('does not name an inviter the site has no name for', () => {
    const [pending] = pendingInvitations(
      [invitation('new', '2026-11-30T12:00:00Z')],
      new Map(),
      today,
    )

    expect(pending.inviterName).toBeNull()
  })
})
