'use client'

import { ReactNode, useCallback, useState } from 'react'
import { useRouter } from 'next/navigation'
import * as Sentry from '@sentry/nextjs'
import Button from '../../../../components/ui/Button'
import { JointDeclarationDraft } from '../../../../domain/read-models/joint-declaration-draft'
import { plural } from '../../../../lib/plural'
import { rejectDraftAction, requestRevisionAction } from '../../../actions/reject-draft-action'
import { ActionResult, validateDraftAction } from '../../../actions/validate-draft-action'
import RejectForm from '../../drafts/RejectForm'
import DraftedPositionRow from './DraftedPositionRow'
import DraftedSignatoryRow from './DraftedSignatoryRow'
import ReviewProgress from './ReviewProgress'
import { InTurnReview, reviewInTurn } from './review-in-turn'
import styles from './DraftedDeclarationCard.module.css'

interface DraftedDeclarationCardProps {
  declaration: JointDeclarationDraft
  /** Les brouillons dont la déclaration est tirée, un par un, pour qui veut en amender ou en écarter un seul */
  children: ReactNode
}

/**
 * Une déclaration commune proposée par un chantier, lue comme un tout : le
 * texte, les positions qu'il prend, celles et ceux qui l'ont signé, déjà sur
 * le site ou à créer. Elle se valide d'un geste, ou se renvoie avec un
 * retour ; ses brouillons restent accessibles un par un.
 */
export default function DraftedDeclarationCard({
  declaration,
  children,
}: DraftedDeclarationCardProps) {
  const router = useRouter()
  const [progress, setProgress] = useState<{ settled: number; total: number }>()
  const isPending = progress !== undefined
  const [error, setError] = useState<string>()
  const [showReturnForm, setShowReturnForm] = useState(false)
  const { positions, signatories, items } = declaration

  const review = useCallback(
    async (reviewDraft: (draftId: string) => Promise<ActionResult>) => {
      const draftIds = items.map(({ draft }) => draft.id)
      const total = draftIds.length
      setError(undefined)
      setProgress({ settled: 0, total })
      try {
        const result = await reviewInTurn(draftIds, reviewDraft, {
          onSettled: (settled) => setProgress({ settled, total }),
        })
        if (result.outcome !== 'done') setError(stoppedReview(result, items, total))
      } catch (err) {
        Sentry.captureException(err, { extra: { draftIds } })
        setError('Une erreur inattendue est survenue.')
      }
      setProgress(undefined)
      router.refresh()
    },
    [items, router],
  )

  return (
    <article className={styles.card}>
      <p className={styles.eyebrow}>Déclaration commune</p>
      <h3 className={styles.title}>{declaration.title}</h3>
      {declaration.presentation && <p className={styles.text}>{declaration.presentation}</p>}
      <p className={styles.meta}>
        <a
          className={styles.source}
          href={declaration.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          {declaration.sourceName}
        </a>
        <span>{declaration.date}</span>
      </p>

      <h4 className={styles.heading}>
        {plural(positions.length, 'Position du texte', 'Positions du texte')}
        <span className={styles.count}>{positions.length}</span>
      </h4>
      <ul className={styles.positions}>
        {positions.map((position) => (
          <DraftedPositionRow
            key={`${position.subjectTitle} / ${position.positionTitle}`}
            position={position}
          />
        ))}
      </ul>

      <h4 className={styles.heading}>
        {plural(signatories.length, 'Signataire', 'Signataires')}
        <span className={styles.count}>{signatories.length}</span>
      </h4>
      <ul className={styles.signatories}>
        {signatories.map((signatory) => (
          <DraftedSignatoryRow
            key={`${signatory.author.kind} ${signatory.author.name}`}
            signatory={signatory}
          />
        ))}
      </ul>

      <p className={styles.text}>
        Valider référence le texte si le site ne le connaît pas, puis donne à chaque signataire une
        prise de position sur chacune des positions du texte, celles qu’il prenait déjà comprises.
      </p>

      <div className={styles.actions}>
        <Button
          size="small"
          onClick={() => void review(validateDraftAction)}
          disabled={!declaration.canValidate || isPending}
        >
          {isPending ? 'Validation…' : 'Valider la déclaration commune'}
        </Button>
        <Button
          variant="secondary"
          size="small"
          onClick={() => setShowReturnForm(!showReturnForm)}
          disabled={isPending}
        >
          Faire un retour
        </Button>
      </div>

      {showReturnForm && (
        <RejectForm
          onReject={(note) => review((draftId) => rejectDraftAction(draftId, note))}
          onRequestRevision={(note) => review((draftId) => requestRevisionAction(draftId, note))}
          onCancel={() => setShowReturnForm(false)}
          disabled={isPending}
        />
      )}

      {progress && <ReviewProgress settled={progress.settled} total={progress.total} />}

      {error && <p className={styles.error}>{error}</p>}

      <details className={styles.drafts}>
        <summary className={styles.draftsSummary}>
          {`Relire ${items.length > 1 ? `les ${items.length} brouillons un par un` : 'le brouillon'}`}
        </summary>
        <div className={styles.draftsList}>{children}</div>
      </details>
    </article>
  )
}

function stoppedReview(
  result: Exclude<InTurnReview, { outcome: 'done' }>,
  items: JointDeclarationDraft['items'],
  total: number,
): string {
  const treated = `${result.settled} ${plural(result.settled, 'brouillon traité', 'brouillons traités')} sur ${total}`
  if (result.outcome === 'cut') {
    return `${treated}, puis la connexion a été perdue : relance pour traiter les autres.`
  }
  const stopped = items.find(({ draft }) => draft.id === result.stoppedAt)?.draft
  const where = stopped ? ` (${stopped.author.name} sur « ${stopped.subjectTitle} »)` : ''
  return `${treated}, puis un refus${where} : ${result.error}`
}
