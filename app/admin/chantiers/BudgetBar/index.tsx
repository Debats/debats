'use client'

import ProgressBar from '../../../../design-system/ui/ProgressBar'
import { AgentSpend, spentShare } from '../../../../domain/services/chantier-budget'
import { spendLine } from '../spend-line'

interface BudgetBarProps {
  spend: AgentSpend
}

/** How much of its cap the agent of a chantier has spent, as a bar; who does not see it hears the figures */
export default function BudgetBar({ spend }: BudgetBarProps) {
  return (
    <ProgressBar
      value={spentShare(spend)}
      max={1}
      label="Budget de l’agent"
      valueLabel={spendLine(spend)}
    />
  )
}
