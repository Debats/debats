import { describe, it, expect } from 'vitest'
import { Either, Effect, Layer } from 'effect'
import {
  jointDeclarationPublished,
  jointDeclarationStream,
  positionTaken,
} from '../aggregates/joint-declaration'
import { flagged, reviewStream } from '../aggregates/review'
import { statementAdded, statementStream } from '../aggregates/statement'
import { sameNameOnDestination } from '../aggregates/subject'
import { createStatement } from '../entities/entity-test-helpers'
import { declarationContent, publicFigureAuthor } from '../entities/statement'
import { RunUnitOfWork } from '../events/unit-of-work'
import { JointDeclarationRepository } from '../repositories/joint-declaration-repository'
import { StatementRepository } from '../repositories/statement-repository'
import { runWith } from './command-test-helpers'
import { fakeJointDeclarationRepo, sampleJointDeclaration } from './joint-declaration-test-helpers'
import { movePositionUseCase } from './move-position'
import { EDITED_MEANWHILE } from './run-command'
import { journalWithSubjects, samplePosition, sampleSubject } from './subject-test-helpers'

const home = sampleSubject('Le montant du SMIC')
const gel = samplePosition(home.id, 'Pour un gel')
const stays = samplePosition(home.id, 'Pour une hausse')

const destination = sampleSubject('Les salaires du public')
const freeze = samplePosition(destination.id, 'Geler les salaires')

const statement = createStatement({
  author: publicFigureAuthor('figure-1'),
  positionId: gel.id,
  content: declarationContent('Une citation suffisamment longue pour être valide.'),
  sourceName: 'Le Monde',
  sourceUrl: 'https://lemonde.fr/article',
  statedAt: new Date('2024-01-15'),
  createdBy: 'author-id',
})

const manifesto = sampleJointDeclaration()

/** The read side: the statement that stands on the position, and the joint declaration that takes it */
const fakes = Layer.merge(
  Layer.succeed(StatementRepository, {
    findByPositionId: (id: string) => Effect.succeed(id === gel.id ? [statement] : []),
  } as unknown as StatementRepository),
  Layer.succeed(
    JointDeclarationRepository,
    fakeJointDeclarationRepo([manifesto], { [gel.id]: [manifesto.id] }),
  ),
)

/** The move as the page sent it, both subjects as it showed them */
const move = {
  contributor: { id: 'idealist', reputation: 10_000 },
  positionId: gel.id,
  sourceSubjectId: home.id,
  sourceRevision: 3,
  targetSubjectId: destination.id,
  targetRevision: 2,
}

const execute = (params: Parameters<typeof movePositionUseCase>[0], run?: RunUnitOfWork) =>
  runWith(fakes)(movePositionUseCase(params), run)

async function seeded() {
  const unit = await journalWithSubjects([home, [gel, stays]], [destination, [freeze]])
  await Effect.runPromise(
    unit.journal.append(
      statementStream(statement.id),
      0,
      [statementAdded({ ...statement, subjectId: home.id, argumentIds: [] })],
      { actorId: 'author-id' },
    ),
  )
  await Effect.runPromise(
    unit.journal.append(
      jointDeclarationStream(manifesto.id),
      0,
      [
        jointDeclarationPublished(manifesto),
        positionTaken({ subjectId: home.id, positionId: gel.id, quote: 'Les mots du texte.' }),
        positionTaken({ subjectId: home.id, positionId: stays.id, quote: 'D’autres mots.' }),
      ],
      { actorId: 'founder' },
    ),
  )
  const before = unit.journal.all().length
  const written = () =>
    unit.journal
      .all()
      .slice(before)
      .map((e) => [e.streamId, e.type, e.payload])
  return { ...unit, written }
}

