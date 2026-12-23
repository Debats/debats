import { ArgumentEvent } from '../aggregates/argument-events'
import { ContributorEvent } from '../aggregates/contributor-events'
import { InvitationEvent } from '../aggregates/invitation-events'
import { JointDeclarationEvent } from '../aggregates/joint-declaration-events'
import { OccupationFamilyEvent } from '../aggregates/occupation-family-events'
import { OrganisationEvent } from '../aggregates/organisation-events'
import { PublicFigureEvent } from '../aggregates/public-figure-events'
import { ReviewEvent } from '../aggregates/review-events'
import { StatementEvent } from '../aggregates/statement-events'
import { SubjectEvent } from '../aggregates/subject-events'
import { ThemeEvent } from '../aggregates/theme-events'

/**
 * The journal read as contribution: which of its events is an act a
 * contributor decided, on what, and of which nature. What only follows from
 * another event — a gain of reputation, the statements a merge moves — is
 * not an act: the admin space counts what people did, not what the site
 * derived from it.
 */

/** Every type of event the journal holds */
export type JournalEventType = (
  | ArgumentEvent
  | ContributorEvent
  | InvitationEvent
  | JointDeclarationEvent
  | OccupationFamilyEvent
  | OrganisationEvent
  | PublicFigureEvent
  | ReviewEvent
  | StatementEvent
  | SubjectEvent
  | ThemeEvent
)['type']

/** What an act is done on, as the admin space tells the kinds apart */
export const ACT_OBJECTS = [
  'statement',
  'joint_declaration',
  'public_figure',
  'figure_occupations',
  'membership',
  'organisation',
  'subject',
  'position',
  'judgement',
  'argument',
  'theme',
  'occupation',
  'confirmation',
  'flag',
  'invitation',
] as const
export type ActObject = (typeof ACT_OBJECTS)[number]

/** The nature of an act: something came, changed, or left */
export const DEEDS = ['added', 'edited', 'removed'] as const
export type Deed = (typeof DEEDS)[number]

export interface ActKind {
  object: ActObject
  deed: Deed
  /** The act, as what follows the name of who did it */
  phrase: string
}

const act = (object: ActObject, deed: Deed, phrase: string): ActKind => ({ object, deed, phrase })

/** What only follows from an act: counted nowhere, shown nowhere */
const ECHO = null

/**
 * Each type of event as an act, or as the echo of one. The record is keyed
 * by every type the aggregates declare: a new event does not compile until
 * it is read here.
 */
export const ACT_CATALOG: Record<JournalEventType, ActKind | null> = {
  StatementAdded: act('statement', 'added', 'a ajouté une prise de position'),
  StatementEdited: act('statement', 'edited', 'a modifié une prise de position'),
  StatementJoinedDeclaration: act(
    'statement',
    'edited',
    'a rattaché une prise de position à une déclaration commune',
  ),
  StatementDeleted: act('statement', 'removed', 'a retiré une prise de position'),
  // A merge of positions, of subjects or of arguments, or a position moved, takes its statements along
  StatementMoved: ECHO,
  StatementMovedToSubject: ECHO,
  StatementArgumentsSet: ECHO,

  JointDeclarationPublished: act(
    'joint_declaration',
    'added',
    'a référencé une déclaration commune',
  ),
  PositionTaken: act(
    'joint_declaration',
    'edited',
    'a ajouté une position à une déclaration commune',
  ),
  // A signature is the statement it makes or the one it attaches: counted there, once
  SignatoryAdded: ECHO,
  SignatoryWithdrawn: ECHO,
  TakenPositionMerged: ECHO,
  EngagedSubjectMerged: ECHO,
  TakenPositionMoved: ECHO,
  SubjectDisengaged: ECHO,

  PublicFigureAdded: act('public_figure', 'added', 'a ajouté une personnalité'),
  PublicFigureEdited: act('public_figure', 'edited', 'a modifié une personnalité'),
  PublicFigureDeleted: act('public_figure', 'removed', 'a retiré une personnalité'),
  OccupationsSet: act('figure_occupations', 'edited', 'a réglé les métiers d’une personnalité'),
  MembershipAdded: act('membership', 'added', 'a ajouté une affiliation'),
  MembershipRemoved: act('membership', 'removed', 'a retiré une affiliation'),

  OrganisationAdded: act('organisation', 'added', 'a ajouté une organisation'),
  OrganisationEdited: act('organisation', 'edited', 'a modifié une organisation'),
  OrganisationDeleted: act('organisation', 'removed', 'a retiré une organisation'),

  SubjectAdded: act('subject', 'added', 'a ajouté un sujet'),
  SubjectEdited: act('subject', 'edited', 'a modifié un sujet'),
  SubjectThemesSet: act('subject', 'edited', 'a réglé les thématiques d’un sujet'),
  SubjectLinked: act('subject', 'edited', 'a lié un sujet à un autre'),
  SubjectUnlinked: act('subject', 'edited', 'a délié un sujet d’un autre'),
  SubjectDeleted: act('subject', 'removed', 'a supprimé un sujet'),
  SubjectMergedInto: act('subject', 'removed', 'a fusionné un sujet dans un autre'),
  SubjectAbsorbed: ECHO,
  PositionAdded: act('position', 'added', 'a ajouté une position'),
  PositionEdited: act('position', 'edited', 'a modifié une position'),
  PositionMergedInto: act('position', 'removed', 'a fusionné une position dans une autre'),
  PositionMovedToSubject: act('position', 'edited', 'a déplacé une position vers un autre sujet'),
  PositionReceived: ECHO,
  PositionFoldedIn: ECHO,
  PositionRemoved: act('position', 'removed', 'a retiré une position'),
  PositionsJudged: act('judgement', 'added', 'a jugé deux positions l’une avec l’autre'),

  ArgumentAdded: act('argument', 'added', 'a ajouté un argument'),
  ArgumentRenamed: act('argument', 'edited', 'a renommé un argument'),
  ArgumentMergedInto: act('argument', 'removed', 'a fusionné un argument dans un autre'),
  ArgumentAbsorbed: ECHO,
  ArgumentDeleted: act('argument', 'removed', 'a supprimé un argument'),

  ThemeAdded: act('theme', 'added', 'a ajouté une thématique'),
  ThemeDeleted: act('theme', 'removed', 'a supprimé une thématique'),

  OccupationFamilyAdded: act('occupation', 'added', 'a ajouté une famille de métiers'),
  OccupationAdded: act('occupation', 'added', 'a ajouté un métier'),
  OccupationFamilyRenamed: act('occupation', 'edited', 'a renommé une famille de métiers'),
  OccupationRemoved: act('occupation', 'removed', 'a retiré un métier'),
  OccupationFamilyDeleted: act('occupation', 'removed', 'a supprimé une famille de métiers'),

  Confirmed: act('confirmation', 'added', 'a confirmé'),
  ConfirmationWithdrawn: act('confirmation', 'removed', 'a retiré sa confirmation'),
  // A correction resets the confirmations of what it changed
  ConfirmationsReset: ECHO,
  Flagged: act('flag', 'added', 'a signalé'),
  FlagWithdrawn: act('flag', 'removed', 'a retiré son signalement'),
  FlagsSettled: act('flag', 'edited', 'a traité les signalements'),

  InvitationSent: act('invitation', 'added', 'a envoyé une invitation'),
  InvitationRenewed: act('invitation', 'edited', 'a renvoyé une invitation'),
  InvitationAccepted: act('invitation', 'edited', 'a accepté son invitation'),
  // The e-mail did not leave: nobody decided it
  InvitationRevoked: ECHO,

  ReputationGranted: ECHO,
}

