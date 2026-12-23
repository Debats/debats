import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Effect, Either } from 'effect'
import {
  jointDeclarationPublished,
  jointDeclarationStream,
  positionTaken,
} from '../../domain/aggregates/joint-declaration'
import { statementAdded, statementStream } from '../../domain/aggregates/statement'
import {
  positionAdded,
  positionMergedInto,
  positionsJudged,
  subjectAdded,
  subjectMergedInto,
  subjectStream,
} from '../../domain/aggregates/subject'
import { SubjectEvent } from '../../domain/aggregates/subject-events'
import { declarationContent, publicFigureAuthor } from '../../domain/entities/statement'
import { movePositionUseCase } from '../../domain/use-cases/move-position'
import { runLive } from '../live-services'
import { getPrismaClient } from '../prisma/client'
import { findFormerPosition } from '../queries/former-position'
import { createAdminSupabaseClient } from '../supabase/admin'
import { currentRevision } from './stream-revision'
import { runUnitOfWork } from './unit-of-work'

/**
 * Positions moved to another subject by the command itself, as the projectors
 * leave the tables. Runs against the local database (`npm run test:db`), on
 * subjects of its own and on a contributor and a public figure of the seed.
 */
const hasDatabase = Boolean(process.env.DATABASE_URL)
const prisma = () => getPrismaClient()

const homeId = crypto.randomUUID()
const destinationId = crypto.randomUUID()
const successorId = crypto.randomUUID()
const gelId = crypto.randomUUID()
const favorableId = crypto.randomUUID()
const staysId = crypto.randomUUID()
const pourId = crypto.randomUUID()
const mergedLaterId = crypto.randomUUID()
const foldedLaterId = crypto.randomUUID()
const onGelId = crypto.randomUUID()
const onFavorableId = crypto.randomUUID()
const manifestoId = crypto.randomUUID()
const subjectIds = [homeId, destinationId, successorId]
const statementIds = [onGelId, onFavorableId]
const draftIds = Array.from({ length: 4 }, () => crypto.randomUUID())
const [gelDraftId, foldedDraftId, staysDraftId, validatedDraftId] = draftIds
const tag = homeId.slice(0, 8)
let actorId = ''
let figureId = ''

const onSubject = (subjectId: string, revision: number, events: SubjectEvent[]) =>
  Effect.runPromise(
    runUnitOfWork((journal) =>
      journal.append(subjectStream(subjectId), revision, events, { actorId }),
    ),
  )

const subject = (name: string) =>
  subjectAdded({
    title: `Sujet ${name} ${tag}`,
    presentation: 'Une présentation suffisamment longue.',
    problem: 'Une problématique suffisamment longue ?',
  })

const position = (positionId: string, title: string) =>
  positionAdded({ positionId, title, description: 'Une description suffisamment longue.' })

const addStatementOn = (statementId: string, positionId: string) =>
  Effect.runPromise(
    runUnitOfWork((journal) =>
      journal.append(
        statementStream(statementId),
        0,
        [
          statementAdded({
            author: publicFigureAuthor(figureId),
            subjectId: homeId,
            positionId,
            content: declarationContent('Une citation suffisamment longue pour être valide.'),
            sourceName: 'Le Monde',
            sourceUrl: 'https://lemonde.fr/article',
            statedAt: new Date('2024-01-15'),
            argumentIds: [],
          }),
        ],
        { actorId },
      ),
    ),
  )

const draft = (id: string, positionTitle: string, status: string) => ({
  id,
  subject_title: `sujet quitté ${tag}`,
  position_title: positionTitle,
  status,
  public_figure_name: 'Une personnalité',
  quote: 'Une citation suffisamment longue pour être valide.',
  source_name: 'Le Monde',
  source_url: 'https://lemonde.fr/article',
  date: new Date('2024-01-15'),
  origin: `test ${tag}`,
})

