import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core'
import * as Joi from 'joi'

import { ArticlesModule } from './articles/articles.module'
import { AuthModule } from './auth/auth.module'
import { CacheModule } from './cache/cache.module'
import { HttpExceptionFilter } from './common/filters'
import { LoggingInterceptor } from './common/interceptors'
import { environmentVariables } from './configs'
import { TypedConfigModule } from './configs/typed-config.module'
import { DatabaseModule } from './database/database.module'
import { HealthModule } from './health/health.module'
import { MetricsModule } from './metrics/metrics.module'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object(environmentVariables),
    }),
    TypedConfigModule,
    DatabaseModule,
    CacheModule,
    MetricsModule,
    HealthModule,
    AuthModule,
    ArticlesModule,
  ],
  providers: [
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
  ],
})
export class AppModule {}
