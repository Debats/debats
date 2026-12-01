import Link from 'next/link'
import { counted } from '../../../../lib/count'
import styles from './CountedLinks.module.css'

export interface CountedLink {
  key: string
  label: string
  href: string
  count: number
}

interface CountedLinksProps {
  links: CountedLink[]
}

/** Une liste de liens, chacun avec ce qu'il compte : la brique des cartes du rail de l'espace admin. */
export default function CountedLinks({ links }: CountedLinksProps) {
  return (
    <ul className={styles.links}>
      {links.map((link) => (
        <li key={link.key} className={styles.line}>
          <Link href={link.href} className={styles.link}>
            {link.label}
          </Link>
          <span className={styles.count}>{counted(link.count)}</span>
        </li>
      ))}
    </ul>
  )
}
