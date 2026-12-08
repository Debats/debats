import { Metadata } from 'next'
import { redirect, notFound } from 'next/navigation'
import { Effect } from 'effect'
import { createAdminSupabaseClient } from '../../../../infra/supabase/admin'
import { createPublicFigureRepository } from '../../../../infra/database/public-figure-repository-supabase'
import { createOccupationRepository } from '../../../../infra/database/occupation-repository-supabase'
import { createOccupationFamilyRepository } from '../../../../infra/database/occupation-family-repository-supabase'
import { getAuthenticatedContributor } from '../../../actions/get-authenticated-contributor'
import { canPerform } from '../../../../domain/reputation/permissions'
import { publicFigureStream } from '../../../../domain/aggregates/public-figure'
import { currentRevision } from '../../../../infra/events/stream-revision'
import { groupOccupationsByFamily } from '../../../../domain/read-models/occupations'
import { figureHref } from '../../../../domain/read-models/hrefs'
import { elided } from '../../../../lib/elision'
import ContentWithSidebar from '../../../../components/layout/ContentWithSidebar'
import FormPageHeader from '../../../../components/layout/FormPageHeader'
import FigureOccupations from './FigureOccupations'

interface PageProps {
  params: Promise<{ slug: string }>
}

export const metadata: Metadata = {
  title: 'Métiers et fonctions',
  description: 'Dire ce qu’une personnalité est ou a été dans le débat public sur Débats.co.',
  robots: { index: false },
}

export default async function FigureOccupationsPage({ params }: PageProps) {
  const { slug } = await params

  const contributor = await getAuthenticatedContributor()
  if (!contributor || !canPerform(contributor.reputation, 'assign_occupation')) {
    redirect(figureHref(slug))
  }

  const supabase = createAdminSupabaseClient()
  const figure = await Effect.runPromise(createPublicFigureRepository(supabase).findBySlug(slug))
  if (!figure) notFound()

  const occupationRepo = createOccupationRepository(supabase)
  const [families, allOccupations, figureOccupations, revision] = await Promise.all([
    Effect.runPromise(createOccupationFamilyRepository(supabase).findAll()),
    Effect.runPromise(occupationRepo.findAll()),
    Effect.runPromise(occupationRepo.findByPublicFigureId(figure.id)),
    currentRevision(publicFigureStream(figure.id)),
  ])
  const groups = groupOccupationsByFamily(families, allOccupations).map(
    ({ family, occupations }) => ({
      id: family.id,
      label: family.name,
      options: occupations.map(({ id, name }) => ({ id, name })),
    }),
  )

  return (
    <ContentWithSidebar topMargin>
      <FormPageHeader
        backHref={figureHref(slug)}
        backLabel={`Retour à ${figure.name}`}
        title={`Métiers et fonctions ${elided('de', figure.name)}`}
      />
      <FigureOccupations
        figureId={figure.id}
        figureSlug={figure.slug}
        revision={revision}
        groups={groups}
        initialAssignments={figureOccupations.map(({ occupation, current }) => ({
          occupationId: occupation.id,
          current,
        }))}
      />
    </ContentWithSidebar>
  )
}
