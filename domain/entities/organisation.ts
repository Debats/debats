import * as S from 'effect/Schema'
import { slugify } from '../value-objects/slug'

export const OrganisationId = S.String.pipe(S.brand('OrganisationId'))
export type OrganisationId = S.Schema.Type<typeof OrganisationId>

export const OrganisationSlug = S.String.pipe(
  S.pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  S.brand('OrganisationSlug'),
)
export type OrganisationSlug = S.Schema.Type<typeof OrganisationSlug>

export const OrganisationName = S.String.pipe(
  S.minLength(2),
  S.maxLength(150),
  S.brand('OrganisationName'),
)
export type OrganisationName = S.Schema.Type<typeof OrganisationName>

export const ORGANISATION_TYPES = [
  'political_party',
  'ngo',
  'union',
  'company',
  'lobby',
  'business_group',
  'association',
  'collective',
  'institution',
  'local_authority',
  'think_tank',
  'media',
  'religious_organisation',
] as const
export const OrganisationType = S.Literal(...ORGANISATION_TYPES)
export type OrganisationType = S.Schema.Type<typeof OrganisationType>

export const ORGANISATION_TYPE_LABELS: Record<OrganisationType, string> = {
  political_party: 'Parti politique',
  ngo: 'ONG',
  union: 'Syndicat',
  company: 'Entreprise',
  lobby: 'Lobby',
  business_group: 'Groupement économique',
  association: 'Association',
  collective: 'Collectif',
  institution: 'Institution',
  local_authority: 'Collectivité locale',
  think_tank: 'Think tank',
  media: 'Média',
  religious_organisation: 'Organisation religieuse',
}

export const ORGANISATION_TYPE_PLURAL_LABELS: Record<OrganisationType, string> = {
  political_party: 'Partis politiques',
  ngo: 'ONG',
  union: 'Syndicats',
  company: 'Entreprises',
  lobby: 'Lobbies',
  business_group: 'Groupements économiques',
  association: 'Associations',
  collective: 'Collectifs',
  institution: 'Institutions',
  local_authority: 'Collectivités locales',
  think_tank: 'Think tanks',
  media: 'Médias',
  religious_organisation: 'Organisations religieuses',
}

/** The plural label as it reads inside a sentence: an acronym keeps its capitals */
export function pluralTypeInSentence(type: OrganisationType): string {
  const label = ORGANISATION_TYPE_PLURAL_LABELS[type]
  return label === label.toUpperCase() ? label : label.toLowerCase()
}

/** How each type names itself in an URL, under /o/type/… */
export const ORGANISATION_TYPE_SLUGS: Record<OrganisationType, string> = {
  political_party: 'partis-politiques',
  ngo: 'ong',
  union: 'syndicats',
  company: 'entreprises',
  lobby: 'lobbies',
  business_group: 'groupements-economiques',
  association: 'associations',
  collective: 'collectifs',
  institution: 'institutions',
  local_authority: 'collectivites-locales',
  think_tank: 'think-tanks',
  media: 'medias',
  religious_organisation: 'organisations-religieuses',
}

/** Returns the type this URL slug names, null when no type answers to it. */
export function parseOrganisationTypeSlug(slug: string): OrganisationType | null {
  return ORGANISATION_TYPES.find((type) => ORGANISATION_TYPE_SLUGS[type] === slug) ?? null
}

/** Returns the organisation type when the value is a known one, null otherwise. */
export function parseOrganisationType(value: unknown): OrganisationType | null {
  return S.is(OrganisationType)(value) ? value : null
}

export const Organisation = S.Struct({
  id: OrganisationId,
  name: OrganisationName,
  slug: OrganisationSlug,
  acronym: S.Option(S.String.pipe(S.maxLength(30))),
  organisationType: OrganisationType,
  presentation: S.String.pipe(S.minLength(10)),
  wikipediaUrl: S.Option(S.String),
  websiteUrl: S.Option(S.String),
  notorietySources: S.Array(S.String),
  createdBy: S.String,
  updatedBy: S.String,
  createdAt: S.Date,
  updatedAt: S.Date,
})

export type Organisation = S.Schema.Type<typeof Organisation>

export const generateOrganisationSlug = (name: string): OrganisationSlug =>
  OrganisationSlug.make(slugify(name))
