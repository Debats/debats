import { useEffect, useState } from 'react'
import * as Sentry from '@sentry/nextjs'
import { mayAdministerAction } from '../../../app/actions/may-administer'

/**
 * Whether the signed-in contributor administers the site. Asked once: the
 * menu lives as long as the session, and a rank does not change under it.
 */
export function useMayAdminister(): boolean {
  const [may, setMay] = useState(false)

  useEffect(() => {
    let current = true
    mayAdministerAction()
      .then((answer) => {
        if (current) setMay(answer)
      })
      // An answer that cannot be read is reported and hides the entry: the admin space stays reachable by its address
      .catch((error: unknown) => Sentry.captureException(error))
    return () => {
      current = false
    }
  }, [])

  return may
}
