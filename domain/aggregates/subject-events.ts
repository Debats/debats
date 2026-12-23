import * as S from 'effect/Schema'
import { eventDecoder } from '../events/decode-event'

/**
 * The subject is the root of one stream that also carries its positions,
 * its themes and its links to other subjects: everything a decision on a
 * subject needs. Statements have their own streams.
 */

const SubjectContent = S.Struct({
  title: S.String,
  slug: S.String,
  presentation: S.String,
  problem: S.String,
  pictureUrl: S.optional(S.String),
})
export type SubjectContent = S.Schema.Type<typeof SubjectContent>

export const SubjectAdded = S.Struct({ type: S.Literal('SubjectAdded'), payload: SubjectContent })

export const SubjectEdited = S.Struct({
  type: S.Literal('SubjectEdited'),
  payload: S.Struct({
    title: S.String,
    slug: S.String,
    presentation: S.String,
    problem: S.String,
  }),
})

const ThemeAssignment = S.Struct({ themeId: S.String, isPrimary: S.Boolean })
export type ThemeAssignmentPayload = S.Schema.Type<typeof ThemeAssignment>

/** The whole set of themes, replaced at once; at most one is primary */
export const SubjectThemesSet = S.Struct({
  type: S.Literal('SubjectThemesSet'),
  payload: S.Struct({ themes: S.Array(ThemeAssignment) }),
})

/** Links are symmetric: both subjects record the same link in their own stream */
export const SubjectLinked = S.Struct({
  type: S.Literal('SubjectLinked'),
  payload: S.Struct({ subjectId: S.String }),
})

export const SubjectUnlinked = S.Struct({
  type: S.Literal('SubjectUnlinked'),
  payload: S.Struct({ subjectId: S.String }),
})

const PositionContent = S.Struct({
  positionId: S.String,
  title: S.String,
  slug: S.String,
  description: S.String,
})
export type PositionContent = S.Schema.Type<typeof PositionContent>

export const PositionAdded = S.Struct({
  type: S.Literal('PositionAdded'),
  payload: PositionContent,
})

export const PositionEdited = S.Struct({
  type: S.Literal('PositionEdited'),
  payload: PositionContent,
})

/** The source disappears; its statements record their own move */
export const PositionMergedInto = S.Struct({
  type: S.Literal('PositionMergedInto'),
  payload: S.Struct({ sourceId: S.String, targetId: S.String }),
})

/** A position removed before the journal, without a known target */
export const PositionRemoved = S.Struct({
  type: S.Literal('PositionRemoved'),
  payload: S.Struct({ positionId: S.String }),
})

/**
 * Two positions of the subject judged against each other: held together, or
 * one against the other. The pair is named once, the smaller id first. A pair
 * nobody judged has no event, and reads as contradictory.
 */
export const PositionsJudged = S.Struct({
  type: S.Literal('PositionsJudged'),
  payload: S.Struct({ positionIds: S.Tuple(S.String, S.String), compatible: S.Boolean }),
})

export const SubjectDeleted = S.Struct({ type: S.Literal('SubjectDeleted'), payload: S.Struct({}) })

/**
 * What becomes of a position that goes to another subject, alone or with its
 * own: folded into a position of that subject, or, without `into`, carried
 * over as it is.
 */
export const PositionFate = S.Struct({
  positionId: S.String,
  /** A position of the subject that remains: an empty id is no position at all */
  into: S.optional(S.NonEmptyString),
})
export type PositionFate = S.Schema.Type<typeof PositionFate>

/** The subject disappears into another; its statements record their own move */
export const SubjectMergedInto = S.Struct({
  type: S.Literal('SubjectMergedInto'),
  payload: S.Struct({ targetId: S.String, positions: S.Array(PositionFate) }),
})

const Instant = S.String.pipe(S.filter((value) => !Number.isNaN(Date.parse(value))))

/**
 * A position carried over from another subject. It was added on that stream:
 * the event says by whom and when, which the move does not change.
 */
export const CarriedPosition = S.Struct({
  ...PositionContent.fields,
  createdBy: S.optional(S.String),
  createdAt: Instant,
})
export type CarriedPosition = S.Schema.Type<typeof CarriedPosition>

/** The subject took another in: the positions carried over are now its own, under the same ids */
export const SubjectAbsorbed = S.Struct({
  type: S.Literal('SubjectAbsorbed'),
  payload: S.Struct({ subjectId: S.String, positions: S.Array(CarriedPosition) }),
})

/**
 * The position left for another subject, as it is or folded into a position
 * there. Its slug is the address it had here, which now leads to it.
 */
export const PositionMovedToSubject = S.Struct({
  type: S.Literal('PositionMovedToSubject'),
  payload: S.Struct({ ...PositionFate.fields, slug: S.String, subjectId: S.String }),
})

/** The subject took a position of another one, under the same id */
export const PositionReceived = S.Struct({
  type: S.Literal('PositionReceived'),
  payload: S.Struct({ subjectId: S.String, position: CarriedPosition }),
})

/** The subject folded a position of another one into its own */
export const PositionFoldedIn = S.Struct({
  type: S.Literal('PositionFoldedIn'),
  payload: S.Struct({ subjectId: S.String, positionId: S.String, into: S.String }),
})

export const SubjectEvent = S.Union(
  SubjectAdded,
  SubjectEdited,
  SubjectThemesSet,
  SubjectLinked,
  SubjectUnlinked,
  PositionAdded,
  PositionEdited,
  PositionMergedInto,
  PositionRemoved,
  PositionsJudged,
  SubjectDeleted,
  SubjectMergedInto,
  SubjectAbsorbed,
  PositionMovedToSubject,
  PositionReceived,
  PositionFoldedIn,
)
export type SubjectEvent = S.Schema.Type<typeof SubjectEvent>

/** Reads a stored event as a subject event, or says why the journal is corrupt */
export const decodeSubjectEvent = eventDecoder(SubjectEvent)
