import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import ProgressBar from './index'

const meta = {
  title: 'UI/ProgressBar',
  component: ProgressBar,
  tags: ['autodocs'],
} satisfies Meta<typeof ProgressBar>

export default meta
type Story = StoryObj<typeof meta>

export const Started: Story = {
  args: { value: 37, max: 110, label: 'Brouillons traités', valueLabel: '37 / 110' },
}

export const Empty: Story = {
  args: { value: 0, max: 110, label: 'Brouillons traités', valueLabel: '0 / 110' },
}

export const Full: Story = {
  args: { value: 110, max: 110, label: 'Brouillons traités', valueLabel: '110 / 110' },
}

export const Overspent: Story = {
  args: { value: 12.4, max: 10, label: 'Budget de l’agent', valueLabel: '12,40 $ sur 10 $' },
}
