import { PendingInvitation } from '../../../../domain/read-models/contributor-roster'
import { counted } from '../../../../lib/count'
import { formatDate } from '../../../../lib/format-date'
import { plural } from '../../../../lib/plural'
import RenewInvitation from './RenewInvitation'
import styles from './PendingInvitations.module.css'

interface PendingInvitationsProps {
  /** De la plus récente à la plus ancienne */
  invitations: PendingInvitation[]
}

const waited = (days: number): string =>
  days === 0 ? 'aujourd’hui' : `depuis ${counted(days)} ${plural(days, 'jour', 'jours')}`

/** Les invitations auxquelles personne n'a répondu, et celles dont le lien n'ouvre plus de compte. */
export default function PendingInvitations({ invitations }: PendingInvitationsProps) {
  return (
    <section className={styles.card}>
      <h2 className={styles.title}>Invitations sans réponse</h2>
      {invitations.length === 0 ? (
        <p className={styles.empty}>Toutes les invitations envoyées ont été acceptées.</p>
      ) : (
        <ul className={styles.invitations}>
          {invitations.map((invitation) => (
            <li key={invitation.id} className={styles.invitation}>
              <div className={styles.named}>
                <span className={styles.name}>{invitation.inviteeName}</span>
                <span className={styles.sent}>
                  Invité·e
                  {invitation.inviterName && ` par ${invitation.inviterName}`} le{' '}
                  {formatDate(invitation.invitedAt)}
                  {invitation.resentAt && `, relancé·e le ${formatDate(invitation.resentAt)}`}
                </span>
              </div>
              <span className={invitation.expired ? styles.expired : styles.waiting}>
                {invitation.expired ? 'Lien expiré' : 'En attente'} · {waited(invitation.waiting)}
              </span>
              <RenewInvitation invitationId={invitation.id} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
