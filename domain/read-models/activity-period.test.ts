import { describe, it, expect } from 'vitest'
import {
  activityHref,
  periodPhrase,
  busiestDay,
  chartBuckets,
  dailySeries,
  parseActivityPeriod,
  parseActivityView,
  periodQuery,
  periodStart,
  quietDays,
} from './activity-period'

describe('the period of the activity', () => {
  it('reads thirty days when the address says nothing, or says anything else', () => {
    expect(parseActivityPeriod(undefined)).toBe('month')
    expect(parseActivityPeriod('hier')).toBe('month')
  })

  it('reads the week and the whole history from the address', () => {
    expect(parseActivityPeriod('7j')).toBe('week')
    expect(parseActivityPeriod('tout')).toBe('all')
  })

  it('writes in the address only what is not the default', () => {
    expect(periodQuery('month')).toBeUndefined()
    expect(periodQuery('week')).toBe('7j')
    expect(periodQuery('all')).toBe('tout')
  })

  it('leads to the home of the admin space, read over the period', () => {
    expect(activityHref({ period: 'month', withoutMe: false })).toBe('/admin')
    expect(activityHref({ period: 'week', withoutMe: false })).toBe('/admin?periode=7j')
  })

  it('reads everyone unless the address leaves out who reads it', () => {
    expect(parseActivityView({})).toEqual({ period: 'month', withoutMe: false })
    expect(parseActivityView({ qui: 'personne' }).withoutMe).toBe(false)
    expect(parseActivityView({ periode: '7j', qui: 'sauf-moi' })).toEqual({
      period: 'week',
      withoutMe: true,
    })
  })

  it('writes an address that reads back as the same view', () => {
    expect(activityHref({ period: 'month', withoutMe: true })).toBe('/admin?qui=sauf-moi')
    expect(activityHref({ period: 'all', withoutMe: true })).toBe(
      '/admin?periode=tout&qui=sauf-moi',
    )
  })

  it('ends a sentence', () => {
    expect(periodPhrase('week')).toBe('sur 7 jours')
    expect(periodPhrase('all')).toBe('depuis le début')
  })

  it('starts a week six days before today, so that today is its seventh day', () => {
    expect(periodStart('week', new Date('2026-12-01T10:00:00Z'))).toBe('2026-11-25')
  })

  it('starts thirty days twenty-nine days before today', () => {
    expect(periodStart('month', new Date('2026-12-01T10:00:00Z'))).toBe('2026-11-02')
  })

  it('counts the days as the site lives them, in Paris', () => {
    // 23:30 UTC on 30 November is already 1 December in Paris
    expect(periodStart('week', new Date('2026-11-30T23:30:00Z'))).toBe('2026-11-25')
  })

  it('has no start for the whole history', () => {
    expect(periodStart('all', new Date('2026-12-01T10:00:00Z'))).toBeNull()
  })
})

describe('a series of days', () => {
  it('gives every day from the first to the last its count, zero for a day without any', () => {
    expect(dailySeries([{ day: '2026-11-29', count: 3 }], '2026-11-28', '2026-11-30')).toEqual([
      { day: '2026-11-28', count: 0 },
      { day: '2026-11-29', count: 3 },
      { day: '2026-11-30', count: 0 },
    ])
  })

  it('crosses a month', () => {
    expect(dailySeries([], '2026-11-30', '2026-12-01').map(({ day }) => day)).toEqual([
      '2026-11-30',
      '2026-12-01',
    ])
  })

  it('is empty when the last day comes before the first', () => {
    expect(dailySeries([], '2026-12-02', '2026-12-01')).toEqual([])
  })

  it('names its busiest day, the earliest of equals', () => {
    const series = dailySeries(
      [
        { day: '2026-11-28', count: 4 },
        { day: '2026-11-30', count: 4 },
      ],
      '2026-11-28',
      '2026-11-30',
    )
    expect(busiestDay(series)).toEqual({ day: '2026-11-28', count: 4 })
  })

  it('has no busiest day when nothing happened', () => {
    expect(busiestDay(dailySeries([], '2026-11-28', '2026-11-30'))).toBeNull()
  })

  it('counts its days without anything', () => {
    expect(
      quietDays(dailySeries([{ day: '2026-11-29', count: 3 }], '2026-11-28', '2026-11-30')),
    ).toBe(2)
  })
})

describe('the bars of a chart', () => {
  it('draws one bar a day up to forty-five days', () => {
    const series = dailySeries([{ day: '2026-11-02', count: 2 }], '2026-11-01', '2026-11-30')

    const bars = chartBuckets(series)

    expect(bars).toHaveLength(30)
    expect(bars[1]).toEqual({ from: '2026-11-02', to: '2026-11-02', count: 2 })
  })

  it('draws one bar a week beyond, the last one as short as what is left', () => {
    const series = dailySeries(
      [
        { day: '2026-10-01', count: 1 },
        { day: '2026-10-07', count: 2 },
        { day: '2026-11-19', count: 5 },
      ],
      '2026-10-01',
      '2026-11-19',
    )

    const bars = chartBuckets(series)

    expect(bars).toHaveLength(8)
    expect(bars[0]).toEqual({ from: '2026-10-01', to: '2026-10-07', count: 3 })
    expect(bars[7]).toEqual({ from: '2026-11-19', to: '2026-11-19', count: 5 })
  })
})
