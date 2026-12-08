import Segmented from '../../../../components/ui/Segmented'

interface WhoSwitchProps {
  /** L'activité est lue sans celle de la personne qui regarde */
  withoutMe: boolean
  /** Où mène chaque choix : la page le porte dans son adresse */
  hrefOf: (withoutMe: boolean) => string
}

const EVERYONE = 'Tout le monde'
const WITHOUT_ME = 'Sans moi'

/** Le choix de lire l'activité de tout le monde, ou sans la sienne. */
export default function WhoSwitch({ withoutMe, hrefOf }: WhoSwitchProps) {
  return (
    <Segmented
      ariaLabel="Qui"
      active={withoutMe ? WITHOUT_ME : EVERYONE}
      items={[
        { label: EVERYONE, href: hrefOf(false) },
        { label: WITHOUT_ME, href: hrefOf(true) },
      ]}
    />
  )
}
