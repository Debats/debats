'use client'

import { useState, useTransition } from 'react'
import { renewInvitationAction } from '../../../actions/renew-invitation'
import Button from '../../../../components/ui/Button'
import FormError from '../../../../components/ui/FormError'

interface RenewInvitationProps {
  invitationId: string
}

export default function RenewInvitation({ invitationId }: RenewInvitationProps) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const renew = () =>
    startTransition(async () => {
      const result = await renewInvitationAction(invitationId)
      setError(result.success ? null : result.error)
    })

  return (
    <div>
      <Button variant="secondary" size="small" onClick={renew} disabled={pending}>
        {pending ? 'Envoi…' : 'Renvoyer'}
      </Button>
      {error && <FormError message={error} />}
    </div>
  )
}
