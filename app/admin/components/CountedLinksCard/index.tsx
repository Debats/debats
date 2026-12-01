import CountedLinks, { CountedLink } from '../CountedLinks'
import styles from './CountedLinksCard.module.css'

interface CountedLinksCardProps {
  title: string
  links: CountedLink[]
  /** Ce que la carte ajoute sous sa liste */
  children?: React.ReactNode
}

/** Une carte du rail : un titre, puis des liens avec ce que chacun compte. */
export default function CountedLinksCard({ title, links, children }: CountedLinksCardProps) {
  return (
    <section className={styles.card}>
      <h2 className={styles.label}>{title}</h2>
      <CountedLinks links={links} />
      {children}
    </section>
  )
}
