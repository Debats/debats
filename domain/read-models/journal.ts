import { dayKey } from '../value-objects/day'
import {
  ACT_OBJECTS,
  ActObject,
  DEEDS,
  Deed,
  ObjectDeeds,
  actKind,
  deedsByObject,
} from './activity-catalog'
import { ADMIN_JOURNAL_HREF } from './hrefs'

/**
 * The journal of the admin space: every act of contribution, the most recent
 * first, by day. What one contributor wrote at one instant is one command
 * (`runUnitOfWork` dates every fact of a command alike) and reads as one
 * entry. A day too heavy to be read line by line is folded, and opens alone.
 */

export interface JournalParams {
  qui?: string
  quoi?: string
  acte?: string
  jour?: string
  page?: string
}

export interface JournalView {
  /** The contributor whose acts are read; everyone's without */
  actorId: string | null
  object: ActObject | null
  deed: Deed | null
  /** The one day opened; the days by pages without */
  day: string | null
  page: number
}

const OBJECT_PARAMS: Record<ActObject, string> = {
  statement: 'prises-de-position',
  joint_declaration: 'declarations-communes',
  public_figure: 'personnalites',
  figure_occupations: 'metiers-des-personnalites',
  membership: 'affiliations',
  organisation: 'organisations',
  subject: 'sujets',
  position: 'positions',
  judgement: 'positions-jugees',
  argument: 'arguments',
  theme: 'thematiques',
  occupation: 'liste-des-metiers',
  confirmation: 'confirmations',
  flag: 'signalements',
  invitation: 'invitations',
}

const DEED_PARAMS: Record<Deed, string> = {
  added: 'ajouts',
  edited: 'modifications',
  removed: 'retraits',
}

