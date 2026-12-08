import { ActivityPeriod } from '../../../domain/read-models/activity-period'
import { Who } from '../../../domain/read-models/activity-who'
import { contributorsHref } from '../../../domain/read-models/contributor-roster'
import { FLAGS_HREF } from '../../../domain/read-models/hrefs'
import { journalHref } from '../../../domain/read-models/journal'
import CountedLinksCard from '../components/CountedLinksCard'
import styles from './ReviewCard.module.css'

interface ReviewCardProps {
  /** Les confirmations données sur la période */
  confirmations: number
  /** Les signalements émis sur la période */
  flags: number
  /** Les invitations auxquelles personne n'a répondu, quelle que soit la période */
  invitations: number
  period: ActivityPeriod
  who: Who
}

/** La relecture par les lecteur·rices et les invitations qui attendent une réponse. */
export default function ReviewCard({
  confirmations,
  flags,
  invitations,
  period,
  who,
}: ReviewCardProps) {
  return (
    <CountedLinksCard
      title="Relecture et invitations"
      links={[
        {
          key: 'confirmations',
          label: 'Confirmations',
          href: journalHref({ object: 'confirmation', who }),
          count: confirmations,
        },
        { key: 'flags', label: 'Signalements', href: FLAGS_HREF, count: flags },
        {
          key: 'invitations',
          label: 'Invitations sans réponse',
          href: contributorsHref({ period }),
          count: invitations,
        },
      ]}
    >
      {confirmations + flags === 0 && (
        <p className={styles.note}>Personne n’a confirmé ni signalé de contenu sur la période.</p>
      )}
    </CountedLinksCard>
  )
}
