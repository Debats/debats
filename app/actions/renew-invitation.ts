'use server'

import * as Sentry from '@sentry/nextjs'
import { Either } from 'effect'
import { revalidatePath } from 'next/cache'
import { ADMIN_CONTRIBUTORS_HREF } from '../../domain/read-models/hrefs'
import { renewInvitationUseCase } from '../../domain/use-cases/renew-invitation'
import { runLive } from '../../infra/live-services'
import { createAdminSupabaseClient } from '../../infra/supabase/admin'
import { getAuthenticatedContributor } from './get-authenticated-contributor'

export type RenewInvitationResult = { success: true } | { success: false; error: string }

export async function renewInvitationAction(invitationId: string): Promise<RenewInvitationResult> {
  const contributor = await getAuthenticatedContributor()
  const admin = createAdminSupabaseClient()

  const renewed = await runLive(renewInvitationUseCase({ contributor, invitationId }), admin)
  if (Either.isLeft(renewed)) return { success: false, error: renewed.left }

  const { inviteeEmail, inviteeName } = renewed.right
  const { error } = await admin.auth.admin.inviteUserByEmail(inviteeEmail, {
    data: { name: inviteeName },
  })
  revalidatePath(ADMIN_CONTRIBUTORS_HREF)

  if (error) {
    Sentry.captureException(error, { extra: { invitationId, errorStatus: error.status } })
    return { success: false, error: `Le courriel n’a pas pu partir : ${error.message}` }
  }
  return { success: true }
}
