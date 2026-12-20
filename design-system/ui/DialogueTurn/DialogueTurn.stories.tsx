import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import DialogueTurn from './index'

const meta = {
  title: 'UI/DialogueTurn',
  component: DialogueTurn,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 340 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DialogueTurn>

export default meta
type Story = StoryObj<typeof meta>

export const Person: Story = {
  args: { voice: 'person', children: 'Fusionne les deux leçons sur les sources primaires.' },
}

export const Assistant: Story = {
  args: {
    voice: 'assistant',
    children:
      'C’est fait : /lecons/sources-primaires.md garde les deux chantiers d’origine.\nL’autre fichier est supprimé.',
  },
}

export const Note: Story = {
  args: { voice: 'note', children: 'Brouillon validé, sans commentaire.' },
}
