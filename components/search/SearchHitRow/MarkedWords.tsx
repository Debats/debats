import { markedText } from '../../../domain/read-models/search-excerpt'
import styles from './SearchHitRow.module.css'

interface MarkedWordsProps {
  text: string
  /** Ce qui a été cherché : ses mots sont marqués là où le texte les porte */
  query: string
}

/** Un texte d'un résultat, les mots cherchés portés par l'encre. */
export default function MarkedWords({ text, query }: MarkedWordsProps) {
  return markedText(text, query).map((part, index) =>
    part.found ? (
      <mark key={index} className={styles.found}>
        {part.text}
      </mark>
    ) : (
      part.text
    ),
  )
}