const CATALOGUED = Object.entries(ACT_CATALOG) as [JournalEventType, ActKind | null][]

/** The types of event that are acts, in the order of the catalogue */
export const ACT_TYPES: readonly JournalEventType[] = CATALOGUED.flatMap(([type, kind]) =>
  kind ? [type] : [],
)

/** What a type of event is as an act; nothing for an echo, or for a type the journal does not know */
export const actKind = (type: string): ActKind | null =>
  (ACT_CATALOG as Record<string, ActKind | null | undefined>)[type] ?? null

export interface ActFilter {
  object?: ActObject | null
  deed?: Deed | null
}

/** The types of act a filter keeps: on one kind of object, of one nature, or both */
export const actTypes = ({ object, deed }: ActFilter): readonly JournalEventType[] =>
  ACT_TYPES.filter((type) => {
    const kind = ACT_CATALOG[type] as ActKind
    return (!object || kind.object === object) && (!deed || kind.deed === deed)
  })

const OBJECT_LABELS: Record<ActObject, string> = {
  statement: 'Prises de position',
  joint_declaration: 'Déclarations communes',
  public_figure: 'Personnalités',
  figure_occupations: 'Métiers des personnalités',
  membership: 'Affiliations',
  organisation: 'Organisations',
  subject: 'Sujets',
  position: 'Positions',
  judgement: 'Positions jugées entre elles',
  argument: 'Arguments',
  theme: 'Thématiques',
  occupation: 'Liste des métiers',
  confirmation: 'Confirmations',
  flag: 'Signalements',
  invitation: 'Invitations',
}

/** A kind of object, as a row or a filter names it */
export const objectLabel = (object: ActObject): string => OBJECT_LABELS[object]

const DEED_LABELS: Record<Deed, string> = {
  added: 'Ajouts',
  edited: 'Modifications',
  removed: 'Retraits',
}

/** A nature of act, as a column or a filter names it */
export const deedLabel = (deed: Deed): string => DEED_LABELS[deed]

/** How many events of one type the journal holds, in whatever was asked */
export interface TypeTally {
  type: string
  count: number
}

/** The acts on one kind of object, by nature */
export interface ObjectDeeds {
  object: ActObject
  added: number
  edited: number
  removed: number
  total: number
}

/** The acts by kind of object and by nature, the busiest object first; what is no act is left out */
export function deedsByObject(tallies: readonly TypeTally[]): ObjectDeeds[] {
  const rows = new Map<ActObject, ObjectDeeds>()
  for (const { type, count } of tallies) {
    const kind = actKind(type)
    if (!kind) continue
    const row = rows.get(kind.object) ?? {
      object: kind.object,
      added: 0,
      edited: 0,
      removed: 0,
      total: 0,
    }
    rows.set(kind.object, { ...row, [kind.deed]: row[kind.deed] + count, total: row.total + count })
  }
  return Array.from(rows.values()).sort((a, b) => b.total - a.total)
}

/** How many acts a tally holds, echoes left out */
export const countActs = (tallies: readonly TypeTally[]): number =>
  tallies.reduce((sum, { type, count }) => (actKind(type) ? sum + count : sum), 0)
