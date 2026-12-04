import Link from 'next/link'
import styles from './ActLine.module.css'

interface EntityLinkProps {
  title: string
  /** Sa page ; rien quand elle a quitté le site */
  href: string | null
  /** L'entité sur laquelle porte l'acte, plutôt que ce qui la situe */
  main?: boolean
}

/** Ce dont parle un acte, avec le lien vers sa page tant qu'elle existe. */
export default function EntityLink({ title, href, main = false }: EntityLinkProps) {
  if (!href) return <span className={main ? styles.gone : styles.mentionGone}>{title}</span>
  return (
    <Link href={href} className={main ? styles.entity : styles.mention}>
      {title}
    </Link>
  )
}
