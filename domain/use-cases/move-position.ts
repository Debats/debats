import { Effect, pipe } from 'effect'
import * as S from 'effect/Schema'
import { followMovedPosition } from '../aggregates/joint-declaration'
import { followSubject } from '../aggregates/statement'
import { movePositionTo, receivePosition } from '../aggregates/subject'
import { PositionFate } from '../aggregates/subject-events'
import { EventStore } from '../events/event-store'
import { runUnitOfWork } from '../events/unit-of-work'
import { JointDeclarationRepository } from '../repositories/joint-declaration-repository'
import { StatementRepository } from '../repositories/statement-repository'
import { decideOnEachJointDeclaration } from './joint-declaration-stream'
import { allowedTo, decoded } from './preconditions'
import { closeReviewOfMerged } from './record-correction'
import { decideOnEachStatement } from './statement-stream'
import { decideOnSubject, subjectAsItStands, writtenPosition } from './subject-stream'
import { ContributorIdentity, Rejected } from './types'

const PositionMoveInput = S.Struct({
  /** The position, and the one it is folded into on the other subject, if any */
  ...PositionFate.fields,
  /** The subject it leaves, and the revision of its stream the page showed */
  sourceSubjectId: S.String,
  sourceRevision: S.Number,
  /** The subject it goes to, and the revision of its stream the page showed */
  targetSubjectId: S.String,
  targetRevision: S.Number,
})
type Move = S.Schema.Type<typeof PositionMoveInput>

/** What the move page sends: the position, its fate, and both subjects as it showed them */
export type PositionMove = S.Schema.Encoded<typeof PositionMoveInput>

type MovePositionParams = PositionMove & { contributor: ContributorIdentity | null }

/** Read side: which statements and joint declarations stand on the position */
const statements = Effect.serviceFunctions(StatementRepository)
const declarations = Effect.serviceFunctions(JointDeclarationRepository)

/** What stands on the position and goes with it */
interface Followers {
  statementIds: readonly string[]
  declarationIds: readonly string[]
}

/**
 * Takes a position to another subject, with every statement on it. Both
 * subjects record the move, and so does each statement and each joint
 * declaration that follows, in its own stream. The statements are read before
 * the transaction: one added in between would stay behind.
 */
export function movePositionUseCase(params: MovePositionParams) {
  return pipe(
    Effect.all({
      contributor: allowedTo(params.contributor, 'move_position', 'déplacer une position'),
      move: decoded(PositionMoveInput)(params),
    }),
    Effect.filterOrFail(
      ({ move }) => move.sourceSubjectId !== move.targetSubjectId,
      () => new Rejected('La position est déjà sur ce sujet.'),
    ),
    Effect.bind('statementIds', ({ move }) =>
      Effect.map(statements.findByPositionId(move.positionId), (standing) =>
        standing.map((statement) => statement.id),
      ),
    ),
    Effect.bind('declarationIds', ({ move }) => declarations.findIdsByPositionId(move.positionId)),
    Effect.flatMap(({ contributor, move, ...followers }) =>
      runUnitOfWork((events) => recordMove(events, contributor.id, move, followers)),
    ),
  )
}

function recordMove(
  events: EventStore,
  actorId: string,
  move: Move,
  { statementIds, declarationIds }: Followers,
) {
  const { positionId, into, sourceSubjectId, targetSubjectId } = move
  const settledOn = into ?? positionId
  return pipe(
    subjectAsItStands(events, sourceSubjectId, move.sourceRevision),
    Effect.flatMap((source) =>
      decideOnSubject(
        events,
        targetSubjectId,
        actorId,
        receivePosition(source.state, move),
        move.targetRevision,
      ),
    ),
    Effect.tap(() =>
      decideOnSubject(events, sourceSubjectId, actorId, movePositionTo(targetSubjectId, move)),
    ),
    Effect.tap(() =>
      decideOnEachStatement(
        events,
        statementIds,
        actorId,
        followSubject(targetSubjectId, () => settledOn),
      ),
    ),
    Effect.tap(() =>
      decideOnEachJointDeclaration(
        events,
        declarationIds,
        actorId,
        followMovedPosition(positionId, targetSubjectId, into),
      ),
    ),
    // Folded, the position is gone: the flags open on it go with it
    Effect.tap(() =>
      into
        ? closeReviewOfMerged(events, actorId, { type: 'position', id: positionId })
        : Effect.void,
    ),
    // Where the position now is: the caller leads the contributor to its page
    Effect.flatMap((target) =>
      Effect.map(writtenPosition(settledOn)(target), (position) => ({
        subject: target.state.subject,
        position,
      })),
    ),
  )
}
