import Link from 'next/link'
import { BusySubject } from '../../../domain/read-models/activity-pulse'
import { subjectHref } from '../../../domain/read-models/hrefs'
import { counted } from '../../../lib/count'
import styles from './BusiestSubjects.module.css'

interface BusiestSubjectsProps {
  /** Du sujet qui a le plus reçu à celui qui a le moins reçu : le premier donne l'échelle */
  subjects: BusySubject[]
}

/** Les sujets qui ont reçu le plus de prises de position sur la période. */
export default function BusiestSubjects({ subjects }: BusiestSubjectsProps) {
  const max = subjects[0]?.count ?? 0

  return (
    <section className={styles.card}>
      <div className={styles.head}>
        <h2 className={styles.title}>Les sujets qui ont le plus reçu</h2>
        <span className={styles.unit}>prises de position ajoutées</span>
      </div>
      {subjects.length === 0 ? (
        <p className={styles.empty}>Aucun sujet n’a reçu de prise de position sur la période.</p>
      ) : (
        <ol className={styles.subjects}>
          {subjects.map((subject, index) => (
            <li key={subject.id} className={styles.subject}>
              <span className={styles.rank}>{String(index + 1).padStart(2, '0')}</span>
              <div className={styles.named}>
                {subject.slug ? (
                  <Link href={subjectHref(subject.slug)} className={styles.link}>
                    {subject.title}
                  </Link>
                ) : (
                  <span className={styles.gone}>{subject.title}</span>
                )}
                <div className={styles.fill} style={{ width: `${(subject.count / max) * 100}%` }} />
              </div>
              <span className={styles.count}>{counted(subject.count)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