async function move(from: string, to: string, positionId: string, into?: string) {
  const result = await runLive(
    movePositionUseCase({
      contributor: { id: actorId, reputation: 10_000 },
      positionId,
      ...(into ? { into } : {}),
      sourceSubjectId: from,
      sourceRevision: await currentRevision(subjectStream(from)),
      targetSubjectId: to,
      targetRevision: await currentRevision(subjectStream(to)),
    }),
  )
  if (Either.isLeft(result)) throw new Error(result.left)
}

const formerlyAt = (subjectId: string, slug: string) =>
  Effect.runPromise(findFormerPosition(createAdminSupabaseClient(), subjectId, slug))

describe.skipIf(!hasDatabase)('a position moved to another subject, in the tables', () => {
  beforeAll(async () => {
    actorId = (await prisma().contributors.findFirstOrThrow({ select: { id: true } })).id
    figureId = (await prisma().public_figures.findFirstOrThrow({ select: { id: true } })).id

    await onSubject(homeId, 0, [
      subject('quitté'),
      position(gelId, 'Pour un gel'),
      position(favorableId, 'Favorable'),
      position(staysId, 'Sans avis'),
      position(mergedLaterId, 'Fusionnée ensuite'),
      position(foldedLaterId, 'Fondue ensuite'),
      positionsJudged(gelId, staysId, true),
      positionsJudged(favorableId, staysId, true),
    ])
    await onSubject(destinationId, 0, [subject('rejoint'), position(pourId, 'Pour')])
    await onSubject(successorId, 0, [subject('successeur')])
    await addStatementOn(onGelId, gelId)
    await addStatementOn(onFavorableId, favorableId)
    await Effect.runPromise(
      runUnitOfWork((journal) =>
        journal.append(
          jointDeclarationStream(manifestoId),
          0,
          [
            jointDeclarationPublished({
              title: `Manifeste ${tag}`,
              sourceName: 'Le Monde',
              sourceUrl: `https://lemonde.fr/manifeste-${tag}`,
              declaredAt: new Date('2024-01-15'),
            }),
            positionTaken({ subjectId: homeId, positionId: favorableId, quote: 'Les mots.' }),
            positionTaken({ subjectId: homeId, positionId: staysId, quote: 'D’autres mots.' }),
          ],
          { actorId },
        ),
      ),
    )
    await prisma().draft_statements.createMany({
      data: [
        draft(gelDraftId, 'Pour un gel', 'pending'),
        draft(foldedDraftId, 'Favorable', 'revision_requested'),
        draft(staysDraftId, 'Sans avis', 'pending'),
        draft(validatedDraftId, 'Pour un gel', 'validated'),
      ],
    })

    await move(homeId, destinationId, gelId)
    await move(homeId, destinationId, favorableId, pourId)
  })

  afterAll(async () => {
    await prisma().draft_statements.deleteMany({ where: { id: { in: draftIds } } })
    await prisma().statements.deleteMany({ where: { id: { in: statementIds } } })
    await prisma().joint_declarations.deleteMany({ where: { id: manifestoId } })
    // The subject merged at the end points at its successor: it goes first
    for (const id of [homeId, destinationId, successorId]) {
      await prisma().subjects.deleteMany({ where: { id } })
    }
    await prisma().domain_events.deleteMany({
      where: {
        stream_id: { in: [...subjectIds, ...statementIds, manifestoId, gelId, favorableId] },
      },
    })
    await prisma().$disconnect()
  })

  it('puts the position on its new subject, or folds it away', async () => {
    const positions = await prisma().positions.findMany({
      where: { id: { in: [gelId, favorableId, staysId, pourId] } },
      orderBy: { title: 'asc' },
    })
    expect(positions.map((p) => [p.title, p.subject_id, p.deleted_at === null])).toEqual([
      ['Favorable', homeId, false],
      ['Pour', destinationId, true],
      ['Pour un gel', destinationId, true],
      ['Sans avis', homeId, true],
    ])
  })

  it('takes the statements along', async () => {
    const standing = await prisma().statements.findMany({ where: { id: { in: statementIds } } })
    const on = (id: string) => standing.find((statement) => statement.id === id)?.position_id
    expect([on(onGelId), on(onFavorableId)]).toEqual([gelId, pourId])
  })

  it('takes along the joint declaration that takes it, and leaves its other positions', async () => {
    const taken = await prisma().joint_declaration_positions.findMany({
      where: { joint_declaration_id: manifestoId },
      orderBy: { rank: 'asc' },
    })
    expect(taken.map((t) => [t.subject_id, t.position_id])).toEqual([
      [destinationId, pourId],
      [homeId, staysId],
    ])
  })

  it('forgets what was judged of it with the positions left behind', async () => {
    const judged = await prisma().position_judgements.count({
      where: { OR: [{ position_id_1: staysId }, { position_id_2: staysId }] },
    })
    expect(judged).toBe(0)
  })

  it('leads the drafts still to review to where the position went, and only those', async () => {
    const drafts = await prisma().draft_statements.findMany({ where: { id: { in: draftIds } } })
    const told = (id: string) => {
      const found = drafts.find((d) => d.id === id)
      return [found?.subject_title, found?.position_title]
    }
    expect(told(gelDraftId)).toEqual([`Sujet rejoint ${tag}`, 'Pour un gel'])
    expect(told(foldedDraftId)).toEqual([`Sujet rejoint ${tag}`, 'Pour'])
    expect(told(staysDraftId)).toEqual([`sujet quitté ${tag}`, 'Sans avis'])
    expect(told(validatedDraftId)).toEqual([`sujet quitté ${tag}`, 'Pour un gel'])
  })

  it('keeps its old address leading to it, or to the one it was folded into', async () => {
    const joined = `sujet-rejoint-${tag}`
    expect(await formerlyAt(homeId, 'pour-un-gel')).toEqual({
      subjectSlug: joined,
      slug: 'pour-un-gel',
    })
    expect(await formerlyAt(homeId, 'favorable')).toEqual({ subjectSlug: joined, slug: 'pour' })
    expect(await formerlyAt(homeId, 'jamais-vu')).toBeNull()
  })

  it('may come back, then leave again: each old address leads to where it now is', async () => {
    await move(destinationId, homeId, gelId)
    expect(await formerlyAt(destinationId, 'pour-un-gel')).toEqual({
      subjectSlug: `sujet-quitte-${tag}`,
      slug: 'pour-un-gel',
    })

    await move(homeId, destinationId, gelId)
    expect((await formerlyAt(homeId, 'pour-un-gel'))?.subjectSlug).toBe(`sujet-rejoint-${tag}`)
  })

  it('leads to the position it was merged into since, on the subject it joined', async () => {
    await move(homeId, destinationId, mergedLaterId)
    await onSubject(destinationId, await currentRevision(subjectStream(destinationId)), [
      positionMergedInto(mergedLaterId, pourId),
    ])
    expect(await formerlyAt(homeId, 'fusionnee-ensuite')).toEqual({
      subjectSlug: `sujet-rejoint-${tag}`,
      slug: 'pour',
    })
  })

  it('leads to the position it was folded into by a later move', async () => {
    await move(homeId, destinationId, foldedLaterId)
    await move(destinationId, homeId, foldedLaterId, staysId)
    expect(await formerlyAt(homeId, 'fondue-ensuite')).toEqual({
      subjectSlug: `sujet-quitte-${tag}`,
      slug: 'sans-avis',
    })
  })

  it('hands the old addresses over when the subject it left is merged into another', async () => {
    await onSubject(homeId, await currentRevision(subjectStream(homeId)), [
      subjectMergedInto(successorId, [{ positionId: staysId }]),
    ])
    expect((await formerlyAt(successorId, 'pour-un-gel'))?.subjectSlug).toBe(`sujet-rejoint-${tag}`)
  })

  it('leads to the position it was folded into when the subject it joined is merged', async () => {
    await onSubject(destinationId, await currentRevision(subjectStream(destinationId)), [
      subjectMergedInto(successorId, [
        { positionId: gelId },
        { positionId: pourId, into: staysId },
      ]),
    ])
    const [former] = await prisma().position_former_addresses.findMany({
      where: { subject_id: homeId, slug: 'favorable' },
    })
    expect(former.position_id).toBe(staysId)
  })
})