/** A day of the calendar, written `2026-11-24` */
const isDay = (raw: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(raw) &&
  !Number.isNaN(Date.parse(`${raw}T00:00:00Z`)) &&
  new Date(`${raw}T00:00:00Z`).toISOString().startsWith(raw)

/** A contributor's id is a UUID: anything else names nobody, and must not reach the database */
const isId = (raw: string): boolean =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(raw)

const pageOf = (raw: string | undefined): number => {
  const page = Number(raw)
  return Number.isInteger(page) && page > 1 ? page : 1
}

/** What an address asks of the journal; what it cannot read is as if not asked */
export const parseJournalView = ({ qui, quoi, acte, jour, page }: JournalParams): JournalView => ({
  actorId: qui && isId(qui) ? qui : null,
  object: ACT_OBJECTS.find((object) => OBJECT_PARAMS[object] === quoi) ?? null,
  deed: DEEDS.find((deed) => DEED_PARAMS[deed] === acte) ?? null,
  day: jour && isDay(jour) ? jour : null,
  page: pageOf(page),
})

/** The address of a view of the journal: only what is chosen is written */
export function journalHref({ actorId, object, deed, day, page }: Partial<JournalView>): string {
  const query = new URLSearchParams()
  if (actorId) query.set('qui', actorId)
  if (object) query.set('quoi', OBJECT_PARAMS[object])
  if (deed) query.set('acte', DEED_PARAMS[deed])
  if (day) query.set('jour', day)
  if (page && page > 1) query.set('page', String(page))
  const written = query.toString()
  return written ? `${ADMIN_JOURNAL_HREF}?${written}` : ADMIN_JOURNAL_HREF
}

/** An act, as the journal holds it */
export interface RecordedAct {
  id: number
  type: string
  streamType: string
  streamId: string
  /** Who did it; nobody for what the site wrote by itself */
  actorId: string | null
  at: Date
  payload: unknown
}

/** A gain of reputation, as the journal holds it */
export interface RecordedGrant {
  actorId: string | null
  at: Date
  amount: number
}

/** What one contributor did at one instant: the acts of one command */
export interface JournalEntry {
  key: string
  at: Date
  actorId: string | null
  /** In the order the command wrote them */
  acts: RecordedAct[]
  /** The reputation the command granted its author */
  gained: number
}

const commandKey = ({ actorId, at }: { actorId: string | null; at: Date }): string =>
  `${actorId ?? ''}@${at.getTime()}`

/** The acts gathered by command, the most recent command first, with what each one earned */
export function entriesOf(
  acts: readonly RecordedAct[],
  grants: readonly RecordedGrant[],
): JournalEntry[] {
  const gained = new Map<string, number>()
  for (const grant of grants) {
    const key = commandKey(grant)
    gained.set(key, (gained.get(key) ?? 0) + grant.amount)
  }

  const entries = new Map<string, JournalEntry>()
  for (const recorded of [...acts].sort((a, b) => a.id - b.id)) {
    const key = commandKey(recorded)
    const entry = entries.get(key) ?? {
      key,
      at: recorded.at,
      actorId: recorded.actorId,
      acts: [],
      gained: gained.get(key) ?? 0,
    }
    entries.set(key, { ...entry, acts: [...entry.acts, recorded] })
  }

  return Array.from(entries.values()).sort(
    (a, b) => b.acts[b.acts.length - 1].id - a.acts[a.acts.length - 1].id,
  )
}

/** The entries under the day of the site they fall on, in the order given */
export function entriesByDay(entries: readonly JournalEntry[]): Map<string, JournalEntry[]> {
  const byDay = new Map<string, JournalEntry[]>()
  for (const entry of entries) {
    const day = dayKey(entry.at)
    byDay.set(day, [...(byDay.get(day) ?? []), entry])
  }
  return byDay
}

/** How many events of one type a day holds */
export interface DayTypeTally {
  day: string
  type: string
  count: number
}

export interface JournalDay {
  day: string
  count: number
  /** Too heavy to be read line by line: the day says what it holds, and opens alone */
  folded: boolean
  deeds: ObjectDeeds[]
}

/** Beyond this many acts a day is folded */
export const FOLD_ABOVE = 60
export const DAYS_PER_PAGE = 14
/** A day opened alone reads by pages of this many acts */
export const ACTS_PER_PAGE = 200

/** The days something was done on, the most recent first, each with what it holds */
export function journalDays(tallies: readonly DayTypeTally[]): JournalDay[] {
  const byDay = new Map<string, DayTypeTally[]>()
  for (const tally of tallies) {
    if (!actKind(tally.type)) continue
    byDay.set(tally.day, [...(byDay.get(tally.day) ?? []), tally])
  }
  return Array.from(byDay, ([day, ofDay]) => {
    const count = ofDay.reduce((sum, tally) => sum + tally.count, 0)
    return { day, count, folded: count > FOLD_ABOVE, deeds: deedsByObject(ofDay) }
  }).sort((a, b) => (a.day < b.day ? 1 : -1))
}

/** The days that hold the most acts, the heaviest first, the most recent of equals first */
export const busiestDays = (days: readonly JournalDay[], limit: number): JournalDay[] =>
  [...days].sort((a, b) => b.count - a.count || (a.day < b.day ? 1 : -1)).slice(0, limit)

/** One page of days, and whether older ones are left */
export function pageOfDays(
  days: readonly JournalDay[],
  page: number,
): { days: JournalDay[]; more: boolean } {
  const start = (page - 1) * DAYS_PER_PAGE
  return {
    days: days.slice(start, start + DAYS_PER_PAGE),
    more: days.length > start + DAYS_PER_PAGE,
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const written = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() !== '' ? value : null

/** What the act named, when it wrote a title or a name: a payload is read as it comes */
export const payloadLabel = (payload: unknown): string | null =>
  isRecord(payload) ? (written(payload.title) ?? written(payload.name)) : null

/** The words a statement quotes, when the act wrote some */
export const quoteOf = (payload: unknown): string | null =>
  isRecord(payload) && isRecord(payload.content) ? written(payload.content.quote) : null

const REVIEW_STREAM_TYPE = 'review'

/**
 * The entity an act is about, to be named: its own stream, except for a
 * review, whose stream stands under the id of what is reviewed and whose
 * events do not all say what kind that is.
 */
export function entityOf(recorded: RecordedAct): { type: string; id: string } | null {
  if (recorded.streamType !== REVIEW_STREAM_TYPE) {
    return { type: recorded.streamType, id: recorded.streamId }
  }
  const type = isRecord(recorded.payload) ? written(recorded.payload.entityType) : null
  return type ? { type, id: recorded.streamId } : null
}
