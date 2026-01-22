import KeyvRedis from '@keyv/redis'
import { CacheModule as NestCacheModule } from '@nestjs/cache-manager'
import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'

import { TypedConfigService } from '../configs'

@Module({
  imports: [
    NestCacheModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: TypedConfigService) => {
        const redisHost = configService.get('REDIS_HOST')
        const redisPort = configService.get('REDIS_PORT')

        const redisConnectionString = `redis://${redisHost}:${redisPort}`

        return {
          stores: [new KeyvRedis(redisConnectionString)],
          ttl: 300, // 5 minutes in seconds
          isGlobal: true,
        }
      },
      inject: [TypedConfigService],
    }),
  ],
  exports: [NestCacheModule],
})
export class CacheModule {}
