import {
  ACTIVITY_PERIODS,
  ActivityPeriod,
  periodLabel,
} from '../../../../domain/read-models/activity-period'
import Segmented from '../../../../components/ui/Segmented'

interface PeriodSwitchProps {
  period: ActivityPeriod
  /** Où mène chaque période : la page la porte dans son adresse */
  hrefOf: (period: ActivityPeriod) => string
}

/** Le choix de la période sur laquelle l'activité est lue. */
export default function PeriodSwitch({ period, hrefOf }: PeriodSwitchProps) {
  return (
    <Segmented
      ariaLabel="Période"
      active={periodLabel(period)}
      items={ACTIVITY_PERIODS.map((each) => ({ label: periodLabel(each), href: hrefOf(each) }))}
    />
  )
}
