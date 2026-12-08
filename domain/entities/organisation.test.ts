import { describe, it, expect } from 'vitest'
import {
  generateOrganisationSlug,
  ORGANISATION_TYPES,
  ORGANISATION_TYPE_LABELS,
  ORGANISATION_TYPE_SLUGS,
  OrganisationName,
  parseOrganisationType,
  parseOrganisationTypeSlug,
  pluralTypeInSentence,
} from './organisation'

describe('Organisation entity', () => {
  it('derives the slug from the name', () => {
    expect(generateOrganisationSlug('Association pour la taxation des transactions')).toBe(
      'association-pour-la-taxation-des-transactions',
    )
  })

  it('takes a name of 2 to 150 characters', () => {
    expect(() => OrganisationName.make('A')).toThrow()
    expect(() => OrganisationName.make('A'.repeat(151))).toThrow()
    expect(OrganisationName.make('Attac')).toBe('Attac')
  })

  describe('parseOrganisationType', () => {
    it('accepts every known type', () => {
      for (const type of Object.keys(ORGANISATION_TYPE_LABELS)) {
        expect(parseOrganisationType(type)).toBe(type)
      }
    })

    it('knows the public bodies, so that a town hall can take a position', () => {
      expect(parseOrganisationType('institution')).toBe('institution')
      expect(parseOrganisationType('local_authority')).toBe('local_authority')
    })

    it('knows the think tanks, the media and the religious organisations', () => {
      expect(parseOrganisationType('think_tank')).toBe('think_tank')
      expect(parseOrganisationType('media')).toBe('media')
      expect(parseOrganisationType('religious_organisation')).toBe('religious_organisation')
    })

    it('returns null for an unknown type', () => {
      expect(parseOrganisationType('cult')).toBeNull()
      expect(parseOrganisationType(undefined)).toBeNull()
    })
  })

  describe('pluralTypeInSentence', () => {
    it('lowercases the label', () => {
      expect(pluralTypeInSentence('political_party')).toBe('partis politiques')
      expect(pluralTypeInSentence('business_group')).toBe("fédérations d'entreprises")
      expect(pluralTypeInSentence('think_tank')).toBe('think tanks')
    })
  })

  it('knows no NGO apart from the associations: they share the same legal form', () => {
    expect(parseOrganisationType('ngo')).toBeNull()
  })

  it('knows no lobby: influencing a decision is what an organisation does, not what it is', () => {
    expect(parseOrganisationType('lobby')).toBeNull()
  })

  describe('parseOrganisationTypeSlug', () => {
    it('names each type in a readable URL', () => {
      expect(ORGANISATION_TYPE_SLUGS.political_party).toBe('partis-politiques')
      expect(ORGANISATION_TYPE_SLUGS.business_group).toBe('federations-d-entreprises')
      expect(ORGANISATION_TYPE_SLUGS.local_authority).toBe('collectivites-locales')
      expect(ORGANISATION_TYPE_SLUGS.media).toBe('medias')
      expect(ORGANISATION_TYPE_SLUGS.religious_organisation).toBe('organisations-religieuses')
    })

    it('reads back the slug of every type', () => {
      for (const type of ORGANISATION_TYPES) {
        expect(parseOrganisationTypeSlug(ORGANISATION_TYPE_SLUGS[type])).toBe(type)
      }
    })

    it('gives each type its own slug', () => {
      const slugs = ORGANISATION_TYPES.map((type) => ORGANISATION_TYPE_SLUGS[type])
      expect(new Set(slugs).size).toBe(ORGANISATION_TYPES.length)
    })

    it('returns null for an unknown slug, and never takes the raw type for one', () => {
      expect(parseOrganisationTypeSlug('sectes')).toBeNull()
      expect(parseOrganisationTypeSlug('political_party')).toBeNull()
    })
  })
})
