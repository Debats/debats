import { Metadata } from 'next'
import { redirect, notFound } from 'next/navigation'
import { Effect, Option } from 'effect'
import { createAdminSupabaseClient } from '../../../../infra/supabase/admin'
import { createPublicFigureRepository } from '../../../../infra/database/public-figure-repository-supabase'
import { getAuthenticatedContributor } from '../../../actions/get-authenticated-contributor'
import { canPerform } from '../../../../domain/reputation/permissions'
import { publicFigureStream } from '../../../../domain/aggregates/public-figure'
import { currentRevision } from '../../../../infra/events/stream-revision'
import { reviewToEdit } from '../../../review-of'
import ContentWithSidebar from '../../../../components/layout/ContentWithSidebar'
import FormPageHeader from '../../../../components/layout/FormPageHeader'
import EditPublicFigureForm from '../../../../components/figures/EditPublicFigureForm'
import { figureHref } from '../../../../domain/read-models/hrefs'

interface PageProps {
  params: Promise<{ slug: string }>
}

export const metadata: Metadata = {
  title: 'Modifier une personnalité',
  description: 'Modifier une personnalité sur Débats.co.',
}

export default async function EditPublicFigurePage({ params }: PageProps) {
  const { slug } = await params

  const contributor = await getAuthenticatedContributor()

  if (!contributor || !canPerform(contributor.reputation, 'edit_personality')) {
    redirect(figureHref(slug))
  }

  const supabase = createAdminSupabaseClient()
  const figureRepo = createPublicFigureRepository(supabase)
  const figure = await Effect.runPromise(figureRepo.findBySlug(slug))

  if (!figure) notFound()

  const [revision, review] = await Promise.all([
    currentRevision(publicFigureStream(figure.id)),
    reviewToEdit(supabase, { type: 'public_figure', id: figure.id }, contributor.id),
  ])

  return (
    <ContentWithSidebar topMargin>
      <FormPageHeader
        backHref={figureHref(slug)}
        backLabel="Retour à la personnalité"
        title="Modifier la personnalité"
        subtitle={figure.name}
      />

      <EditPublicFigureForm
        figureId={figure.id}
        figureSlug={figure.slug}
        revision={revision}
        review={review}
        initialName={figure.name}
        initialPresentation={figure.presentation}
        initialWikipediaUrl={Option.isSome(figure.wikipediaUrl) ? figure.wikipediaUrl.value : ''}
        initialWebsiteUrl={Option.isSome(figure.websiteUrl) ? figure.websiteUrl.value : ''}
        initialNotorietySources={figure.notorietySources}
      />
    </ContentWithSidebar>
  )
}
