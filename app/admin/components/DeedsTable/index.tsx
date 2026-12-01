import Link from 'next/link'
import {
  DEEDS,
  ObjectDeeds,
  deedLabel,
  objectLabel,
} from '../../../../domain/read-models/activity-catalog'
import { JournalView, journalHref } from '../../../../domain/read-models/journal'
import { counted } from '../../../../lib/count'
import styles from './DeedsTable.module.css'

interface DeedsTableProps {
  /** Du type d'objet le plus touché au moins touché : le premier donne l'échelle */
  rows: ObjectDeeds[]
  /** Ce que le journal garde quand on suit une ligne : une personne, un jour */
  within?: Partial<JournalView>
}

/** Un zéro ne dit rien dans une colonne de nombres : la case reste vide */
const shown = (count: number): string => (count > 0 ? counted(count) : '')

/**
 * Ce qui a été fait, par type d'objet et par nature d'acte. Chaque ligne
 * mène au journal de ses actes.
 */
export default function DeedsTable({ rows, within }: DeedsTableProps) {
  const max = rows[0]?.total ?? 0

  return (
    <div className={styles.scroller}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col" className={styles.head}>
              Sur quoi
            </th>
            <td className={styles.head} />
            {DEEDS.map((deed) => (
              <th key={deed} scope="col" className={styles.headNumber}>
                {deedLabel(deed)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.object} className={styles.row}>
              <th scope="row" className={styles.name}>
                <Link href={journalHref({ ...within, object: row.object })} className={styles.link}>
                  {objectLabel(row.object)}
                </Link>
              </th>
              <td className={styles.share}>
                <div className={styles.fill} style={{ width: `${(row.total / max) * 100}%` }} />
              </td>
              {DEEDS.map((deed) => (
                <td key={deed} className={styles.number}>
                  {shown(row[deed])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
