import { MetadataRoute } from 'next'
import * as Sentry from '@sentry/nextjs'
import { Effect } from 'effect'
import { createAdminSupabaseClient } from '../infra/supabase/admin'
import { GUIDE_HREF, guideChapterHref, guideChapterSlugs } from './guide/guide-docs'
import { createSubjectRepository } from '../infra/database/subject-repository-supabase'
import { createPublicFigureRepository } from '../infra/database/public-figure-repository-supabase'
import { createThemeRepository } from '../infra/database/theme-repository-supabase'
import { createOrganisationRepository } from '../infra/database/organisation-repository-supabase'
import { createArgumentRepository } from '../infra/database/argument-repository-supabase'
import { createOccupationFamilyRepository } from '../infra/database/occupation-family-repository-supabase'
import {
  ORGANISATIONS_PER_GROUP,
  groupOrganisationsByType,
  isTruncated,
} from '../domain/read-models/organisation-summary'
import { createJointDeclarationRepository } from '../infra/database/joint-declaration-repository-supabase'
import {
  argumentHref,
  figureHref,
  ANALYSES_HREF,
  ARGUMENTS_HREF,
  JOINT_DECLARATIONS_HREF,
  jointDeclarationHref,
  occupationFamilyHref,
  organisationHref,
  REVIEW_QUEUE_HREF,
  STATEMENTS_HREF,
  subjectHref,
  themeHref,
} from '../domain/read-models/hrefs'
import { SITE_URL } from './site'

const BASE_URL = SITE_URL

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: BASE_URL,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${BASE_URL}/s`,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/p`,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/o`,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/themes`,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}${ARGUMENTS_HREF}`,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}${STATEMENTS_HREF}`,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}${JOINT_DECLARATIONS_HREF}`,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}${ANALYSES_HREF}`,
      changeFrequency: 'daily',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}${REVIEW_QUEUE_HREF}`,
      changeFrequency: 'daily',
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/metiers`,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/themes/autres`,
      changeFrequency: 'weekly',
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/a-propos`,
      changeFrequency: 'monthly',
      priority: 0.3,
    },
    {
      url: `${BASE_URL}${GUIDE_HREF}`,
      changeFrequency: 'monthly',
      priority: 0.3,
    },
    ...guideChapterSlugs().map((slug) => ({
      url: `${BASE_URL}${guideChapterHref(slug)}`,
      changeFrequency: 'monthly' as const,
      priority: 0.3,
    })),
    {
      url: `${BASE_URL}/contact`,
      changeFrequency: 'monthly',
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/mentions-legales`,
      changeFrequency: 'yearly',
      priority: 0.1,
    },
    {
      url: `${BASE_URL}/credits`,
      changeFrequency: 'yearly',
      priority: 0.1,
    },
  ]

  try {
    const supabase = createAdminSupabaseClient()
    const subjectRepo = createSubjectRepository(supabase)
    const publicFigureRepo = createPublicFigureRepository(supabase)
    const themeRepo = createThemeRepository(supabase)
    const organisationRepo = createOrganisationRepository(supabase)
    const argumentRepo = createArgumentRepository(supabase)
    const familyRepo = createOccupationFamilyRepository(supabase)

    const [
      subjects,
      publicFigures,
      themes,
      organisations,
      organisationSummaries,
      argumentSummaries,
      families,
      jointDeclarations,
    ] = await Promise.all([
      Effect.runPromise(subjectRepo.findAll()),
      Effect.runPromise(publicFigureRepo.findAll()),
      Effect.runPromise(themeRepo.findAll()),
      Effect.runPromise(organisationRepo.findAll()),
      Effect.runPromise(organisationRepo.findSummaries()),
      Effect.runPromise(argumentRepo.findSummaries()),
      Effect.runPromise(familyRepo.findAll()),
      Effect.runPromise(createJointDeclarationRepository(supabase).findAll()),
    ])

    const subjectPages: MetadataRoute.Sitemap = subjects.map((subject) => ({
      url: `${BASE_URL}${subjectHref(subject.slug)}`,
      lastModified: subject.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }))

    const publicFigurePages: MetadataRoute.Sitemap = publicFigures.map((figure) => ({
      url: `${BASE_URL}${figureHref(figure.slug)}`,
      lastModified: figure.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }))

    const themePages: MetadataRoute.Sitemap = themes.map((theme) => ({
      url: `${BASE_URL}${themeHref(theme.slug)}`,
      lastModified: theme.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }))

    const organisationPages: MetadataRoute.Sitemap = organisations.map((organisation) => ({
      url: `${BASE_URL}${organisationHref(organisation.slug)}`,
      lastModified: organisation.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }))

    // Seuls les groupes que /o ne montre pas en entier : les autres n'ont pas de lien entrant
    const organisationTypePages: MetadataRoute.Sitemap = groupOrganisationsByType(
      organisationSummaries,
      ORGANISATIONS_PER_GROUP,
    )
      .filter(isTruncated)
      .map((group) => ({
        url: `${BASE_URL}${group.href}`,
        changeFrequency: 'weekly' as const,
        priority: 0.6,
      }))

    const argumentPages: MetadataRoute.Sitemap = argumentSummaries.map((argument) => ({
      url: `${BASE_URL}${argumentHref(argument)}`,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    }))

    const occupationPages: MetadataRoute.Sitemap = families.map((family) => ({
      url: `${BASE_URL}${occupationFamilyHref(family)}`,
      lastModified: family.updatedAt,
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    }))

    const jointDeclarationPages: MetadataRoute.Sitemap = jointDeclarations.map((declaration) => ({
      url: `${BASE_URL}${jointDeclarationHref(declaration)}`,
      lastModified: declaration.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    }))

    return [
      ...staticPages,
      ...subjectPages,
      ...publicFigurePages,
      ...organisationPages,
      ...organisationTypePages,
      ...themePages,
      ...argumentPages,
      ...occupationPages,
      ...jointDeclarationPages,
    ]
  } catch (error) {
    Sentry.captureException(error, { extra: { context: 'sitemap generation' } })
    return staticPages
  }
}
