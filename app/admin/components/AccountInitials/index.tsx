import { initials } from '../../../../lib/initials'
import styles from './AccountInitials.module.css'

interface AccountInitialsProps {
  name: string
  size?: 'small' | 'medium' | 'large'
}

/** Les initiales d'un compte dans un rond : les contributeur·rices n'ont pas de portrait. */
export default function AccountInitials({ name, size = 'medium' }: AccountInitialsProps) {
  return (
    <span className={`${styles.initials} ${styles[size]}`} aria-hidden="true">
      {initials(name)}
    </span>
  )
}
