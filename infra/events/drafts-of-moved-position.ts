import { SubjectEvent } from '../../domain/aggregates/subject-events'
import { PrismaTransaction } from '../prisma/client'
import { draftsToReviewOn } from './drafts-of-merged-subject'

type Move = Extract<SubjectEvent, { type: 'PositionMovedToSubject' }>['payload']

/**
 * The drafts still to review that named the position on the subject it left
 * now name it where it went: validated as they were, they would open it anew
 * on the subject it left.
 */
export async function leadDraftsToMovedPosition(
  tx: PrismaTransaction,
  leftSubjectId: string,
  { positionId, into, subjectId }: Move,
) {
  const titleOf = async (id: string) =>
    (await tx.positions.findUniqueOrThrow({ where: { id }, select: { title: true } })).title
  const title = await titleOf(positionId)
  const joined = await tx.subjects.findUniqueOrThrow({
    where: { id: subjectId },
    select: { title: true },
  })

  const concerned = (await draftsToReviewOn(tx, leftSubjectId)).filter(
    (draft) => draft.position_title === title,
  )
  await tx.draft_statements.updateMany({
    where: { id: { in: concerned.map((draft) => draft.id) } },
    data: { subject_title: joined.title, position_title: into ? await titleOf(into) : title },
  })
}
