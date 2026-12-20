'use client'

import { Progress } from 'radix-ui'
import styles from './ProgressBar.module.css'

interface ProgressBarProps {
  value: number
  /** Above zero, as Radix wants it */
  max: number
  /** What the bar measures, for who does not see it */
  label: string
  /** The figures the bar draws, for who does not see it */
  valueLabel: string
}

export default function ProgressBar({ value, max, label, valueLabel }: ProgressBarProps) {
  const reached = Math.min(Math.max(value, 0), max)
  const percent = (reached / max) * 100
  return (
    <Progress.Root
      className={styles.track}
      value={reached}
      max={max}
      aria-label={label}
      getValueLabel={() => valueLabel}
    >
      <Progress.Indicator className={styles.fill} style={{ width: `${percent}%` }} />
    </Progress.Root>
  )
}
