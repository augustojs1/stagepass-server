import { Module } from '@nestjs/common';
import * as dotenv from 'dotenv';
import { DrizzlePostgresModule } from '@knaadh/nestjs-drizzle-postgres';

import * as schema from './schema';
import { configuration } from '@/infra/config/configuration';

export const DATABASE_TAG = 'STAGEPASS_DB';

if (process.env.NODE_ENV !== 'production') {
  dotenv.config({
    path: `${process.cwd()}/src/infra/config/env/${
      process.env.NODE_ENV || 'development'
    }.env`,
  });
}

const databaseUrl = configuration().database.url;

if (!databaseUrl) {
  throw new Error('DB_URL is not configured');
}

@Module({
  imports: [
    DrizzlePostgresModule.register({
      tag: DATABASE_TAG,
      postgres: {
        url: databaseUrl,
        config: {
          ssl: 'require',
        },
      },
      config: {
        schema: { ...schema },
      },
    }),
  ],
})
export class DrizzleModule {}