describe('movePositionUseCase', () => {
  it('refuses a visitor who is not signed in', async () => {
    const result = await execute({ ...move, contributor: null })
    expect(Either.isLeft(result) && result.left).toContain('connecté')
  })

  it('takes the rank Idéaliste', async () => {
    const result = await execute({ ...move, contributor: { id: 'abc', reputation: 9_999 } })
    expect(Either.isLeft(result) && result.left).toContain('Idéaliste')
  })

  it('refuses to move a position to the subject it is on', async () => {
    const result = await execute({ ...move, targetSubjectId: home.id })
    expect(Either.isLeft(result) && result.left).toContain('déjà sur ce sujet')
  })

  it('refuses a fold into no position at all', async () => {
    const result = await execute({ ...move, into: '' })
    expect(Either.isLeft(result) && result.left).toContain('Données invalides')
  })

  it('moves the position as it is, with its statements and the joint declarations that take it', async () => {
    const { run, written } = await seeded()

    const result = await execute(move, run)

    // Where the position now is, for whoever must lead the contributor to it
    expect(
      Either.isRight(result) && [result.right.subject.slug, result.right.position.slug],
    ).toEqual([destination.slug, gel.slug])
    expect(written()).toEqual([
      [
        destination.id,
        'PositionReceived',
        { subjectId: home.id, position: expect.objectContaining({ positionId: gel.id }) },
      ],
      [
        home.id,
        'PositionMovedToSubject',
        { positionId: gel.id, slug: gel.slug, subjectId: destination.id },
      ],
      [statement.id, 'StatementMovedToSubject', { subjectId: destination.id, positionId: gel.id }],
      [
        manifesto.id,
        'TakenPositionMoved',
        { sourcePositionId: gel.id, subjectId: destination.id, positionId: gel.id },
      ],
    ])
  })

  it('folds the position into one of the other subject, closing the flags open on it', async () => {
    const { run, journal, written } = await seeded()
    await Effect.runPromise(
      journal.append(
        reviewStream(gel.id),
        0,
        [flagged('position', { flagId: 'flag-1', reason: 'duplicate', comment: 'Doublon.' })],
        { actorId: 'camille' },
      ),
    )

    const result = await execute({ ...move, into: freeze.id }, run)

    expect(Either.isRight(result) && result.right.position.slug).toBe(freeze.slug)
    expect(written().slice(1, 6)).toEqual([
      [
        destination.id,
        'PositionFoldedIn',
        { subjectId: home.id, positionId: gel.id, into: freeze.id },
      ],
      [
        home.id,
        'PositionMovedToSubject',
        { positionId: gel.id, slug: gel.slug, subjectId: destination.id, into: freeze.id },
      ],
      [
        statement.id,
        'StatementMovedToSubject',
        { subjectId: destination.id, positionId: freeze.id },
      ],
      [
        manifesto.id,
        'TakenPositionMoved',
        { sourcePositionId: gel.id, subjectId: destination.id, positionId: freeze.id },
      ],
      [gel.id, 'FlagsSettled', { outcome: 'removed' }],
    ])
  })

  it('leaves the flags open on a position that only changed subject', async () => {
    const { run, journal, written } = await seeded()
    await Effect.runPromise(
      journal.append(
        reviewStream(gel.id),
        0,
        [flagged('position', { flagId: 'flag-1', reason: 'other', comment: 'À revoir.' })],
        { actorId: 'camille' },
      ),
    )

    await execute(move, run)

    expect(written().map(([, type]) => type)).not.toContain('FlagsSettled')
  })

  it('may be undone: the position comes back to the subject it left', async () => {
    const { run } = await seeded()
    await execute(move, run)

    const back = await execute(
      {
        ...move,
        sourceSubjectId: destination.id,
        sourceRevision: 3,
        targetSubjectId: home.id,
        targetRevision: 4,
      },
      run,
    )

    expect(Either.isRight(back) && back.right.subject.slug).toBe(home.slug)
  })

  it('refuses when either subject moved since the page was rendered, leaving no event behind', async () => {
    const { run, written } = await seeded()

    expect(await execute({ ...move, sourceRevision: 2 }, run)).toEqual(
      Either.left(EDITED_MEANWHILE),
    )
    expect(await execute({ ...move, targetRevision: 1 }, run)).toEqual(
      Either.left(EDITED_MEANWHILE),
    )
    expect(written()).toEqual([])
  })

  it('refuses a name the other subject already has, leaving no event behind', async () => {
    const twin = samplePosition(destination.id, 'Pour un gel')
    const { run, journal } = await journalWithSubjects([home, [gel, stays]], [destination, [twin]])
    const before = journal.all().length

    const result = await execute(move, run)

    expect(result).toEqual(Either.left(sameNameOnDestination('Pour un gel')))
    expect(journal.all()).toHaveLength(before)
  })
})
