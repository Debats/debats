import { describe, expect, it } from 'vitest'
import {
  CHANTIER_AGENT_SKILLS,
  CHANTIER_AGENT_SYSTEM,
  chantierLessonsAnnouncement,
  chantierMemoryInstructions,
  chantierOpeningMessage,
  chantierTakeoverMessage,
  MEMORY_INSTRUCTIONS_MAX_LENGTH,
} from './chantier-agent-prompt'
import {
  LESSON_TEXT_MAX_LENGTH,
  LESSON_TITLE_MAX_LENGTH,
} from '../../domain/services/chantier-lessons'

const SITE = 'https://debats.co'

const fresh = {
  id: 'chantier-1',
  brief: 'Qui s’est positionné sur la taxe Zucman ?',
  title: null,
  existingDrafts: 0,
  recap: null,
}

const adopted = {
  id: 'chantier-2',
  brief: 'Lance le chantier des 100 sujets du MVP.',
  title: '100 sujets MVP',
  existingDrafts: 224,
  recap: null,
}

describe('CHANTIER_AGENT_SYSTEM', () => {
  it('names every skill the agent is given, so none is published without being pointed at', () => {
    expect(CHANTIER_AGENT_SKILLS.length).toBeGreaterThan(0)
    for (const skill of CHANTIER_AGENT_SKILLS) expect(CHANTIER_AGENT_SYSTEM).toContain(skill)
  })

  it('sends the agent to the rules of the site, where the site serves them', () => {
    expect(CHANTIER_AGENT_SYSTEM).toContain('$DEBATS_URL/guide.md')
  })
})

describe('chantierMemoryInstructions', () => {
  it('tells the agent where to propose a lesson for the chantier it works', () => {
    expect(chantierMemoryInstructions('chantier-1')).toContain('/api/chantiers/chantier-1/lessons')
  })

  it('fits in what a session takes for the instructions of a store', () => {
    expect(
      chantierMemoryInstructions('0f3a9c2e-1111-2222-3333-444455556666').length,
    ).toBeLessThanOrEqual(MEMORY_INSTRUCTIONS_MAX_LENGTH)
  })
})

describe('chantierLessonsAnnouncement', () => {
  const told = chantierLessonsAnnouncement('chantier-1')

  it('tells the agent where to propose a lesson for the chantier it works, and within which limits', () => {
    expect(told).toContain('/api/chantiers/chantier-1/lessons')
    expect(told).toContain(`${LESSON_TITLE_MAX_LENGTH} caractères`)
    expect(told).toContain(`${LESSON_TEXT_MAX_LENGTH} `)
  })

  it('asks for the lessons of what was said so far, and the rejections of its drafts', () => {
    expect(told).toContain('/api/drafts?chantier=chantier-1')
  })
})

describe('chantierTakeoverMessage', () => {
  const taken = {
    id: 'chantier-3',
    brief: 'Qui s’est positionné sur la taxe Zucman ?',
    title: 'La taxe Zucman',
    existingDrafts: 212,
    handover: 'La personne : Cherchez côté Sénat.\n\nVous : Douze brouillons postés.',
    notedSources: 37,
  }

  it('tells the new session it carries on a chantier under way, with what was said so far', () => {
    const message = chantierTakeoverMessage(taken, SITE, { remembers: false })

    expect(message).toContain('Chantier chantier-3, intitulé « La taxe Zucman »')
    expect(message).toContain('Consigne : Qui s’est positionné sur la taxe Zucman ?')
    expect(message).toContain('212 brouillons')
    expect(message).toContain('Vous : Douze brouillons postés.')
    expect(message).toContain('DEBATS_URL=https://debats.co')
    expect(message).toContain('"chantier": "chantier-3"')
  })

  it('asks for no title, no inventory and no new search: a line to say it is ready', () => {
    const message = chantierTakeoverMessage(taken, SITE, { remembers: false })

    expect(message).toContain('pas de ligne « # »')
    expect(message).toContain('GET /api/drafts?chantier=chantier-3')
    expect(message).toContain('en une ligne')
  })

  it('asks the agent to read its memory before saying it is ready, when the session has one', () => {
    const message = chantierTakeoverMessage(taken, SITE, { remembers: true })

    expect(message).toContain('lisez d’abord votre mémoire en entier')
  })

  it('says nothing of a memory the session was not given', () => {
    expect(chantierTakeoverMessage(taken, SITE, { remembers: false })).not.toContain('mémoire')
  })

  it('points at the notebook of sources, to be read again before searching anew', () => {
    const message = chantierTakeoverMessage(taken, SITE, { remembers: false })

    expect(message).toContain('compte 37 adresses')
    expect(message).toContain('GET /api/chantiers/chantier-3/sources')
  })

  it('says the notebook is empty when the session before noted nothing, and to keep it from now on', () => {
    const message = chantierTakeoverMessage({ ...taken, notedSources: 0 }, SITE, {
      remembers: false,
    })

    expect(message).toContain('carnet de sources est vide')
    expect(message).toContain('POST /api/chantiers/chantier-3/sources')
  })

  it('says so when nothing was said before', () => {
    const message = chantierTakeoverMessage({ ...taken, title: null, handover: null }, SITE, {
      remembers: false,
    })

    expect(message).toContain('Chantier chantier-3, repris')
    expect(message).not.toContain('intitulé')
    expect(message).not.toContain('Ce qui s’est dit')
  })
})

describe('chantierOpeningMessage', () => {
  it('asks a fresh chantier for its title, and says where the site is', () => {
    const message = chantierOpeningMessage(fresh, SITE)

    expect(message).toContain('Consigne : Qui s’est positionné sur la taxe Zucman ?')
    expect(message).toContain('DEBATS_URL=https://debats.co')
    expect(message).toContain('"chantier": "chantier-1"')
    expect(message).toContain('le titre du chantier (une ligne « # … »)')
    expect(message).not.toContain('repris')
  })

  it('sets a fresh chantier to work at once, without waiting for a go', () => {
    const message = chantierOpeningMessage(fresh, SITE)

    expect(message).toContain('sans attendre de go')
    expect(message).not.toContain('attendez le go')
  })

  it('tells an adopted chantier its title and what it holds, and asks for an inventory first', () => {
    const message = chantierOpeningMessage(adopted, SITE)

    expect(message).toContain('intitulé « 100 sujets MVP », repris : il porte déjà 224 brouillons')
    expect(message).toContain('GET /api/drafts?chantier=chantier-2')
    expect(message).toContain('pas de ligne « # »')
    expect(message).not.toContain('a laissé')
  })

  it('hands over the recap of the pass before, between the brief and the site', () => {
    const message = chantierOpeningMessage(
      { ...adopted, recap: 'Vingt-six sujets traités, 224 brouillons postés.' },
      SITE,
    )

    const brief = message.indexOf('Consigne :')
    const recap = message.indexOf('Vingt-six sujets traités, 224 brouillons postés.')
    const site = message.indexOf('Le site est à')
    expect(message).toContain('à lire comme votre propre bilan')
    expect(brief).toBeLessThan(recap)
    expect(recap).toBeLessThan(site)
  })
})
