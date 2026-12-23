import { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { Effect } from 'effect'
import ContentWithSidebar from '../../../../../../components/layout/ContentWithSidebar'
import FormPageHeader from '../../../../../../components/layout/FormPageHeader'
import { subjectStream } from '../../../../../../domain/aggregates/subject'
import { positionHref } from '../../../../../../domain/read-models/hrefs'
import { positionMoveHref } from '../../../../../../domain/read-models/position-move'
import {
  parseOtherSubject,
  proposedFates,
} from '../../../../../../domain/read-models/subject-merge'
import { positionAuthorsCount } from '../../../../../../domain/read-models/subject-positions-summary'
import { canPerform } from '../../../../../../domain/reputation/permissions'
import { createPositionRepository } from '../../../../../../infra/database/position-repository-supabase'
import { createSubjectRepository } from '../../../../../../infra/database/subject-repository-supabase'
import { currentRevision } from '../../../../../../infra/events/stream-revision'
import { getSubjectPositionsSummary } from '../../../../../../infra/queries/subject-positions-summary'
import { createAdminSupabaseClient } from '../../../../../../infra/supabase/admin'
import { getAuthenticatedContributor } from '../../../../../actions/get-authenticated-contributor'
import MoveDestinationPicker from './_components/MoveDestinationPicker'
import MovePositionForm from './_components/MovePositionForm'

interface PageProps {
  params: Promise<{ slug: string; positionSlug: string }>
  searchParams: Promise<{ vers?: string | string[] }>
}

export const metadata: Metadata = {
  title: 'Déplacer une position',
  description: 'Déplacer une position et ses prises de position vers un autre sujet de Débats.co.',
  robots: { index: false },
}

/**
 * Moves the position of the address to another subject: first the subject it
 * goes to is chosen (`?vers=`), then whether it arrives as it is or folded.
 */
export default async function MovePositionPage({ params, searchParams }: PageProps) {
  const [{ slug, positionSlug }, { vers }] = await Promise.all([params, searchParams])

  const contributor = await getAuthenticatedContributor()
  if (!contributor || !canPerform(contributor.reputation, 'move_position')) {
    redirect(positionHref(slug, positionSlug))
  }

  const supabase = createAdminSupabaseClient()
  const subjects = createSubjectRepository(supabase)
  const positions = createPositionRepository(supabase)

  const destinationSlug = parseOtherSubject(vers, slug)
  const [source, destination] = await Promise.all([
    Effect.runPromise(subjects.findBySlug(slug)),
    destinationSlug ? Effect.runPromise(subjects.findBySlug(destinationSlug)) : null,
  ])
  if (!source) notFound()
  const position = await Effect.runPromise(positions.findBySubjectAndSlug(source.id, positionSlug))
  if (!position) notFound()

  const header = (
    <FormPageHeader
      backHref={positionHref(slug, positionSlug)}
      backLabel="Retour à la position"
      title="Déplacer la position"
      subtitle={`${position.title} — ${source.title}`}
    />
  )

  if (!destination) {
    return (
      <ContentWithSidebar topMargin>
        {header}
        <MoveDestinationPicker
          subject={{ id: source.id, slug: source.slug }}
          positionSlug={position.slug}
        />
      </ContentWithSidebar>
    )
  }

  const [destinationPositions, summary, sourceRevision, destinationRevision] = await Promise.all([
    Effect.runPromise(positions.findBySubjectId(destination.id)),
    Effect.runPromise(getSubjectPositionsSummary(supabase, source.id)),
    currentRevision(subjectStream(source.id)),
    currentRevision(subjectStream(destination.id)),
  ])
  const taken = summary.find((p) => p.positionId === position.id)
  const [proposed] = proposedFates([position], destinationPositions)

  return (
    <ContentWithSidebar topMargin>
      {header}
      <MovePositionForm
        position={{
          id: position.id,
          title: position.title,
          voices: taken ? positionAuthorsCount(taken) : 0,
        }}
        source={{ id: source.id, title: source.title, revision: sourceRevision }}
        destination={{
          id: destination.id,
          title: destination.title,
          revision: destinationRevision,
          positions: destinationPositions.map((p) => ({ id: p.id, title: p.title })),
        }}
        proposedInto={proposed.into}
        otherDestinationHref={positionMoveHref(source.slug, position.slug)}
      />
    </ContentWithSidebar>
  )
}
