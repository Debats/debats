'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { counted } from '../../../../lib/count'
import styles from './AdminNav.module.css'

export interface AdminNavItem {
  label: string
  href: string
  /** Ce qui attend sur la page */
  count?: number
  /** La page n'est courante qu'à son adresse exacte, pas sur celles qu'elle contient */
  exact?: boolean
}

interface AdminNavProps {
  items: AdminNavItem[]
}

const isCurrent = (pathname: string, { href, exact }: AdminNavItem): boolean =>
  pathname === href || (!exact && pathname.startsWith(`${href}/`))

/** La barre des pages de l'espace admin, avec ce qui attend sur chacune. */
export default function AdminNav({ items }: AdminNavProps) {
  const pathname = usePathname()

  return (
    <nav className={styles.nav} aria-label="Espace admin">
      <div className={styles.container}>
        <span className={styles.badge}>Admin</span>
        <ul className={styles.items}>
          {items.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className={isCurrent(pathname, item) ? styles.current : styles.item}
                aria-current={isCurrent(pathname, item) ? 'page' : undefined}
              >
                {item.label}
                {item.count !== undefined && (
                  <span className={styles.count}>{counted(item.count)}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}
