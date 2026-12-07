import * as Sentry from '@sentry/nextjs'
import { serverOptions } from './infra/monitoring/sentry-options'

Sentry.init(serverOptions)
