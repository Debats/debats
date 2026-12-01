import Link from 'next/link'
import { actKind } from '../../../../domain/read-models/activity-catalog'
import { EntityCard } from '../../../../domain/read-models/flag-queue'
import {
  RecordedAct,
  payloadLabel,
  quoteOf,
  entityOf,
} from '../../../../domain/read-models/journal'
import styles from './ActLine.module.css'

interface ActLineProps {
  act: RecordedAct
  /** Ce sur quoi portent les actes de la page, par identifiant d'entité */
  cards: ReadonlyMap<string, EntityCard>
}

/**
 * Un acte en une ligne : ce qui a été fait, puis sur quoi. Une entité que le
 * site ne sait plus nommer laisse l'acte seul ; un nom que l'acte a écrit
 * (une position, un métier) s'ajoute quand il n'est pas déjà celui de l'entité.
 */
export default function ActLine({ act, cards }: ActLineProps) {
  const entity = entityOf(act)
  const card = entity ? cards.get(entity.id) : undefined
  const named = payloadLabel(act.payload)
  const quote = quoteOf(act.payload)

  return (
    <li className={styles.act}>
      <p className={styles.line}>
        <span className={styles.phrase}>{actKind(act.type)?.phrase ?? act.type}</span>
        {card && (
          <>
            {' · '}
            {card.href ? (
              <Link href={card.href} className={styles.entity}>
                {card.title}
              </Link>
            ) : (
              <span className={styles.gone}>{card.title}</span>
            )}
            {card.detail && <span className={styles.detail}> {card.detail}</span>}
          </>
        )}
        {named && named !== card?.title && <span className={styles.named}> · « {named} »</span>}
      </p>
      {quote && <blockquote className={styles.quote}>« {quote} »</blockquote>}
    </li>
  )
}
