import * as S from 'effect/Schema'

export const InvitationId = S.String.pipe(S.brand('InvitationId'))
export type InvitationId = S.Schema.Type<typeof InvitationId>

export const InviteeEmail = S.String.pipe(
  S.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/),
  S.brand('InviteeEmail'),
)
export type InviteeEmail = S.Schema.Type<typeof InviteeEmail>

export const InviteeName = S.String.pipe(S.minLength(2), S.maxLength(100), S.brand('InviteeName'))
export type InviteeName = S.Schema.Type<typeof InviteeName>

export const InvitationStatus = S.Literal('pending', 'accepted', 'expired')
export type InvitationStatus = S.Schema.Type<typeof InvitationStatus>

export const Invitation = S.Struct({
  id: InvitationId,
  inviterId: S.String,
  inviteeEmail: InviteeEmail,
  inviteeName: InviteeName,
  inviteeId: S.optional(S.String),
  status: InvitationStatus,
  createdAt: S.Date,
  /** Where its days run from: when it was first sent, or last renewed */
  sentAt: S.Date,
  updatedAt: S.Date,
})

export type Invitation = S.Schema.Type<typeof Invitation>

const EXPIRATION_DAYS = 7

/** Judged on the day the caller gives: a use case reads its clock, a page renders on its own day */
export const isExpired = (
  invitation: Pick<Invitation, 'status' | 'sentAt'>,
  today: Date,
): boolean => {
  if (invitation.status !== 'pending') return false
  const expiresAt = new Date(invitation.sentAt)
  expiresAt.setDate(expiresAt.getDate() + EXPIRATION_DAYS)
  return today > expiresAt
}
