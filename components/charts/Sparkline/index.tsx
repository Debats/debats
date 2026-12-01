import styles from './Sparkline.module.css'

interface SparklineProps {
  /** Du plus ancien au plus récent */
  counts: number[]
  /** Ce que la courbe dit, pour qui ne la voit pas */
  ariaLabel: string
}

/**
 * Une rangée de petites barres dans le temps, à lire d'un coup d'œil dans
 * une ligne de tableau : la hauteur de chacune est sa part de la plus haute
 * de la rangée, pas d'une échelle commune à tout le tableau.
 */
export default function Sparkline({ counts, ariaLabel }: SparklineProps) {
  const max = Math.max(...counts, 0)

  return (
    <div className={styles.sparkline} role="img" aria-label={ariaLabel}>
      {counts.map((count, index) => (
        <span
          key={index}
          className={count > 0 ? styles.bar : styles.none}
          style={count > 0 ? { height: `${(count / max) * 100}%` } : undefined}
        />
      ))}
    </div>
  )
}
