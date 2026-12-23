'use client'

import { FormEvent, useCallback, useState } from 'react'
import { useRedirectingAction } from '../../../../../../../../hooks/useRedirectingAction'
import { movePositionAction } from '../../../../../../../actions/move-position'
import PositionFateField, { CARRIED_OVER } from '../../../../../_components/PositionFateField'
import SubjectChangeForm from '../../../../../_components/SubjectChangeForm'

/** A subject as the page read it: the revision is the one its positions were listed at */
interface ShownSubject {
  id: string
  title: string
  revision: number
}

interface MovePositionFormProps {
  /** The position, with how many authors took it */
  position: { id: string; title: string; voices: number }
  source: ShownSubject
  destination: ShownSubject & { positions: Array<{ id: string; title: string }> }
  /** The position of the destination it is proposed to fold it into, if any */
  proposedInto?: string
  /** Back to the choice of the destination */
  otherDestinationHref: string
}

/** Second step of a move: whether the position arrives as it is or folded, then the move itself */
export default function MovePositionForm({
  position,
  source,
  destination,
  proposedInto,
  otherDestinationHref,
}: MovePositionFormProps) {
  const [into, setInto] = useState(proposedInto ?? CARRIED_OVER)
  const { run, isPending, error } = useRedirectingAction()

  const handleSubmit = useCallback(
    (event: FormEvent) => {
      event.preventDefault()
      // On success the action redirects to the position, where it now is
      return run(
        () =>
          movePositionAction({
            positionId: position.id,
            ...(into === CARRIED_OVER ? {} : { into }),
            sourceSubjectId: source.id,
            sourceRevision: source.revision,
            targetSubjectId: destination.id,
            targetRevision: destination.revision,
          }),
        { position: position.id, destination: destination.id },
      )
    },
    [run, position.id, into, source, destination],
  )

  return (
    <SubjectChangeForm
      lead={
        <>
          « {position.title} » quittera « {source.title} » pour{' '}
          <strong>« {destination.title} »</strong>, avec toutes ses prises de position. Son ancienne
          adresse y conduira.
        </>
      }
      otherSubjectHref={otherDestinationHref}
      error={error}
      isPending={isPending}
      submitLabel="Déplacer la position"
      pendingLabel="Déplacement…"
      warning={
        into === CARRIED_OVER
          ? undefined
          : 'Une position fondue dans une autre ne s’en sépare plus.'
      }
      onSubmit={handleSubmit}
    >
      <PositionFateField
        position={position}
        destination={destination}
        value={into}
        onChange={setInto}
      />
    </SubjectChangeForm>
  )
}
