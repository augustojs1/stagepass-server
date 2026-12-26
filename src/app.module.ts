import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_INTERCEPTOR } from '@nestjs/core';

import { configuration } from '@/infra/config/configuration';
import { AuthModule } from '@/modules/auth/auth.module';
import { DrizzleModule } from '@/infra/database/orm/drizzle/drizzle.module';
import { UsersModule } from '@/modules/users/users.module';
import { HttpRequestInterceptor } from '@/infra/interceptors';
import { CategoriesModule } from './modules/categories/categories.module';
import { EventsModule } from './modules/events/events.module';
import { AddressModule } from './modules/address/address.module';
import { TicketsModule } from './modules/tickets/tickets.module';
import { HealthCheckModule } from './infra/health-check/health-check.module';

const isProduction = process.env.NODE_ENV === 'production';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvFile: isProduction,
      envFilePath: `${process.cwd()}/src/infra/config/env/${process.env.NODE_ENV ?? 'development'}.env`,
      load: [configuration],
    }),
    DrizzleModule,
    AuthModule,
    UsersModule,
    CategoriesModule,
    EventsModule,
    AddressModule,
    TicketsModule,
    HealthCheckModule,
  ],
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: HttpRequestInterceptor,
    },
  ],
})
export class AppModule {}
