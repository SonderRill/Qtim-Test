import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { TypeOrmModule } from '@nestjs/typeorm'

import { TypedConfigService } from '../configs'

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: TypedConfigService) => {
        return {
          type: 'postgres',
          url: configService.get('DATABASE_URL'),
          autoLoadEntities: true,
          synchronize: false,
          logging: configService.get('NODE_ENV') === 'development',
        }
      },
      inject: [TypedConfigService],
    }),
  ],
})
export class DatabaseModule {}
