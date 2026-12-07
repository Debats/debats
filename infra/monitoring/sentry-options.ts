import { dropReportedTwice } from './reported'

export const serverOptions = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.1,
  beforeSend: dropReportedTwice,
}
