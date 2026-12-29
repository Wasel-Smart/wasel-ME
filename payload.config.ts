import path from 'path'
import { buildFigmaConfig } from '@payloadcms/figma'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { buildConfig } from 'payload'
import { mcpPlugin } from '@payloadcms/plugin-mcp'
import { en as adminLanguage } from '@payloadcms/translations/languages/en'
import { fileURLToPath } from 'url'
import { Admins } from './collections/Admins'
import { Media } from './collections/Media'
import { Folders } from './collections/Folders'
import { Tags } from './collections/Tags'
import { Users, BusDepartures, BusBookings, WalletTransactions } from './collections/WaselBus'
import { RideTrips, RideBookings, Packages, PackageBookings } from './collections/WaselRide'
import { Notifications } from './collections/WaselNotify'
import { resendEmailAdapter } from './lib/email'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const sharedConfig = {
  admin: {
    user: Admins.slug,
    constrainWidth: true,
    dashboard: {
      widgets: [],
      defaultLayout: [
        { widgetSlug: 'activity' as const, width: 'full' as const },
        { widgetSlug: 'collections' as const, width: 'full' as const },
      ],
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  i18n: {
    fallbackLanguage: 'en' as const,
    supportedLanguages: { en: adminLanguage },
  },
  collections: [
    Admins,
    Media,
    Folders,
    Tags,
    Users,
    BusDepartures,
    BusBookings,
    WalletTransactions,
    RideTrips,
    RideBookings,
    Packages,
    PackageBookings,
    Notifications,
  ],
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  localization: {
    locales: [{ code: 'en', label: 'English' }],
    fallback: true,
    defaultLocale: 'en',
  },
  // MCP exposes an agent-facing API over the data layer. Keep it off in self-hosted
  // production unless explicitly enabled (ENABLE_MCP=1); Figma Make's data tooling needs it.
  plugins: process.env.FIGMA === '1' || process.env.ENABLE_MCP === '1' ? [mcpPlugin({})] : [],
}

const isFigmaMake = process.env.FIGMA === '1'
const standaloneSecret = process.env.PAYLOAD_SECRET
const standaloneDatabaseURL = process.env.DATABASE_URL

export default isFigmaMake
  ? buildFigmaConfig({
      ...sharedConfig,
      figma: {
        imageTransforms: {
          collections: { [Media.slug]: { variants: [] } },
        },
      },
    })
  : buildConfig({
      ...sharedConfig,
      // Transactional email (account verification + password reset). See src/lib/email.ts.
      email: resendEmailAdapter,
      secret:
        standaloneSecret ||
        (() => {
          throw new Error('PAYLOAD_SECRET must be set outside Figma Make')
        })(),
      db: postgresAdapter({
        pool: {
          connectionString:
            standaloneDatabaseURL ||
            (() => {
              throw new Error('DATABASE_URL must be set outside Figma Make')
            })(),
        },
      }),
    })
