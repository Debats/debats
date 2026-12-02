import { Metadata } from 'next'
import Guide from '../../public/guide.md'
import styles from './guide.module.css'

export const metadata: Metadata = {
  title: "Mode d'emploi",
  description:
    'Les règles de contribution de Débats.co : ce qu’est un bon sujet, une position, une prise de position sourcée, un argument, et comment les relire.',
}

/** The guide: its principles and the list of its chapters, as written in public/guide.md */
export default function GuidePage() {
  return (
    <article className={styles.doc}>
      <Guide />
    </article>
  )
}
