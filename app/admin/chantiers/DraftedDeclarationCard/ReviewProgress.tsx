import ProgressBar from '../../../../design-system/ui/ProgressBar'
import styles from './DraftedDeclarationCard.module.css'

interface ReviewProgressProps {
  settled: number
  total: number
}

export default function ReviewProgress({ settled, total }: ReviewProgressProps) {
  const count = `${settled} / ${total}`
  return (
    <div className={styles.progress}>
      <div className={styles.progressBar}>
        <ProgressBar value={settled} max={total} label="Brouillons traités" valueLabel={count} />
      </div>
      <span className={styles.progressCount}>{count}</span>
    </div>
  )
}
