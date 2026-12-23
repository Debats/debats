import { FormEvent, ReactNode } from 'react'
import ActionLink from '../../../../../components/ui/ActionLink'
import Button from '../../../../../components/ui/Button'
import FormError from '../../../../../components/ui/FormError'
import styles from './SubjectChangeForm.module.css'

interface SubjectChangeFormProps {
  /** What will happen to the subjects, once submitted */
  lead: ReactNode
  /** Back to the choice of the other subject */
  otherSubjectHref: string
  /** What is left to choose before submitting */
  children: ReactNode
  error?: string
  isPending: boolean
  submitLabel: string
  pendingLabel: string
  /** What cannot be undone, if anything */
  warning?: string
  onSubmit: (event: FormEvent) => void
}

/** Second step of what leads from a subject to another one: what will happen, what is left to choose, and the act */
export default function SubjectChangeForm({
  lead,
  otherSubjectHref,
  children,
  error,
  isPending,
  submitLabel,
  pendingLabel,
  warning,
  onSubmit,
}: SubjectChangeFormProps) {
  return (
    <form className={styles.form} onSubmit={onSubmit}>
      <p className={styles.lead}>
        {lead}{' '}
        <ActionLink href={otherSubjectHref} quiet>
          Choisir un autre sujet
        </ActionLink>
      </p>

      {children}

      {error && <FormError message={error} />}

      <div className={styles.actions}>
        <Button type="submit" variant={warning ? 'danger' : 'primary'} disabled={isPending}>
          {isPending ? pendingLabel : submitLabel}
        </Button>
        {warning && <span className={styles.warning}>{warning}</span>}
      </div>
    </form>
  )
}
